/**
 * What is planned on Solana, day by day (contract R15.46): https://data.sonda.network/calendar.json,
 * { meta: { updated }, events: [{ id, cluster, kind, start, title, text, url, done, changed }] }, and the same as
 * calendars that a program of the reader keeps up to date (calendar.ics and one for each cluster).
 * `start` is a day, or a day with an hour when the hour is known. Only numbers and strings here, no page.
 */
export const CALENDARS = [['all', 'Everything', 'calendar.ics'], ['mainnet-beta', 'mainnet', 'calendar/mainnet-beta.ics'], ['testnet', 'testnet', 'calendar/testnet.ics'], ['devnet', 'devnet', 'calendar/devnet.ics']];
export const EPOCHS_ICS = 'calendar/epochs.ics';
const HOST = 'data.sonda.network', DAY = 86400000;
/** Where a calendar is taken: { google, apps, address }. Google asks for the address itself, other programs open webcal: links. */
export const linksOf = (file) => ({ google: `https://www.google.com/calendar/render?cid=${encodeURIComponent(`webcal://${HOST}/${file}`)}`, apps: `webcal://${HOST}/${file}`, address: `https://${HOST}/${file}` });

/** Events still ahead, the nearest first: [{ cluster, kind, day: "2026-12-28", hour: "23:30" or null, t, title, text, url }]. */
export function comingUp(doc, now = Date.now()) {
  const today = new Date(now).toISOString().slice(0, 10);
  return (doc?.events || []).filter(e => e && !e.done && /^\d{4}-\d\d-\d\d/.test(e.start || '') && e.title)
    .map(e => { const hour = /T(\d\d:\d\d)/.exec(e.start)?.[1] || null, day = e.start.slice(0, 10); return { cluster: e.cluster, kind: e.kind, day, hour, t: hour ? Date.parse(e.start) : Date.parse(`${day}T00:00:00Z`), title: e.title, text: e.text || '', url: e.url || null }; })
    .filter(e => (e.hour ? e.t > now : e.day >= today)).sort((a, b) => a.t - b.t);
}
/** "today", "tomorrow", "in 3 days" */
export function inDays(e, now = Date.now()) {
  const n = Math.round((Date.parse(`${e.day}T00:00:00Z`) - Date.parse(`${new Date(now).toISOString().slice(0, 10)}T00:00:00Z`)) / DAY);
  return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
}
