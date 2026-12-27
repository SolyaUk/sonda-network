/**
 * Votes and finality under Alpenglow (analyzer 3.13.7 and newer, every cluster). The backend
 * counts votes from on-chain vote rewards, so the figures are exact and do not depend on
 * stake, unlike epoch credits.
 *
 * record.votes = { epoch, admitted, possible, missed, missed_own, missed_own_pct,
 *   finality_pct, outages[[from, to, votes]], previous } or null. missed_own leaves out votes
 * that many validators lost together (the leader's fault, not theirs), so that is the figure
 * the site shows. missed_own_pct and finality_pct stay null at the start of an epoch, until
 * there is enough to judge by. previous = the same fields for the last epoch.
 *
 * summary.metrics.votes = { updated, now, previous }: totals of the cluster and `finality`,
 * who signs the certificates that make blocks final, by continent, country, provider, city.
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { dayText } from './history.js';

const isObj = (v) => !!v && typeof v === 'object';

/**
 * The epoch a list judges a validator by: the last full one when it has a figure, otherwise
 * the current one. { epoch, full, admitted, possible, missed, pct, finality }, or null.
 */
export function votesOf(r) {
  const v = r?.votes;
  if (!isObj(v)) return null;
  const p = v.previous;
  const full = isObj(p) && p.admitted !== false && p.missed_own_pct != null;
  const e = full ? p : v;
  const out = e.admitted === false;   // not admitted: it cannot vote, so nothing was missed
  return {
    epoch: e.epoch ?? null, full, admitted: !out,
    possible: e.possible ?? 0, missed: e.missed_own ?? 0,
    pct: out ? null : (e.missed_own_pct ?? null),
    finality: out ? null : (e.finality_pct ?? null),
  };
}

/** Share of votes the validator missed, percent (null = nothing to judge by). */
export function missedPct(r) {
  return votesOf(r)?.pct ?? null;
}
/** The same where validators are counted together: a newcomer, judged by the current epoch alone, is not among them yet. */
export const missedTogether = (r) => (r?.votes?.only_now ? null : missedPct(r));
/** Kept out of the current epoch: such a validator cannot vote until the next one. */
export function notAdmitted(r) {
  return r?.votes?.admitted === false;
}
export const NOT_ADMITTED_TIP = 'Not in the voting set of this epoch: when the set was formed, the vote account had no 0.8 SOL for the epoch ticket or no BLS key';

export function fmtMissed(pct) {
  if (pct == null) return '\u2014';
  if (pct === 0) return '0%';
  if (pct < 0.01) return '<0.01%';
  if (pct >= 99.95) return '100%';
  return `${pct.toFixed(pct < 10 ? 2 : 1)}%`;
}

/**
 * Why an admitted validator has no figure. Votes are counted over stretches of about 20
 * seconds without its own leader slots: a large one may have none of them so far.
 */
export function notMeasured(r) {
  return (r?.stake_percentage ?? 0) >= 0.5
    ? 'It has made blocks in every stretch that we have measured so far, and then its rewards for votes cannot be told from those for blocks'
    : 'Its stake is so small that a vote earns less than a lamport, so there is nothing to count';
}

/** Tooltip of the "missed" badge in tables and cards. */
export function missedTip(r) {
  const v = votesOf(r);
  if (!v) return 'Missed votes: no data';
  if (!v.admitted) return NOT_ADMITTED_TIP;
  if (!v.possible) return `Missed votes: not measured\n${notMeasured(r)}`;
  const when = v.full ? `last full epoch, ${v.epoch}` : `epoch ${v.epoch}, in progress`;
  const count = v.missed === 0 ? `No missed votes of ${fmt(v.possible)}` : `Missed ${fmt(v.missed)} of ${fmt(v.possible)} votes`;
  return `${count} (${when})${v.pct == null ? '\nToo few votes measured yet to judge' : ''}\nVotes that many validators lost together are not counted`;
}

// ---------- validator page ----------
/** "24 Dec, 14:51 UTC" of a time in seconds */
export const clock = (ts) => {
  const d = new Date(ts * 1000);
  return `${dayText(d)}, ${d.toISOString().slice(11, 16)} UTC`;
};
/**
 * How long a break in voting was, in seconds. The collector looks every 20 seconds, so a break of two seconds stands there as
 * one of 20; the votes that were lost say it closer: [from, to, votes].
 */
export function breakSeconds([from, to, votes], slotMs) {
  const seen = Math.max(0, to - from), counted = votes > 0 && slotMs ? Math.max(1, (votes * slotMs) / 1000) : null;
  return counted == null ? seen : seen ? Math.min(seen, counted) : counted;
}
export function lasted(sec) {
  if (sec < 60) return `${Math.round(sec)} s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
}

/** "epoch 1123", with the time the watch began when it missed a part of the epoch. */
export function votesScope(summary, which = 'now') {
  const m = summary?.metrics?.votes?.[which];
  if (!isObj(m)) return '';
  const partly = m.watched_pct != null && m.watched_pct < 95 && m.since;
  return `epoch ${m.epoch}${partly ? `, watched since ${clock(Date.parse(m.since) / 1000)}` : ''}`;
}
