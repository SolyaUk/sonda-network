/**
 * How decentralized the network is, now and since May 2024 (/decentralization): how many hold a
 * third of the stake, by which parts of the world the stake lies, where its middle is, and what a
 * failure of the largest would do. Under Alpenglow a block becomes final in one round of votes
 * when 80% of the stake answers and in two rounds when 60% does.
 * Only numbers and strings here, no page: the words of the page use it too.
 */
import { continentOf } from './countries.js';
import { grouped } from './plain.js';

export const KINDS = [['validator', 'validators'], ['provider', 'hosting providers'], ['city', 'cities'], ['country', 'countries']];
export const SLOWER = 20, STOPS = 40;   // percent of the stake that has to go silent
/** What happens to finality when so much of the stake goes silent: ok, slow or stop. */
export const failureOf = (pct) => (pct >= STOPS ? 'stop' : pct > SLOWER ? 'slow' : 'ok');

const FRANKFURT = { lat: 50.11, lon: 8.68 }, RAD = Math.PI / 180;
export const HUB = FRANKFURT;
/** Kilometres between two places [lat, lon]. */
export const kmBetween = (a, b) => 12742 * Math.asin(Math.sqrt(Math.sin(((b[0] - a[0]) * RAD) / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(((b[1] - a[1]) * RAD) / 2) ** 2));

// seas and shores where the middle of the stake may lie: [words, south, north, west, east]
const SEAS = [['in the sea east of Iceland', 62.3, 67.5, -13.5, -5], ['in Iceland', 63.3, 66.6, -24.5, -13.5], ['near the Faroe Islands', 60.8, 62.3, -10, -4], ['near Shetland', 59.4, 60.8, -3, 0.4], ['in the sea off Norway', 58, 63.5, 0.4, 5.2], ['in the North Sea', 52.5, 58, -0.5, 8], ['in Scotland', 55, 58.7, -6, -2], ['in Norway', 58, 71, 5.2, 12]];
export function placeOfMiddle([lat, lon]) {
  const at = SEAS.find(([, s, n, w, e]) => lat >= s && lat < n && lon >= w && lon < e);
  return at ? at[0] : `at ${Math.abs(lat).toFixed(1)}\u00b0 ${lat < 0 ? 'south' : 'north'}, ${Math.abs(lon).toFixed(1)}\u00b0 ${lon < 0 ? 'west' : 'east'}`;
}

/**
 * The stake by parts of the world for bands that lie on one another: the three largest cities of
 * Europe, the rest of Europe, North America, Asia and everybody else, together 100%. t =
 * trends.json, with or without the past; it names the larger countries, so the last band has the
 * smallest ones too. Returns [{ key, name, values }] from the bottom up.
 */
export function regionsOf(t) {
  const n = t.epochs.length, sums = {}, add = (key, values) => { const s = sums[key] ??= new Array(n).fill(0); for (let i = 0; i < n; i++) s[i] += values[i] || 0; };
  // by.continent, when the files have it, counts every country
  if (t.by.continent?.EU) for (const c of ['EU', 'NA', 'AS']) add(c, t.by.continent[c]?.stake_pct || []);
  else for (const [cc, x] of Object.entries(t.by.country || {})) { const c = continentOf(cc); if (c === 'EU' || c === 'NA' || c === 'AS') add(c, x.stake_pct); }
  const tops = Object.entries(t.by.city || {}).filter(([key]) => continentOf(key.slice(-2)) === 'EU' && /, [A-Z]{2}$/.test(key)).sort((a, b) => (b[1].stake_pct[n - 1] || 0) - (a[1].stake_pct[n - 1] || 0)).slice(0, 3);
  const cities = tops.map(([key, x]) => ({ key, name: key.slice(0, -4).replace('Frankfurt am Main', 'Frankfurt'), values: Array.from({ length: n }, (_, i) => x.stake_pct[i] || 0) }));
  const none = new Array(n).fill(0), rest = (sums.EU || none).map((v, i) => Math.max(0, v - cities.reduce((a, c) => a + c.values[i], 0)));
  const others = none.map((_, i) => Math.max(0, 100 - cities.reduce((a, c) => a + c.values[i], 0) - rest[i] - (sums.NA?.[i] || 0) - (sums.AS?.[i] || 0)));
  return [...cities, { key: 'europe', name: 'Rest of Europe', short: 'Europe', values: rest }, { key: 'na', name: 'North America', short: 'America', values: sums.NA || none }, { key: 'as', name: 'Asia', values: sums.AS || none }, { key: 'else', name: 'Everywhere else', values: others }];
}

/** The way of the middle, smoothed over about a month, that begins and ends in the true points: [[lat, lon], ...], null where nothing is known. */
export function smoothWay(centre, reach = 14) {
  return centre.map((c, i) => {
    if (!c) return null;
    const r = Math.min(reach, i, centre.length - 1 - i), part = centre.slice(i - r, i + r + 1).filter(Boolean);
    return [part.reduce((s, p) => s + p[0], 0) / part.length, part.reduce((s, p) => s + p[1], 0) / part.length];
  });
}

/** Numbers of the epochs that a table by half-years shows: the first one, then the first of every January and July, and the last. */
export function halfYears(dates) {
  const out = [0];
  dates.forEach((d, i) => { const half = (x) => `${x.slice(0, 4)}${x.slice(5, 7) < '07' ? 'a' : 'b'}`; if (i && half(d) !== half(dates[i - 1])) out.push(i); });
  if (out[out.length - 1] !== dates.length - 1) out.push(dates.length - 1);
  return out;
}
/** Number of the epoch that ran when a day began, -1 for a day before all of them. */
export const epochOn = (dates, day) => dates.filter(d => d <= day).length - 1;

/**
 * Articles of December 2026 set the count of that day against one of April 2025 and call that a year. In sentences, the figures in [[...]];
 * before, begun: how many ran on 1 January 2025 and 2026; end: how many run now, or ran when the year ended (over). link(word, address)
 */
export const notHalf = ({ before, begun, end, over }, link) => {
  const n = (v) => `[[${grouped(v)}]]`;
  return [`No. It began the year with ${n(begun)} and ${over ? `ended it with ${n(end)}` : `has ${n(end)} now`}, ${n(begun - end)} fewer.`, `The 1,295 that some articles give for "a year ago" is ${link('the count of the Solana Foundation', 'https://solana.com/news/network-health-report-june-2025')} of 16 April 2025.`, `The big drop was in 2025, from ${n(before)} to ${n(begun)}.`];
};
