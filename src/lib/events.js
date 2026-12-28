/**
 * What has happened to one validator, as the backend writes it (epochs/mainnet-beta/timeline/<vote>.json):
 * { fields: ["date", "epoch", "kind", "text"], events: [[...], ...] }, the newest first. Only numbers
 * and strings here, no page: the card, the function that serves the page and the tools for
 * assistants read it.
 */
export const DATA = 'https://data.sonda.network';
/** The same events as a feed, Atom. */
export const feedUrl = (vote) => `${DATA}/feeds/${vote}.xml`;
/** What happens at one hosting provider (analyzer 3.31.0): who came and left, common outages, announced work. */
export const hostFeedUrl = (slug) => `${DATA}/feeds/host/${slug}.xml`;
export const NETWORK_FEED = `${DATA}/events.xml`;

/** [{ date, epoch, kind, text }], whatever else the file gets one day. */
export function eventsOf(doc) {
  const at = Object.fromEntries((doc?.fields || []).map((f, i) => [f, i]));
  return answered((doc?.events || []).map(e => ({ date: e[at.date], epoch: e[at.epoch], kind: e[at.kind], text: e[at.text] })).filter(e => /^\d{4}-\d\d-\d\d$/.test(e.date) && e.text));
}
const parts = (v) => (v.match(/\d+/g) || []).slice(0, 3).map(Number), atLeast = (a, b) => { const x = parts(a), y = parts(b), i = x.findIndex((n, k) => n !== y[k]); return i < 0 || x[i] > (y[i] ?? 0); };
const versionAfter = (e) => (e.kind === 'software' ? e.text.match(/ to (\d\S*)$/)?.[1] : null);
/** What the delegation program asks a version for: { need, from: epoch or null }, null for every other event. */
function asked(e) {
  if (e.kind !== 'warning' || !e.text.includes('delegation program of the Solana Foundation') || /testnet/.test(e.text)) return null;
  const ahead = e.text.match(/^From epoch (\d+).* older than (\d[\d.]*\d)/), now = e.text.match(/It needs (\d[\d.]*\d)/);
  return ahead ? { need: ahead[2], from: Number(ahead[1]) } : now ? { need: now[1], from: null } : null;
}
/**
 * A warning about a version stays in the file after the update, and read alone it says that there is still something
 * to do. The update that answered it takes its place: "Updated to 4.5.2, which the program needs from epoch 1129".
 */
function answered(events) {
  const by = new Map(), gone = new Set();
  events.forEach((e, i) => {
    const want = asked(e);
    if (!want) return;
    for (let k = i - 1; k >= 0; k--) {
      const got = versionAfter(events[k]);
      if (!got || !atLeast(got, want.need)) continue;
      const had = by.get(k);
      gone.add(e);
      if (!had || !atLeast(had.need, want.need) || (had.need === want.need && want.from)) by.set(k, { ...want, got });
      break;
    }
  });
  return by.size ? events.filter(e => !gone.has(e)).map(e => { const x = by.get(events.indexOf(e)); return x ? { ...e, kind: 'program', text: `Updated to ${x.got}${x.got === x.need ? ', which' : ':'} the delegation program of the Solana Foundation needs${x.got === x.need ? '' : ` ${x.need}`}${x.from ? ` from epoch ${x.from}` : ''}` } : e; }) : events;
}
/** The version that a validator runs since its last update, null when no update is on record. */
export const versionOf = (events) => { for (const e of events) { const v = versionAfter(e) || e.text.match(/^Updated to (\d[^\s:,]*)[:,]/)?.[1]; if (v) return v; } return null; };
/** New versions are most of the list and the least news. */
export const newsOf = (events) => (events.some(e => e.kind !== 'software') ? events.filter(e => e.kind !== 'software') : events);
