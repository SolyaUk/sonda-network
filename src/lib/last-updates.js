/**
 * How a validator takes a new release: epochs/mainnet-beta/updates.json (contract R16.9), from the
 * records of every minute since 25 May 2026.
 *   all, months[] = { updates, spare_pct, over_a_spare, in_place: { updates, unseen_pct, minutes, tenth_longest_min } }
 *   last = { vote: [[time, version before, after, minutes offline, over a spare server], ...] }, four at most, the latest first
 * A break shorter than a minute is not seen, so 0 minutes is "not seen offline" and never "no downtime".
 */
import { esc } from './ui.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (t, names, year) => { const d = new Date(t * 1000); return `${d.getUTCDate()} ${names[d.getUTCMonth()]}${year ? ` ${d.getUTCFullYear()}` : ''}`; };
/** 0.4 -> "under a minute", 4.4 -> "4 min", 95 -> "1 h 35 min" */
export const offText = (m) => (m < 1 ? 'under a minute' : m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h${Math.round(m % 60) ? ` ${Math.round(m % 60)} min` : ''}`);

/** The last updates of one validator: [{ t, before, after, minutes, spare }], the latest first. */
export function updatesOf(file, vote) {
  const at = ['time', 'before', 'after', 'minutes', 'over_a_spare'].map(k => file?.fields?.indexOf(k) ?? -1), rows = file?.last?.[vote];
  return at.some(i => i < 0) || !rows?.length ? [] : rows.map(r => ({ t: r[at[0]], before: r[at[1]], after: r[at[2]], minutes: r[at[3]], spare: !!r[at[4]] }));
}
/** A line for the card about its software, '' when nothing is known. */
export function lastUpdatesHtml(list, more = '') {
  if (!list.length) return '';
  const way = list.length < 2 ? '' : list.every(x => x.spare) ? 'always over a spare server' : list.every(x => !x.spare) ? 'always with a restart in place' : '';
  return `<div class="us-last"><span>Its last updates${way ? `, ${way}` : ''}</span><ol>${list.map(x => {
    const seen = x.minutes > 0, how = x.spare ? 'over a spare server' : 'with a restart in place';
    return `<li data-tip="${esc(`From ${x.before} to ${x.after} on ${day(x.t, LONG, true)}, ${how}\n${seen ? `Offline for ${offText(x.minutes)}` : 'Not seen offline'}`)}"><b>${esc(x.after)}</b><time datetime="${new Date(x.t * 1000).toISOString().slice(0, 10)}">${day(x.t, MONTHS)}</time><em class="${seen ? 'is-off' : 'is-on'}">${seen ? `${offText(x.minutes)} offline` : 'not seen offline'}</em></li>`;
  }).join('')}</ol>${more}</div>`;
}
