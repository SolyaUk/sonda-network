/**
 * The history before our own snapshots, for the words of pages (src/lib/words/). A function of
 * Cloudflare has no time to read past.json, and that file never changes, so parts of it are kept
 * with the site:
 *   src/data/past-months.json  one epoch of every month, places by share of stake (/history)
 *   src/data/past-lines.json   every epoch: how many hold a third of the stake, the largest
 *                              place, the middle of the stake, clients (/decentralization, /clients)
 *   src/data/past-2021.json    how many validators there were since September 2021 and what happened
 *                              to them, out of past_2021.json (/decentralization, /history)
 *   src/data/past-map.json     one epoch of every week: validators and stake by city (/map)
 *   src/data/datasets.json     the list of tables with the history (/data)
 *   node tools/past-months.mjs [folder with saved files, named as for tools/year.mjs]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { PLACES } from '../src/data/places.js';
import { parted, pastLines } from '../src/lib/past-lines.js';
import { weeksOf } from '../src/lib/map-weeks.js';

const folder = process.argv[2], DATA = 'https://data.sonda.network/', E = 'epochs/mainnet-beta/';
/** A public file, out of the folder (epochs_mainnet-beta_past.json) or from the network; null when it is not there. */
const read = async (name) => {
  if (folder) { const file = `${folder}/${name.replaceAll('/', '_')}.json`; return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null; }
  const res = await fetch(`${DATA}${name}.json`, { headers: { 'user-agent': 'SONDA past' } });
  return res.ok ? res.json() : null;
};
const [past, early, voted, moves, sets, stays] = await Promise.all([`${E}past`, `${E}past_2021`, `${E}past_voted`, `${E}moves`, 'datasets/index', `${E}past_stays`].map(read));
const at = past.dates.map((d, i) => (i && past.dates[i - 1].slice(0, 7) === d.slice(0, 7) ? -1 : i)).filter(i => i >= 0);
const pick = (xs) => at.map(i => xs[i] ?? null), LEAST = 0.3;
const shares = (by) => Object.fromEntries(Object.entries(by).filter(([key]) => key !== 'Unknown').map(([key, x]) => [key, pick(x.stake_pct).map(v => Math.round((v || 0) * 10) / 10)]).filter(([key, xs]) => PLACES.includes(key) || xs.some(v => v >= LEAST)));
// the two largest hosts of one epoch together: the epoch when they had the most
const hosts = Object.entries(past.by.provider).filter(([key]) => key !== 'Unknown').map(([, x]) => x.stake_pct);
const two = past.dates.map((_, i) => { const v = hosts.map(x => x[i] || 0).sort((a, b) => b - a); return v[0] + v[1]; }), most = Math.max(...two);
const out = { dates: pick(past.dates), to_epoch: past.meta.to_epoch, two_most: { pct: Math.round(most * 10) / 10, date: past.dates[two.indexOf(most)] }, validators: pick(past.lines.validators), provider: shares(past.by.provider), country: shares(past.by.country), city: shares(past.by.city) };
const map = stays ? weeksOf(past, stays) : null, held = map ? Object.keys(map.cities).filter(k => map.cities[k].n[0] > 0) : [];
if (map) out.first_week = { date: map.dates[0], validators: map.validators[0], cities: held.length, countries: new Set(held.map(k => k.slice(-2))).size, half_km: map.half_km[0], continents: Object.fromEntries(Object.entries(map.continents).map(([k, xs]) => [k, xs[0]])) };
const write = (name, text) => writeFileSync(new URL(`../src/data/${name}.json`, import.meta.url), text);
write('past-months', `${JSON.stringify(out).replace(/("(?:dates|validators|provider|country|city)":)/g, '\n$1').replace(/\],"/g, '],\n"')}\n`);
console.log(`${out.dates.length} months, ${['provider', 'country', 'city'].map(k => `${Object.keys(out[k]).length} by ${k}`).join(', ')}`);

const lines = pastLines(parted(past));
write('past-lines', `{\n${Object.entries(lines).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(`${lines.dates.length} epochs, clients ${Object.keys(lines.clients).join(', ')}`);

// ---- the map week by week ----
if (map) {
  write('past-map', `{\n${Object.entries(map).map(([k, v]) => `${JSON.stringify(k)}: ${k === 'cities' ? `{\n${Object.entries(v).map(([name, c]) => `${JSON.stringify(name)}: ${JSON.stringify(c)}`).join(',\n')}\n}` : JSON.stringify(v)}`).join(',\n')}\n}\n`);
  console.log(`${map.dates.length} weeks of the map, ${Object.keys(map.cities).length} cities`);
}

// ---- before the chain remembers: the public records of the Solana Foundation and Marinade Finance ----
if (early) {
  if (early.epochs[early.epochs.length - 1] !== past.epochs[0] - 1) throw new Error('past_2021.json does not end where past.json begins');
  const { dates, by, lines: L } = early, first = L.validators.findIndex(v => v != null), n = L.validators, one = (v) => Math.round(v * 10) / 10;
  const amazon = by.provider.Amazon.stake_pct, top = Math.max(...amazon), third = amazon.map((v, i) => (v > 100 / 3 ? i : -1)).filter(i => i >= 0);
  // the last epoch before Hetzner cut its servers off, on 2 November 2022, and the next one
  const at_ = dates.findLastIndex(d => d <= '2022-11-02'), H = by.provider.Hetzner, before = H.stake_pct[at_] >= H.stake_pct[at_ - 1] - 3 ? at_ : at_ - 1, after = before + 1;
  // two waves of validators that had the same stake from one source each: how many went is counted by name (contract R15.47)
  const wave = (a, b, days, validators, when) => {
    let best = null;
    for (let i = dates.findIndex(d => d >= a); dates[i] < b; i++) for (let k = i + 1; k < dates.length && Date.parse(dates[k]) - Date.parse(dates[i]) <= days * 86400000; k++) if (!best || n[i] - n[k] > best.fell) best = { i, k, fell: n[i] - n[k] };
    if (best.fell < validators * 0.6) throw new Error(`the line does not show ${validators} validators leaving after ${a}, only ${best.fell}`);
    return { when, from: dates[best.i], to: dates[best.k], validators, net: best.fell };
  };
  const most = Math.max(...n.filter(v => v != null)), big = (dim, i) => { const [key, x] = Object.entries(by[dim]).filter(([k]) => !/^Unknown/.test(k)).sort((p, q) => (q[1].stake_pct[i] || 0) - (p[1].stake_pct[i] || 0))[0]; return [key, one(x.stake_pct[i])]; };
  // one epoch of every month in the format of trends.json, for the server of assistants (src/lib/mcp.js)
  const m = dates.map((d, i) => (i && dates[i - 1].slice(0, 7) === d.slice(0, 7) ? -1 : i)).filter(i => i >= 0), take = (xs) => m.map(i => xs?.[i] ?? null);
  const part = (dim) => Object.fromEntries(Object.entries(by[dim]).filter(([k, x]) => !/^Unknown/.test(k) && m.some(i => x.stake_pct[i] >= 1)).map(([k, x]) => [k, { stake_pct: take(x.stake_pct).map(v => one(v || 0)) }]));
  const months = { epochs: take(early.epochs), dates: take(dates), lines: Object.fromEntries(['validators', 'stake_sol', 'nakamoto_validator', 'nakamoto_provider', 'nakamoto_country'].map(k => [k, take(L[k])])), by: { provider: part('provider'), country: part('country'), city: {}, client: {} } };
  // who voted in the first epoch of past.json and still votes
  const then = Object.entries(voted?.voted || {}).filter(([, list]) => list.some(([a, b]) => a <= past.epochs[0] && b >= past.epochs[0])).map(([v]) => v), now = then.filter(v => moves?.stays[v]?.some(([, to]) => to == null));
  // the two best months by shared risk, at least a year apart: the lowest one, and the lowest of the rest when it is almost as good
  const risk = [...dates.map((d, i) => [d, L.shared_fate?.[i]]), ...past.dates.map((d, i) => [d, past.lines.shared_fate?.[i]])].filter(([, v]) => v != null).sort((a, b) => a[1] - b[1]), far = risk.find(([d]) => Math.abs(Date.parse(d) - Date.parse(risk[0]?.[0])) > 365 * 86400000);
  const calm = risk.length ? [risk[0], ...(far && far[1] - risk[0][1] < 0.5 ? [far] : [])].map(([d]) => d.slice(0, 7)).sort() : null;
  const old = {
    dates: dates.slice(first), validators: n.slice(first), from: dates[0], start: { date: dates[first], validators: n[first], provider: big('provider', first), country: big('country', first) },
    most: { date: dates[n.indexOf(most)], validators: most }, amazon: { most_pct: one(top), most_date: dates[amazon.indexOf(top)], third_from: third.length ? dates[third[0]] : null, third_to: third.length ? dates[third[third.length - 1]] : null },
    hetzner: { date: dates[before], stake_pct: one(H.stake_pct[before]), after_pct: one(H.stake_pct[after]), validators: H.validators[before], network: n[before], country: big('country', before) },
    waves: [wave('2023-02-20', '2023-04-01', 16, 812, 'March 2023'), wave('2024-01-10', '2024-02-20', 25, 330, 'early 2024')],
    best: calm,
    still: then.length ? { date: past.dates[0], of: past.lines.validators[0], now: now.length } : null,
    months,
  };
  write('past-2021', `{\n${Object.entries(old).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  console.log(`since 2021: ${old.dates.length} epochs`, JSON.stringify({ ...old, dates: undefined, validators: undefined, months: undefined }));
}

// ---- the list of tables with the history, contract R15.48 ----
if (sets) {
  write('datasets', `{\n"meta": ${JSON.stringify(sets.meta)},\n"datasets": [\n${sets.datasets.map(d => JSON.stringify(d)).join(',\n')}\n]\n}\n`);
  console.log(`${sets.datasets.length} tables: ${sets.datasets.map(d => `${d.name} ${d.rows}`).join(', ')}`);
}
