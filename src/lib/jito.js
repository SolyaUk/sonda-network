/**
 * The next scoring of the Jito pool, file current/mainnet-beta/jito.json (analyzer 3.20.0). Once in
 * ten epochs the pool counts its scores anew and gives a share to the best. The backend carries
 * every validator with the settings it has now into that epoch, sorts them by the rules of the
 * program itself and says who would have a place; for the rest it looks for the smallest change
 * that gives one (`way`). All of it holds if everybody else stays as they are.
 */
import { loadIfAny } from './load.js';
import { fmt } from './formatters.js';
import { hideNames } from './names.js';

let file = null;
/** The file with rows as objects, or null while there is no forecast. */
export function fetchJito() {
  file ??= loadIfAny('/current/mainnet-beta/jito.json').then(d => {
    if (!d?.rows?.length || !d.forecast) { file = null; return null; }
    return { ...d, rows: hideNames(d.rows.map(row => Object.fromEntries(d.fields.map((f, i) => [f, row[i]])))) };
  }).catch(() => { file = null; return null; });
  return file;
}
export const forgetJito = () => { file = null; };

/** keeps, loses, comes, out */
export const verdictOf = (x) => (x.place ? (x.has_share ? 'keeps' : 'comes') : x.has_share ? 'loses' : 'out');
export const pct = (v) => (v == null ? '\u2014' : `${Number(Number(v).toFixed(2))}%`);
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

/** What to change, as a command: "cut the commission on MEV to 5% or less"; '' when time alone will do. */
export function changeText(way, rules) {
  if (!way) return '';
  const out = [];
  if (way.commission_max != null) out.push(`cut the commission to ${pct(way.commission_max)}${way.commission_max > 0 ? ' or less' : ''}`);
  if (way.mev_commission_max != null) out.push(`cut the commission on MEV to ${pct(way.mev_commission_max)}${way.mev_commission_max > 0 ? ' or less' : ''}`);
  if (way.bam) out.push('run BAM');
  if (way.stake_sol_min != null) out.push(`have ${fmt(way.stake_sol_min)} SOL of stake`);
  return and(out);
}

/** One or two sentences for a validator without a place: the change, by when, and what it gives. left = how long until the next epoch, in words. */
export function wayText(x, d, left = '') {
  const w = x.way, first = w?.epoch === d.scoring_epoch;
  if (!w) return 'No change made now gives it a place in the next four scorings.';
  const change = changeText(w, d.rules), when = first ? 'at this scoring' : `at the scoring of epoch ${w.epoch}`;
  if (!change) return `Nothing has to be changed: a place comes by itself ${when}.`;
  const best = w.mev_commission_max > 0 && w.rank != null ? ` With 0% on MEV it would be number ${fmt(w.rank)}.` : '';
  return `To get a place ${when}, ${change} before epoch ${d.epoch + 1} begins${left ? `, in about ${left}` : ''}.${best}`;
}

const REASON = {
  commission: 'its commission is above the limit of the pool', mev_commission: 'its commission on MEV is above the limit of the pool or not set',
  historical_commission: 'its commission was too high at some time in the past', delinquency: 'it collected too few rewards for votes in one of the last epochs',
  running_bam: 'it runs BAM for too few of the last ten epochs', superminority: 'it is in the superminority', blacklisted: 'it is on the blacklist of the pool',
  merkle_root_upload_authority: 'MEV is not paid out through a program that the pool accepts', priority_fee_merkle_root_upload_authority: 'priority fees are not paid out through a program that the pool accepts',
};
/** Why it is left out, in words. */
export function whyText(x, d) {
  if (x.place) return '';
  if (x.rank == null) return 'it is not on the list of the pool yet';
  const why = (x.failed || []).map(c => REASON[c] || String(c).replace(/_/g, ' '));
  return why.length ? and(why) : `number ${fmt(x.rank)}, and the places end at ${fmt(d.places)}`;
}
