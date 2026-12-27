/**
 * The map of validators week by week, for /map/: where they stood and how much stake every city
 * held. Out of two pairs of files with one format, the lines (past.json, trends.json) and the
 * stays of validators (past_stays.json, moves.json). The first pair never changes, so what it
 * says is kept with the site (src/data/past-map.json, tools/past-months.mjs); the second one is
 * read by the page. Only numbers and strings here, no page.
 */
import { continentOf } from './countries.js';

const WEEK = 7 * 86400000, round = (v, k = 100) => (v == null ? null : Math.round(v * k) / k);

/** Numbers of the epochs to show: the first one, then one in a week, and the last one when it is asked for. */
export function weekly(dates, from = dates[0], end = false) {
  const out = []; let next = Date.parse(from);
  dates.forEach((d, i) => { const t = Date.parse(d); if (t >= next) { out.push(i); while (next <= t) next += WEEK; } });
  if (end && out.at(-1) !== dates.length - 1) {
    // the last week is not over: its place is taken by today
    if (out.length > 1 && Date.parse(dates.at(-1)) - Date.parse(dates[out.at(-1)]) < WEEK / 2) out.pop();
    out.push(dates.length - 1);
  }
  return out;
}

/**
 * { dates, validators, half_km, continents: { EU: [share, ...] }, cities: { "Tokyo, JP": { at: [lat, lon], n: [validators], pct: [share of stake] } } }
 * pct is left out for a city that never held enough stake to have a line of its own.
 */
export function weeksOf(lines, stays, { from, end = false } = {}) {
  const at = weekly(lines.dates, from, end), pick = (xs, k) => at.map(i => round(xs?.[i] ?? null, k)), cities = {};
  const place = stays.places.map(p => (p.city ? `${p.city}, ${p.country_code}` : null));
  const city = (key, p) => (cities[key] ??= { at: [round(p.lat), round(p.lon)], n: at.map(() => 0) });
  for (const list of Object.values(stays.stays)) for (const [a, b, i] of list) {
    if (!place[i]) continue;
    at.forEach((k, w) => { const e = lines.epochs[k]; if (a <= e && (b == null || e <= b)) city(place[i], stays.places[i]).n[w]++; });
  }
  for (const [key, x] of Object.entries(lines.by.city)) if (cities[key]) cities[key].pct = pick(x.stake_pct).map(v => v || 0);
  const continents = {};
  for (const [cc, x] of Object.entries(lines.by.country)) { const code = continentOf(cc); if (code) { const sum = continents[code] ??= at.map(() => 0); at.forEach((i, w) => { sum[w] += x.stake_pct[i] || 0; }); } }
  return { dates: at.map(i => lines.dates[i]), validators: pick(lines.lines.validators, 1), half_km: pick(lines.lines.half_km, 1), continents: Object.fromEntries(Object.entries(continents).map(([k, xs]) => [k, xs.map(v => round(v, 10))])), cities };
}

/** Two pieces one after the other as one: { ...the same, cities: [{ key, city, cc, at, n, pct }] }. */
export function joinWeeks(a, b) {
  const la = a.dates.length, lb = b.dates.length, zeros = (n) => Array(n).fill(0), both = (x, y) => [...(x || zeros(la)), ...(y || zeros(lb))];
  const keys = [...new Set([...Object.keys(a.cities), ...Object.keys(b.cities)])], conts = [...new Set([...Object.keys(a.continents), ...Object.keys(b.continents)])];
  return {
    dates: [...a.dates, ...b.dates], validators: [...a.validators, ...b.validators], half_km: [...a.half_km, ...b.half_km],
    continents: Object.fromEntries(conts.map(k => [k, both(a.continents[k], b.continents[k])])),
    cities: keys.map(key => { const x = a.cities[key], y = b.cities[key], i = key.lastIndexOf(', '); return { key, city: key.slice(0, i), cc: key.slice(i + 2), at: (y || x).at, n: both(x?.n, y?.n), pct: both(x?.pct, y?.pct) }; }),
  };
}

/** What stood where in one week: cities with validators, the largest first. */
export function cityRows(map, w) {
  return map.cities.filter(c => c.n[w] > 0).map(c => ({ key: c.key, city: c.city, cc: c.cc, lat: c.at[0], lon: c.at[1], count: c.n[w], pct: c.pct[w] })).sort((a, b) => b.pct - a.pct || b.count - a.count);
}

/**
 * The largest changes: a city, the four weeks in which its share moved the most, by how much.
 * Two changes of one city lie at least two months apart.
 */
export function jumpsOf(map, count = 6, span = 4) {
  const all = [];
  for (const c of map.cities) for (let w = span; w < map.dates.length; w++) { const d = c.pct[w] - c.pct[w - span]; if (Math.abs(d) >= 1) all.push({ c, w, from: w - span, change: round(d) }); }
  all.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  const out = [];
  for (const j of all) { if (out.length >= count) break; if (!out.some(o => o.c === j.c && Math.abs(o.w - j.w) < 9)) out.push(j); }
  return out;
}
