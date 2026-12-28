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

/** How long an epoch takes, seconds: from the turns of the stake when the file has them, else as in December 2026. */
export function epochSeconds(d) {
  const c = d?.leaving?.cycles || [], a = c[0], b = c.at(-1);
  return c.length > 1 && b.gone_epoch > a.gone_epoch ? (b.gone_at - a.gone_at) / (b.gone_epoch - a.gone_epoch) : 93500;
}
// by hand: a function of Cloudflare has ten milliseconds, and Intl takes most of them the first time
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayOf = (seconds) => { const t = new Date(seconds * 1000); return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`; };
/** The most stake that the program takes back after one scoring, per cent of the part that it spreads itself. */
export const capPct = (d) => d.rules?.unstake_cap_pct ?? 3.75;
// SOL of the pool: less than this is a remainder and not the stake of a place, which is worth more than twenty thousand
const hasStake = (x) => (x.pool_sol || 0) > 1000;
/**
 * What becomes of the stake of a validator that loses its place, by the figures of today: 'goes' = its turn comes,
 * 'back' = a place comes by itself before its turn, 'none' = it has nothing to lose, 'stays' = the program does not
 * take it (holders of JitoSOL direct it there). '' where there is nothing to say.
 */
export function fateOf(x, d) {
  if (!d.leaving || x.place || !x.has_share) return '';
  if (!hasStake(x)) return 'none';
  if (x.back != null) return 'back';   // the scoring that gives the place back while the stake is still there (analyzer 3.34.0)
  if (x.leaves?.length) return 'goes';
  // until the server has counted who that is (`lose.back` is 0), it is who needs nothing but time
  const told = d.leaving.lose?.back > 0;
  return x.leaves === null ? (!told && x.way && !changeText(x.way, d.rules) ? 'back' : 'stays') : '';
}
/** From how many validators each turn takes stake, in the order of `leaving.cycles`: remainders of some SOL do not count. */
export const turnsOf = (d) => (d.leaving?.cycles || []).map(c => d.rows.filter(x => hasStake(x) && x.leaves?.length && x.leaves[0] <= c.scoring_epoch && c.scoring_epoch <= x.leaves.at(-1)).length || c.validators);
/**
 * When its stake of the pool goes: the program takes it back in turns, the lowest scores first (`leaves` and `leaving`
 * of analyzer 3.30.0: the first and the last scoring after which it is taken). '' for those that have none or keep it.
 */
export function leavesText(x, d) {
  if (!x.has_share || (x.place && !x.leaves?.length)) return '';
  const fate = fateOf(x, d);
  if (fate === 'none') return 'It has almost no stake of the pool, so there is nothing to take back.';
  if (x.leaves?.length) {
    const [a, b] = [x.leaves[0], x.leaves.at(-1)], gone = d.leaving?.cycles?.find(c => c.scoring_epoch === b)?.gone_at;
    return `${x.place ? 'It keeps the place at this scoring, but by the figures of today loses it at a later one: its' : 'Its'} stake goes after the scoring${a === b ? ` of epoch ${a}` : `s of epochs ${a} to ${b}`}${gone ? ` and stops counting about ${dayOf(gone)}` : ''}.`;
  }
  if (fate) return fate === 'back' ? 'Its stake stays: a place comes back before its turn.' : 'By the figures of today the program does not take its stake back.';
  return `Its stake does not go at once: after every scoring the program takes back at most ${pct(capPct(d))} of what it spreads, the lowest scores first.`;
}
/** The same for a table: "goes about 23 January", '' when it is not known. */
export function leavesShort(x, d) {
  if (!x.has_share || !d.leaving) return '';
  const fate = fateOf(x, d);
  if (fate === 'none') return 'It has almost no stake to lose';
  const gone = x.leaves?.length && d.leaving.cycles?.find(c => c.scoring_epoch === x.leaves.at(-1))?.gone_at;
  return gone ? `${x.place ? 'It loses the place later, and its' : 'Its'} stake goes about ${dayOf(gone)}` : fate === 'back' ? 'Its stake stays: a place comes back before its turn' : '';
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
