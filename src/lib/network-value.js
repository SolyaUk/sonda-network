/**
 * What a validator does for the network (analyzer 3.16.0): shared risk, time online, record of
 * commission and five checks. Facts without weights or points. A list by stake or by a
 * performance score puts exchanges and private nodes on top; these figures put there those
 * who make the network harder to stop.
 *
 * Shared risk is the share of stake at the same provider or in the same country: what one
 * failure there could take down together with this validator. The figure of the network is
 * the average over stake. Stake given to a validator below it lowers it, above it raises it.
 */
import { plural } from './formatters.js';
import { esc } from './ui.js';

/** Order of validator lists. false brings back the list by IBRL. */
export const NETWORK_FIRST = true;

// The limits of the checks come with the summary
let limits = { votes_missed_pct: 1, online_90d_pct: 99.9, ibrl_score: 90, commission_pct: 10 };
export function setNetworkLimits(summary) {
  const l = summary?.metrics?.validators?.checks?.limits;
  if (l) limits = l;
}

export const riskOf = (r) => r?.shared_fate?.pct ?? null;
export const riskText = (v) => (v == null ? '\u2014' : v < 0.05 ? '<0.1%' : v < 10 ? `${v.toFixed(1)}%` : `${Math.round(v)}%`);
/**
 * Every record gets the average of its own network next to its figure, counted as the
 * analyzer counts it: over stake. Called where the records are read.
 */
export function markAverage(records) {
  const known = (records || []).filter(r => r.shared_fate && r.stake_percentage);
  const stake = known.reduce((a, r) => a + r.stake_percentage, 0);
  const net = known.reduce((a, r) => a + r.stake_percentage * r.shared_fate.pct, 0) / (stake || 1);
  known.forEach(r => { r.shared_fate.network = net; });
}
export const riskAverage = (r) => r?.shared_fate?.network ?? null;
/** Stake given to such a validator lowers the average: the network gets harder to stop. */
export const lowersRisk = (r) => riskAverage(r) != null && riskOf(r) < riskAverage(r);

export function riskTip(r) {
  const s = r?.shared_fate, net = riskAverage(r);
  if (!s) return 'Shared risk: not known, the validator has no known location';
  return [`{head}Shared risk ${riskText(s.pct)}`,
    `${riskText(s.pct)} of all stake is at the same provider or in the same country`,
    net != null ? `Average of the network: ${riskText(net)}` : '',
    net != null ? (s.pct < net ? '{good}Stake given to it lowers the shared risk of the network' : '{warn}Stake given to it raises the shared risk of the network') : ''].filter(Boolean).join('\n');
}

export const onlineOf = (r) => r?.uptime?.online_90d_pct ?? null;
export const onlineText = (v) => (v == null ? '\u2014' : v >= 99.995 ? '100%' : v >= 99 ? `${(Math.floor(v * 100) / 100).toFixed(2)}%` : `${v.toFixed(1)}%`);
export function minutesText(min) {
  if (min < 120) return plural(min, 'minute');
  if (min < 2880) return `${(min / 60).toFixed(1).replace(/\.0$/, '')} hours`;
  return `${(min / 1440).toFixed(1).replace(/\.0$/, '')} days`;
}
export function onlineTip(r) {
  const u = r?.uptime;
  if (!u) return 'Time online: watched for less than a week';
  return [`{head}Online ${onlineText(u.online_90d_pct)} of the last 90 days`,
    u.offline_90d_min ? `${minutesText(u.offline_90d_min)} offline in ${plural(u.outages_90d, 'outage')}` : 'Not one outage',
    `{dim}Watched since ${new Date(u.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}`].join('\n');
}

// ---------- what a delegator asks first ----------
/** Takes nothing: 0% of rewards and 0% of MEV (no commission on MEV set counts as 0). */
export const takesNothing = (r) => r?.commission === 0 && !(r.mev_commission > 0);
/**
 * Not one outage in the last 90 days, of those watched for a month or longer. A window and not all
 * the time that we watch: one bad day must not count against a validator for ever.
 */
export const noOutage = (r) => r?.uptime?.outages_90d === 0 && Date.parse(r.uptime.as_of) - Date.parse(r.uptime.since) >= 30 * 86400000;
/** Neither commission has ever gone up, as far back as the record goes. */
export const neverRaised = (r) => !!r?.commission_record && !r.commission_record.last_raise && !r.commission_record.mev_last_raise;

const NAMES = { votes: 'Votes', online: 'Online', slots: 'Slots', fees: 'Fees', named: 'Name' };
export const CHECKS = Object.keys(NAMES);

/** [{key, name, state: true | false | null, text}] of the five checks; [] when the record has none. */
export function checksOf(r) {
  const c = r?.checks;
  if (!c) return [];
  const v = r.votes || {}, p = v.previous?.missed_own_pct ?? v.missed_own_pct, i = r.ibrl?.ibrl_score, on = onlineOf(r);
  const mev = r.mev_commission != null ? r.mev_commission / 100 : null;
  const text = {
    votes: c.votes == null ? 'Too few votes counted to judge' : v.admitted === false ? 'Not admitted to voting in this epoch' : p == null ? `Misses ${c.votes ? 'few' : 'too many'} votes` : `Misses ${p === 0 ? 'no votes' : `${p < 0.01 ? 'under 0.01' : p.toFixed(2)}% of votes`}`,
    online: r.delinquent ? 'Not voting right now' : on == null ? 'Watched for less than a week' : `Online ${onlineText(on)} of the last 90 days`,
    slots: i == null ? 'No leader slots measured' : c.slots ? `Passes its leader slots on in time (IBRL ${i.toFixed(1)})` : `Holds its leader slots for too long (IBRL ${i.toFixed(1)})`,
    fees: c.fees == null ? 'Test tokens, nothing to judge' : `Takes ${r.commission ?? 0}% of rewards${mev != null ? ` and ${mev}% of MEV` : ''}`,
    named: c.named ? 'Has a name' : 'Has no name',
  };
  const limit = { votes: v.admitted === false ? '' : `below ${limits.votes_missed_pct}%`, online: r.delinquent ? '' : `at least ${limits.online_90d_pct}%`, slots: `an IBRL of ${limits.ibrl_score} or more`, fees: `${limits.commission_pct}% or less`, named: '' };
  return CHECKS.map(k => ({ key: k, name: NAMES[k], state: c[k] ?? null, text: text[k], limit: limit[k] }));
}

/** Five small marks: passed, failed, nothing to judge by. */
export function checksHtml(r) {
  const list = checksOf(r);
  if (!list.length) return '';
  const passed = list.filter(c => c.state === true).length, failed = list.filter(c => c.state === false).length;
  const tip = [`{head}${failed ? `${plural(failed, 'check')} failed` : passed === 5 ? 'All five checks passed' : `${passed} checks passed, none failed`}`,
    ...list.map(c => `${c.state === true ? '{good}' : c.state === false ? '{bad}' : '{dim}'}${c.text}${c.state === false && c.limit ? `, needs ${c.limit}` : ''}`)].join('\n');
  return `<span class="vchecks" data-tip="${esc(tip)}" data-tip-rich role="img" aria-label="${passed} of 5 checks passed">${list.map(c => `<i class="${c.state === true ? 'is-ok' : c.state === false ? 'is-no' : ''}"></i>`).join('')}</span>`;
}

/**
 * Best for the network first: fewer failed checks, then less shared risk, then less time
 * offline, then the smaller stake. Validators that cannot be judged go last.
 */
export function compareForNetwork(a, b) {
  const by = [r => r.checks?.failed ?? 99, r => riskOf(r) ?? 1e9, r => r.uptime?.offline_90d_min ?? 1e9, r => r.activated_stake_lamports || 0];
  for (const f of by) { const d = f(a) - f(b); if (d) return d; }
  return 0;
}

/** Does the snapshot carry these figures at all? */
export const hasNetworkValue = (records) => (records || []).some(r => r.checks && r.shared_fate);
export const checkLimits = () => limits;
