/**
 * What has happened to one validator, as the backend writes it (epochs/mainnet-beta/timeline/<vote>.json):
 * { fields: ["date", "epoch", "kind", "text"], events: [[...], ...] }, the newest first. Only numbers
 * and strings here, no page: the card, the function that serves the page and the tools for
 * assistants read it.
 */
export const DATA = 'https://data.sonda.network';
/** The same events as a feed, Atom. */
export const feedUrl = (vote) => `${DATA}/feeds/${vote}.xml`;
export const NETWORK_FEED = `${DATA}/events.xml`;

/** [{ date, epoch, kind, text }], whatever else the file gets one day. */
export function eventsOf(doc) {
  const at = Object.fromEntries((doc?.fields || []).map((f, i) => [f, i]));
  return (doc?.events || []).map(e => ({ date: e[at.date], epoch: e[at.epoch], kind: e[at.kind], text: e[at.text] })).filter(e => /^\d{4}-\d\d-\d\d$/.test(e.date) && e.text);
}
/** New versions are most of the list and the least news. */
export const newsOf = (events) => (events.some(e => e.kind !== 'software') ? events.filter(e => e.kind !== 'software') : events);
