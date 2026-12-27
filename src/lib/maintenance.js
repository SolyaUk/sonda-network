/**
 * What hosting providers have announced, all of them together (notices.json, contract R15.49), and
 * whether announced work takes validators offline: that is counted from the common outages, which
 * carry the words of the provider where it had some. Only numbers and strings here, no page.
 */
const DAY = 86400000, at = (t) => Date.parse(t), sane = (n) => !!n && !!n.provider && !!n.title && Number.isFinite(at(n.from));
const midnight = (t) => Math.floor(t / DAY) * DAY;

/** { now, ahead, parts, over, pages }: whole sites apart from single racks and lines, what is over by itself, the newest first. */
export function planOf(doc, now = Date.now()) {
  const all = (doc?.notices || []).filter(sane), ended = (n) => n.state === 'over' || (n.to != null && at(n.to) < now), live = all.filter(n => !ended(n)), begun = (n) => n.state === 'now' || at(n.from) <= now, first = (a, b) => at(a.from) - at(b.from);
  return {
    now: live.filter(n => begun(n) && (n.part === 'site' || n.note)).sort(first), ahead: live.filter(n => !begun(n) && n.part === 'site').sort(first),
    parts: live.filter(n => n.part !== 'site' && !n.note).sort(first), over: all.filter(n => ended(n) && n.part === 'site').sort((a, b) => first(b, a)),
    pages: doc?.meta?.pages && typeof doc.meta.pages === 'object' ? Object.entries(doc.meta.pages).map(([name, p]) => ({ name, url: p?.url || null, ok: p?.ok !== false })) : [...new Set(all.map(n => n.provider))].map(name => ({ name, url: null, ok: true })),
  };
}

/** The days a chart of announced work covers: from this midnight on, at least ten and at most four weeks. */
export function spanOf(ahead, now = Date.now()) {
  const from = midnight(now), ends = ahead.map(n => midnight(at(n.to || n.from)) + 2 * DAY).filter(t => t <= from + 28 * DAY);
  return { from, to: Math.max(from + 10 * DAY, ...ends) };
}
/** Where a notice lies on that chart in percent: { left, width }; null when it is later than the chart. */
export function placeOn(n, { from, to }) {
  const a = Math.max(at(n.from), from), b = Math.min(n.to ? at(n.to) : a + 3600000, to);
  return a >= to ? null : { left: (100 * (a - from)) / (to - from), width: Math.max(0, (100 * (b - a)) / (to - from)) };
}
/** Midnights that get a label, few enough to be read: [{ t, left }]. */
export function ticksOf({ from, to }, most = 7) {
  const days = Math.round((to - from) / DAY), step = [1, 2, 3, 4, 7].find(x => days / x <= most) || 7;
  return Array.from({ length: Math.ceil(days / step) }, (_, i) => ({ t: from + i * step * DAY, left: (100 * i * step) / days }));
}

const placed = (e, n) => !(n.cities || []).length || (e.cities || []).some(c => n.cities.some(x => x.country_code === c.country_code && x.city.normalize('NFKD').slice(0, 5) === c.city.normalize('NFKD').slice(0, 5)));
/** The common outage that fell into the hours of a notice at the same provider and place, or null. */
export const outageOf = (n, events) => (events || []).find(e => typeof e.start === 'number' && e.provider === n.provider && (e.announced?.url ? e.announced.url === n.url : e.start * 1000 >= at(n.from) - 300000 && e.start * 1000 <= (n.to ? at(n.to) : at(n.from) + DAY) + 300000 && placed(e, n))) || null;

/**
 * Common outages at providers whose status pages go back that far, by what they had written:
 * { providers, all, planned, reported, silent, worst }; null when nothing is known.
 */
export function foretold(outages, past) {
  const providers = Object.keys(outages?.status_pages || {}).sort(), events = [...(outages?.events || []), ...(past?.events || [])].filter(e => providers.includes(e.provider)), kind = (k) => events.filter(e => k.includes(e.announced?.kind));
  const planned = kind(['maintenance']), reported = kind(['incident', 'repair']);
  if (events.length < 5) return null;
  return { providers, all: events.length, planned: planned.length, reported: reported.length, silent: events.length - planned.length - reported.length, since: past?.meta?.from?.slice(0, 10) || outages.since || null, worst: [...planned].sort((a, b) => (b.stake_pct || 0) - (a.stake_pct || 0))[0] || null };
}
