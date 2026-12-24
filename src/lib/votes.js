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
function notMeasured(r) {
  return (r?.stake_percentage ?? 0) >= 0.5
    ? 'No stretch without its own leader slots so far, and in those votes cannot be told from leader rewards'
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
const clock = (ts) => {
  const d = new Date(ts * 1000);
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}, ${d.toISOString().slice(11, 16)} UTC`;
};
function lasted(sec) {
  if (sec < 60) return `${Math.round(sec)} s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
}

/** The three cells of the "Voting" card, or '' when the record carries no votes. */
export function votingCellsHtml(r, summary) {
  const v = r?.votes;
  if (!isObj(v)) return '';
  const p = isObj(v.previous) ? v.previous : null;
  const now = v.epoch != null ? v : null;      // absent for a validator known from the last epoch only
  if (!now && !p) return '';
  const cell = (label, tip, body) => `<div class="v-vote-cell"><div class="v-perf-cell-label" data-tip="${esc(tip)}">${label}</div>${body}</div>`;
  const big = (value, sub = '', cls = '') => `<div class="v-vote-big${cls}"><b>${value}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
  const note = (t) => `<div class="v-vote-note">${t}</div>`;

  // missed votes: this epoch in the large figure, the last full one below it
  const missedOf = (e) => {
    if (e.admitted === false) return big('Not admitted', '', ' is-text') + note('When the voting set of this epoch was formed, the vote account had no 0.8 SOL for the epoch ticket or no BLS key. Such a validator cannot vote, whatever its server does.');
    if (!e.possible) return big('Not measured', '', ' is-text') + note(`${notMeasured(r)}.`);
    const n = e.missed_own ?? 0, pct = e.missed_own_pct;
    const tone = pct == null ? '' : n === 0 ? ' is-good' : pct >= 1 ? ' is-bad' : '';
    return big(fmt(n), `of ${fmt(e.possible)} votes${n > 0 && pct != null ? ` \u00b7 ${fmtMissed(pct)}` : ''}`, tone);
  };
  let missed = missedOf(now || p);
  if (now && p) {
    missed += note(p.admitted === false ? `Epoch ${p.epoch}: not admitted`
      : !p.possible ? `Epoch ${p.epoch}: not measured`
        : `Epoch ${p.epoch}: ${p.missed_own ? `missed ${fmt(p.missed_own)} of ${fmt(p.possible)}, ${fmtMissed(p.missed_own_pct)}` : `no missed votes of ${fmt(p.possible)}`}`);
  }

  const missedCell = cell('Missed votes', 'Votes that earned no reward, exact, from on-chain data\nVotes that many validators lost together are left out: those are the leader\'s doing', missed);
  // outside the voting set there is nothing to sign and nothing to break
  const last = now?.admitted === false && p?.admitted !== true ? null : now?.admitted === false ? p : now || p;
  if (!last || last.admitted === false) return missedCell;

  // share in the certificates: the epoch so far, or the last one while there are few samples
  const src = last.finality_pct != null ? last : p?.finality_pct != null ? p : null;
  const silent = (src?.missed_own_pct ?? 0) >= 50;
  const finality = (src ? big(`${src.finality_pct.toFixed(1)}%`, src === now || !now ? 'of certificates' : `in epoch ${p.epoch}`) : big('\u2014', 'too few samples yet'))
    + note(silent ? 'Its votes did not come, so there was nothing to put into the certificates.'
      : 'A certificate closes as soon as enough stake has signed, and votes from far away often come a moment later. A low share is a matter of distance: the vote is still paid for.');

  // breaks in voting: the last five over the last epoch and this one
  const outs = [...(Array.isArray(p?.outages) ? p.outages : []), ...(Array.isArray(now?.outages) ? now.outages : [])].slice(-5).reverse();
  const m = summary?.metrics?.votes;
  const upd = Date.parse(m?.updated ?? '') / 1000;
  const since = Date.parse((p ? m?.previous?.since : null) ?? m?.now?.since ?? '') / 1000;
  const outages = outs.length
    ? `<ul class="v-vote-outs">${outs.map(([from, to, n]) => `<li><span>${clock(from)}</span><i>${Number.isFinite(upd) && upd - to < 90 && r.delinquent ? 'not over yet, ' : ''}${lasted(Math.max(0, to - from))}</i><b>${plural(n, 'vote')}</b></li>`).join('')}</ul>`
    : big('None', '', ' is-text') + note(`No break in voting seen${Number.isFinite(since) ? ` since ${clock(since)}` : ' in this epoch'}.`);

  return missedCell
    + cell('Signed certificates', 'How often the vote of this validator is in the certificate that makes the latest block final', finality)
    + cell('Breaks in voting', 'The last five breaks, seen with a step of 20 seconds, and the votes lost in each', outages);
}

/** "epoch 1123", with the time the watch began when it missed a part of the epoch. */
export function votesScope(summary, which = 'now') {
  const m = summary?.metrics?.votes?.[which];
  if (!isObj(m)) return '';
  const partly = m.watched_pct != null && m.watched_pct < 95 && m.since;
  return `epoch ${m.epoch}${partly ? `, watched since ${clock(Date.parse(m.since) / 1000)}` : ''}`;
}
