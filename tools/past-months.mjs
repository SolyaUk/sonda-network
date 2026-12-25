/**
 * The history before our own snapshots, for the words of pages (src/lib/words.js). A function of
 * Cloudflare has no time to read past.json, and that file never changes, so parts of it are kept
 * with the site:
 *   src/data/past-months.json  one epoch of every month, places by share of stake (/history)
 *   src/data/past-lines.json   every epoch: how many hold a third of the stake, the largest
 *                              place, the middle of the stake, clients (/decentralization, /clients)
 *   node tools/past-months.mjs [past.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PLACES } from '../src/data/places.js';
import { pastLines } from '../src/lib/past-lines.js';

const from = process.argv[2], url = 'https://data.sonda.network/epochs/mainnet-beta/past.json';
const past = from ? JSON.parse(readFileSync(from, 'utf8')) : await (await fetch(url)).json();
const at = past.dates.map((d, i) => (i && past.dates[i - 1].slice(0, 7) === d.slice(0, 7) ? -1 : i)).filter(i => i >= 0);
const pick = (xs) => at.map(i => xs[i] ?? null), LEAST = 0.3;
const shares = (by) => Object.fromEntries(Object.entries(by).filter(([key]) => key !== 'Unknown').map(([key, x]) => [key, pick(x.stake_pct).map(v => Math.round((v || 0) * 10) / 10)]).filter(([key, xs]) => PLACES.includes(key) || xs.some(v => v >= LEAST)));
// the two largest hosts of one epoch together: the epoch when they had the most
const hosts = Object.entries(past.by.provider).filter(([key]) => key !== 'Unknown').map(([, x]) => x.stake_pct);
const two = past.dates.map((_, i) => { const v = hosts.map(x => x[i] || 0).sort((a, b) => b - a); return v[0] + v[1]; }), most = Math.max(...two);
const out = { dates: pick(past.dates), to_epoch: past.meta.to_epoch, two_most: { pct: Math.round(most * 10) / 10, date: past.dates[two.indexOf(most)] }, validators: pick(past.lines.validators), provider: shares(past.by.provider), country: shares(past.by.country), city: shares(past.by.city) };
const write = (name, text) => writeFileSync(new URL(`../src/data/${name}.json`, import.meta.url), text);
write('past-months', `${JSON.stringify(out).replace(/("(?:dates|validators|provider|country|city)":)/g, '\n$1').replace(/\],"/g, '],\n"')}\n`);
console.log(`${out.dates.length} months, ${['provider', 'country', 'city'].map(k => `${Object.keys(out[k]).length} by ${k}`).join(', ')}`);

const lines = pastLines(past);
write('past-lines', `{\n${Object.entries(lines).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(`${lines.dates.length} epochs, clients ${Object.keys(lines.clients).join(', ')}`);
