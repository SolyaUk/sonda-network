/**
 * Outlook for the Jito pool (analyzer 3.18.0). Once in ten epochs a program, the steward,
 * scores the validators of the pool and gives a share of it to the best of them; nobody is
 * told beforehand. The backend repeats its rules on the same accounts at the start of every
 * epoch. pool_ranks.jito.next says what the scoring would say if it ran today, and since analyzer
 * 3.20.0 at_scoring says it for the epoch of the scoring, if everybody stays as they are;
 * metrics.pools.pools.jito.next has the rules, the last place that still gets a share, and
 * how many scores of the last scoring came out the same. No key, no outlook.
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { fetchJito, leavesText, wayText } from './jito.js';

const SLOTS = 432000;
const entryOf = (r) => r?.pool_ranks?.jito || null;
/** Rank, place and failed rules at the scoring itself; from older snapshots as of today. */
const thenOf = (r) => { const n = entryOf(r)?.next; return n ? n.at_scoring || n : null; };
const metaOf = (summary) => summary?.metrics?.pools?.pools?.jito || null;

// The scoring that the outlook speaks of is over: a new outlook comes with the next epoch.
let counted = false;
export function setOutlook(summary) {
  const m = metaOf(summary);
  counted = m?.next?.scoring_epoch != null && m.source_epoch >= m.next.scoring_epoch;
}

/** keeps, loses, gets, out: what would happen to its place; null without an outlook. */
export function jitoVerdict(r) {
  const e = entryOf(r);
  if (!e?.next || counted) return null;
  return thenOf(r).place ? (e.in_set ? 'keeps' : 'gets') : (e.in_set ? 'loses' : 'out');
}

/** When the scores are counted: about the middle of the scoring epoch, by the usual slot time. */
export function scoringTime(summary) {
  const n = metaOf(summary)?.next, c = summary?.metrics?.chain || {}, ms = c.slot_time_ms_typical || c.slot_time_ms;
  if (!n?.scoring_epoch || !ms || summary.epoch == null) return null;
  const left = n.scoring_epoch + 0.5 - (summary.epoch + (summary.epoch_completed_percent || 0) / 100);
  return left > 0 ? Date.parse(summary.timestamp) + left * SLOTS * ms : null;
}
/** "epoch 1130, in about 7 days" */
export function scoringText(summary) {
  const n = metaOf(summary)?.next, t = scoringTime(summary);
  if (!n) return '';
  const hours = t ? (t - Date.parse(summary.timestamp)) / 3600000 : null;
  return `epoch ${n.scoring_epoch}${hours == null ? '' : hours < 48 ? `, in about ${plural(Math.max(1, Math.round(hours)), 'hour')}` : `, in about ${plural(Math.round(hours / 24), 'day')}`}`;
}

const pct = (v) => `${Number(Number(v).toFixed(2))}%`;
/** Rules that the validator would fail, with its own figures. */
export function outlookReasons(r, summary) {
  const n = entryOf(r)?.next, k = metaOf(summary)?.next?.rules;
  if (!n || !k) return [];
  const text = {
    commission: `Commission of ${pct(n.commission_max)} within the last ${k.window_epochs} epochs, ${pct(k.commission_max)} is the most allowed`,
    mev_commission: `Commission on MEV was above ${pct(k.mev_commission_max)}, or not set, within the last ${k.window_epochs} epochs`,
    historical_commission: `Commission was above ${pct(k.historical_commission_max)} at some time in its history`,
    delinquency: `Collected less than ${pct(k.votes_ratio_min_pct)} of the rewards for votes in one of the last ${k.window_epochs} epochs`,
    running_bam: `Connected to BAM in ${n.bam_epochs} of the last ${k.bam_window} epochs, ${k.bam_epochs_min} are needed`,
    superminority: 'Is in the superminority',
    blacklisted: 'Is on the blacklist of the pool',
    merkle_root_upload_authority: 'MEV is not paid out through a program that the pool accepts',
    priority_fee_merkle_root_upload_authority: 'Priority fees are not paid out through a program that the pool accepts',
  };
  return (thenOf(r).failed || []).map(c => text[c] || String(c).replace(/_/g, ' '));
}

const TITLE = { keeps: 'Would keep its place', loses: 'Would lose its place', gets: 'Would get a place', out: 'Would stay without a place' };

/** One line for a tooltip, with a tone. */
export function outlookLine(r, summary) {
  const v = jitoVerdict(r), n = thenOf(r), m = metaOf(summary)?.next;
  if (!v || !m) return '';
  const why = outlookReasons(r, summary)[0] || (n.rank != null ? `rank ${fmt(n.rank)} for ${fmt(m.places)} places` : 'not on the list of the pool');
  const small = why.charAt(0).toLowerCase() + why.slice(1);
  return `${v === 'loses' ? '{warn}' : v === 'out' ? '{dim}' : '{good}'}${TITLE[v]} in ${scoringText(summary)}: ${small}`;
}

/** The outlook on the validator page, above the tiles of the pools; '' without one. */
export function outlookHtml(r, summary) {
  const v = jitoVerdict(r), n = entryOf(r)?.next, then = thenOf(r), ahead = then !== n, meta = metaOf(summary), m = meta?.next;
  if (!v || !m) return '';
  const reasons = outlookReasons(r, summary), last = m.last_place, k = m.rules || {};
  let text = '', table = '', advice = '';
  if (reasons.length) text = `${v === 'loses' ? 'It has a place now, but ' : ''}${ahead ? `${v === 'loses' ? 'w' : 'W'}ith the settings of today it would be left out:` : `${v === 'loses' ? 'i' : 'I'}f the pool counted the scores today, it would be left out:`}`;
  else if (then.rank == null) text = `The pool does not have it on its list yet. It takes in validators with ${meta.steward?.minimum_stake_sol ? `${fmt(meta.steward.minimum_stake_sol)} SOL of stake` : 'enough stake'}${meta.steward?.minimum_voting_epochs ? ` and ${plural(meta.steward.minimum_voting_epochs, 'epoch')} of voting` : ''}.`;
  else {
    text = ahead ? `It would be number <b>${fmt(then.rank)}</b> for <b>${fmt(m.places)}</b> places, if all the others stay as they are.` : `If the pool counted the scores today, it would rank <b>${fmt(n.rank)}</b> for <b>${fmt(m.places)}</b> places.`;
    if (last) {
      const row = (name, own, line) => `<tr><td>${name}</td><td><b>${own}</b></td><td>${line}</td></tr>`;
      table = `<table class="jo-table"><thead><tr><th><span class="sr-only">Measure</span></th><th>today</th><th>last place</th></tr></thead><tbody>
        ${row(`Commission, highest in ${k.window_epochs} epochs`, pct(n.commission_max), pct(last.commission_max))}
        ${row(`Commission on MEV, average of ${k.window_epochs} epochs`, pct(n.mev_commission_avg), pct(last.mev_commission_avg))}
        ${row('Age, epochs', fmt(n.age), fmt(last.age))}</tbody></table>`;
    }
    if (!then.place) advice = `The pool sorts by commission, then by commission on MEV, then by age. A lower commission on MEV counts from the next epoch on, a lower commission only after ${k.window_epochs} epochs.`;
  }
  const proof = m.compared ? `SONDA repeats the rules of the pool on the same accounts: for the last scoring ${m.match_pct >= 100 ? `all ${fmt(m.compared)} scores` : `${m.match_pct}% of ${fmt(m.compared)} scores`} came out the same.` : '';
  return `<div class="jo is-${v}">
    <div class="jo-main">
      <div class="jo-when">Next scoring of the Jito pool: ${esc(scoringText(summary))}</div>
      <div class="jo-title">${TITLE[v]}</div>
      <p>${text}</p>
      ${reasons.length ? `<ul>${reasons.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${then.place ? '' : '<p class="jo-way" hidden></p>'}<p class="jo-leaves" hidden></p>${advice ? `<p class="jo-advice">${advice}</p>` : ''}
    </div>
    ${table}
    <p class="jo-note">${proof} Commissions, votes and BAM can still change before the scoring. <a href="/jito-stake-pool/?id=${encodeURIComponent(r.vote_account)}">All places of the pool</a></p>
  </div>`;
}

/** Below the verdict: the smallest change that gives a place, and when the stake goes. */
export async function fillWay(el, r) {
  const way = el.querySelector('.jo-way'), goes = el.querySelector('.jo-leaves'), d = goes && await fetchJito(), x = d?.rows.find(q => q.vote === r.vote_account);
  if (!x || !goes.isConnected) return;
  for (const [line, text] of [[way, x.place ? '' : wayText(x, d)], [goes, leavesText(x, d)]]) if (line && text) { line.textContent = text; line.hidden = false; }
}
