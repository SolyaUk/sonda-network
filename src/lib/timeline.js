/**
 * Validator page, card "What has happened": every event that SONDA knows of one validator, the
 * newest first, and the address of its feed. Mainnet only, written by the backend in plain words:
 *   epochs/mainnet-beta/timeline/<vote>.json   { fields: [date, epoch, kind, text], events: [[...], ...] }
 *   feeds/<vote>.xml                           the last thirty as Atom
 * What a move cost in votes comes from series/<vote>.json, after_moves.
 */
import { eventsOf, feedUrl } from './events.js';
import { loadIfAny } from './load.js';
import { plural } from './formatters.js';
import { onTaller, roomFor } from './one-screen.js';
import { saidName } from './share.js';
import { copyButtonHtml, esc } from './ui.js';
import { fetchSeries } from './validator-epochs.js';

/** How many events stand there before "Show all": as many as leave the whole card on the screen. */
const MOST = 8, LEAST = 4, ON_A_PHONE = 6;

const svg = (d) => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PERCENT = svg('<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>');
/** Groups of the filter: what they are called, the kinds in them, their mark. */
export const GROUPS = [
  { key: 'warning', name: 'Warnings', kinds: ['warning'], icon: svg('<path d="M12 4L2.8 20h18.4z"/><path d="M12 10v4.5M12 17.4v.1"/>') },
  { key: 'moved', name: 'Moves', kinds: ['moved', 'first'], icon: svg('<path d="M4 12h15M13 6l6 6-6 6"/>') },
  { key: 'commission', name: 'Commission', kinds: ['commission', 'mev_commission'], icon: PERCENT },
  { key: 'outage', name: 'Online and offline', kinds: ['outage', 'dark', 'steady'], icon: svg('<path d="M12 3v8"/><path d="M6.3 7.2a8 8 0 1 0 11.4 0"/>') },
  // others did it, not the validator: neighbours that went dark, its shared risk, DoubleZero
  { key: 'around', name: 'Around it', kinds: ['near', 'risk', 'network'], icon: svg('<circle cx="12" cy="12" r="2.6"/><circle cx="4.5" cy="6" r="1.7"/><circle cx="19.5" cy="6" r="1.7"/><circle cx="12" cy="21" r="1.7"/><path d="M6 7.2l4 3M18 7.2l-4 3M12 14.8v4.4"/>') },
  { key: 'stake', name: 'Foundation', kinds: ['stake', 'program'], icon: svg('<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>') },
  { key: 'software', name: 'Software', kinds: ['software'], icon: svg('<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>') },
];
const groupOf = (kind) => GROUPS.find(g => g.kinds.includes(kind)) || GROUPS[1];
/** Good news in a group of bad ones: a mark of its own. */
const STEADY = { key: 'steady', icon: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>') };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** What a move did to the votes; after_moves = [[epoch, before, after, minutes]], points of 100 next to the validator in the middle. */
export function costText(row) {
  if (!row) return '';
  const [, before, after, minutes] = row, by = after - before;
  const cost = minutes == null ? '' : minutes < 1 ? 'It cost less than a minute of votes' : minutes < 90 ? `It cost ${plural(Math.round(minutes), 'minute')} of votes` : `It cost about ${plural(Math.round(minutes / 60), 'hour')} of votes`;
  const then = Math.abs(by) < 0.1 ? 'its voting stayed as good as before' : `its voting got ${Math.abs(by) < 0.5 ? 'a little ' : ''}${by > 0 ? 'better' : 'worse'}, by ${Math.abs(by).toFixed(2)} points of 100`;
  return cost ? `${cost}, and ${then}.` : `${then[0].toUpperCase()}${then.slice(1)}.`;
}

/** The address of a feed for a reader, and the command that brings it into a channel of Slack. */
export const feedRows = (url) => `
      <div class="tl-copy"><span>For a feed reader</span><code>${esc(url)}</code>${copyButtonHtml(url, 'Copy the address of the feed')}</div>
      <div class="tl-copy"><span>For a channel in Slack</span><code>/feed subscribe ${esc(url)}</code>${copyButtonHtml(`/feed subscribe ${url}`, 'Copy the command')}</div>`;

/** Fills the card; false when there is no file for this validator. */
export async function renderTimeline(el, r) {
  const [doc, series] = await Promise.all([loadIfAny(`/epochs/mainnet-beta/timeline/${r.vote_account}.json`), fetchSeries(r.vote_account)]);
  const events = eventsOf(doc), costs = new Map((series?.after_moves || []).map(row => [row[0], row]));
  if (!events.length) return false;
  const groups = GROUPS.map(g => ({ ...g, n: events.filter(e => groupOf(e.kind).key === g.key).length })).filter(g => g.n);
  // new versions are most of the list and the least news: they are off until asked for, unless there is nothing else
  const on = new Set(groups.filter(g => g.key !== 'software' || groups.length === 1).map(g => g.key));
  const card = el.closest('.v-card') || el;
  let all = false, few = MOST;
  const row = (e) => {
    const g = e.kind === 'steady' ? STEADY : groupOf(e.kind), more = e.kind === 'moved' ? costText(costs.get(e.epoch)) : '';
    return `<li class="tl-row is-${g.key}"><i class="tl-mark">${g.icon}</i><time datetime="${e.date}" data-tip="Epoch ${e.epoch}">${Number(e.date.slice(8))} ${MONTHS[e.date.slice(5, 7) - 1]}</time><p>${esc(e.text)}${more ? `<small>${more}</small>` : ''}</p></li>`;
  };
  const draw = () => {
    const mine = events.filter(e => on.has(groupOf(e.kind).key)), shown = all ? mine : mine.slice(0, few), years = [];
    for (const e of shown) { const y = e.date.slice(0, 4); if (years.at(-1)?.[0] !== y) years.push([y, []]); years.at(-1)[1].push(e); }
    el.querySelector('.tl-list').innerHTML = mine.length ? years.map(([y, list]) => `<h3 class="tl-year">${y}</h3><ol>${list.map(row).join('')}</ol>`).join('') : '<p class="tl-none">Nothing of this kind.</p>';
    const button = el.querySelector('.h-more');
    button.hidden = mine.length <= few;
    button.textContent = all ? 'Show the latest' : `Show all ${mine.length}`;
    el.querySelectorAll('.tl-kinds button').forEach(b => b.setAttribute('aria-pressed', String(on.has(b.dataset.key))));
  };
  const url = feedUrl(r.vote_account);
  el.innerHTML = `<div class="tl">
    <div class="tl-kinds" role="group" aria-label="What to show">${groups.map(g => `<button type="button" class="is-${g.key}" data-key="${g.key}" aria-pressed="true"><i class="tl-mark">${g.icon}</i>${g.name}<b>${g.n}</b></button>`).join('')}</div>
    <div class="tl-main"><div class="tl-list"></div><button type="button" class="h-more" hidden></button></div>
    <aside class="tl-feed"><h3>Know when something happens</h3>
      <p>The same events come as a feed: moves, commissions, outages, the delegation of the Solana Foundation, what changes around the validator, and warnings for the operator. No account needed.</p>${feedRows(url)}</aside></div>`;
  el.querySelector('.tl-kinds').addEventListener('click', (e) => {
    const key = e.target.closest('button')?.dataset.key;
    if (!key) return;
    // with every kind on, a press leaves only that one: this is what people mean by it
    if (on.size === groups.length || (on.size === groups.length - 1 && !on.has('software') && key !== 'software')) { on.clear(); on.add(key); } else if (on.has(key)) { on.delete(key); if (!on.size) groups.forEach(g => on.add(g.key)); } else on.add(key);
    draw();
  });
  el.querySelector('.h-more').addEventListener('click', () => { all = !all; draw(); });
  const fit = () => {
    if (all) return;
    few = el.clientWidth < 700 ? ON_A_PHONE : MOST; draw();
    if (el.clientWidth < 700) return;
    const list = el.querySelector('.tl-list');
    while (few > LEAST && roomFor(card, [list], { min: 0, max: 9999 }) < list.offsetHeight) { few--; draw(); }
  };
  onTaller(fit);
  fit();
  el.shared = { events, name: saidName(r) };
  return true;
}
