/**
 * How far the changes planned for Solana are: /roadmap and its words. Only numbers and strings here, so that the function of
 * Cloudflare Pages can use it too. Five stations: announced, a proposal with a number, in the software of validators, next in
 * line for mainnet, live. The last three come from metrics.upgrades of network_summary.json (`later`, `queue`) and from
 * `opened` of releases.json, which has every feature that went live since May 2024 (contract R15.55).
 */
import { DATES } from '../data/simd-dates.js';
import { ITEMS, STATIONS } from '../data/roadmap.js';

const DAY = 86400000, at = (d) => Date.parse(`${d}T00:00:00Z`);
/** The day on which a proposal was written. A feature says it itself too (`proposed`, R17.43): for one with several numbers that is the earliest. */
const four = (n) => String(n).padStart(4, '0'), written = (simd, f = null) => DATES[simd] || (f?.simds?.length === 1 ? f.proposed : null) || null;

function stateOf(item, u, opened) {
  const mine = (list) => (list || []).filter(f => (item.features?.includes(f.id) || f.simds?.some(n => item.simds.includes(four(n)))) && (!item.title || String(f.title || '').toLowerCase().includes(item.title)));
  const on = mine(opened), queue = mine(u?.queue), later = mine(u?.later), least = (list) => Math.min(...list.map(f => f.ready_stake_pct ?? 0));
  const since = on.map(f => f.date).filter(Boolean).sort().at(-1) || null, dates = item.simds.map(n => written(n)).filter(Boolean).sort(), base = { part: false, steps: null, ready: null, since: null, proposed: dates[0] || null };
  if (on.length) {
    const of = Math.max(item.steps || 0, on.length + queue.length + later.length), whole = !item.part && on.length >= of;
    return { ...base, at: 4, since, part: !whole, steps: whole || item.part ? null : { on: on.length, of }, next: queue.length ? least(queue) : null };
  }
  if (queue.length) return { ...base, at: 3, ready: least(queue) };
  if (later.length) return { ...base, at: 2, ready: least(later) };
  return { ...base, at: item.simds.length ? 1 : 0, since: dates[0] || null };
}

/**
 * How long proposals took: { days: [{ simd, title, days, date }], half, fastest, slowest }, the fastest first. Each number once, on the day
 * when its first feature went live: the same count as `from_proposal_days` of releases.json. Only those that did: who still waits or was refused is not in it.
 */
export function agesOf(opened) {
  const by = new Map();
  for (const f of opened || []) for (const n of (f.simds || []).map(four)) {
    const from = written(n, f), had = by.get(n);
    if (!from || !f.date || at(f.date) < at(from)) continue;
    if (!had || f.date < had.date) by.set(n, { simd: n, title: f.title, date: f.date, days: Math.round((at(f.date) - at(from)) / DAY) });
  }
  const days = [...by.values()].sort((a, b) => a.days - b.days || (a.simd < b.simd ? -1 : 1)), n = days.length;
  return n < 20 ? null : { days, half: Math.round((days[(n - 1) >> 1].days + days[n >> 1].days) / 2), fastest: days[0], slowest: days[n - 1] };
}

/** { items: [{ ...ITEMS, at, part, steps, ready, since, proposed }], stations: [[item]], planned, ages }; null without the queue of features. */
export function roadmapOf(summary, releases) {
  const u = summary?.metrics?.upgrades;
  if (!u?.queue) return null;
  // the summary knows the last ten that went live, releases.json all of them with their days
  const opened = releases?.opened?.length ? releases.opened : u.opened || [], items = ITEMS.map(x => ({ ...x, ...stateOf(x, u, opened) }));
  const near = (x) => (x.at === 4 ? (x.steps ? x.steps.on / x.steps.of : x.part ? 0.1 : 1) : x.ready ?? 0);
  const stations = STATIONS.map((_, k) => items.filter(x => x.at === k).sort((a, b) => (k === 1 ? (a.proposed < b.proposed ? -1 : 1) : near(b) - near(a))));
  return { items, stations, planned: items.filter(x => x.promised).length, ages: agesOf(releases?.opened) };
}

/** Three or four words about where it is: "83% of stake ready", "3 of 5 steps", "since 16 October". */
export function shortState(x, day) {
  if (x.at === 4) return x.steps ? `${x.steps.on} of ${x.steps.of} steps` : x.part ? 'the first part' : x.since ? `since ${day(x.since)}` : 'on mainnet';
  if (x.at === 3 || x.at === 2) return `${x.ready < 1 ? x.ready.toFixed(1) : Math.floor(x.ready)}% of stake ready`;
  return x.at === 1 ? `since ${day(x.proposed)}` : x.promised ? `for ${x.promised.replace(/^by /, '')}` : 'no number yet';
}
