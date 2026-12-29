/**
 * One year of mainnet for the page about it (/solana-validators-<year>/), made from the public
 * files of SONDA and kept with the site as src/data/year-<year>.json. The page is drawn from this
 * file alone when the site is built, so it needs no script to be read.
 *
 *   node tools/year.mjs 2026 [folder with saved files]
 *
 * Run it again before a release while the year goes on, and once more when it is over: the last
 * epoch that began in the year is the end of it, and `complete` becomes true.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { codeOf } from '../src/lib/clients.js';
import { departuresOf } from '../src/lib/departures.js';
import { lastYear, LINE_SOL, yearsLater } from '../src/lib/survival.js';

const YEAR = Number(process.argv[2]), folder = process.argv[3], DATA = 'https://data.sonda.network/epochs/mainnet-beta/';
const read = async (name) => (folder ? JSON.parse(readFileSync(`${folder}/epochs_mainnet-beta_${name.replace('/', '_')}.json`, 'utf8')) : (await fetch(`${DATA}${name}.json`, { headers: { 'user-agent': 'SONDA year' } })).json());
const [past, trends, pastStays, moves, axis, outages, pastOutages, releases, pastVoted] = await Promise.all(['past', 'trends', 'past_stays', 'moves', 'series/axis', 'outages', 'past_outages', 'releases', 'past_voted'].map(read));

const [survival, departures, halts] = await Promise.all(['survival', 'departures', 'halts'].map(read));
const calendar = folder ? JSON.parse(readFileSync(`${folder}/calendar.json`, 'utf8')) : await (await fetch('https://data.sonda.network/calendar.json', { headers: { 'user-agent': 'SONDA year' } })).json();

const epochs = [...past.epochs, ...trends.epochs], dates = [...past.dates, ...trends.dates], n = past.epochs.length;
const i0 = dates.findIndex(d => d >= `${YEAR}-01-01`), after = dates.findIndex(d => d >= `${YEAR + 1}-01-01`), i1 = after < 0 ? dates.length - 1 : after - 1, E0 = epochs[i0], E1 = epochs[i1];
const range = Array.from({ length: i1 - i0 + 1 }, (_, i) => i0 + i), round = (v, d = 2) => (v == null ? null : Number(v.toFixed(d)));
const line = (key, digits) => range.map(i => round((i < n ? past.lines[key]?.[i] : trends.lines[key]?.[i - n]) ?? null, digits));
const share = (dim, key, i) => (i < n ? past.by[dim][key]?.stake_pct[i] : trends.by[dim][key]?.stake_pct[i - n]) || 0;

// ---------- places of every validator: the record before our own snapshots ends where these begin ----------
// one provider under two names in the two records
const ALIAS = { 'AS-PRIORITYCOLO2': 'PriorityColo' }, host = (p) => ALIAS[p.provider] || p.provider;
const same = (a, b) => host(a) === host(b) && a.city === b.city && a.country_code === b.country_code, ways = new Map();
for (const [file, end] of [[pastStays, pastStays.meta.to_epoch], [moves, null]]) {
  for (const [vote, list] of Object.entries(file.stays)) {
    const way = ways.get(vote) || ways.set(vote, []).get(vote);
    for (const [from, to, k] of list) way.push({ from, to: to ?? end ?? Infinity, at: file.places[k] });
  }
}
/** The same place in a row is one stay, and a visit elsewhere for two epochs at most, for an upgrade, is not a move. */
function settle(way) {
  const out = [];
  for (const x of way) {
    const last = out.at(-1), before = out.at(-2);
    if (last && same(last.at, x.at)) last.to = x.to;
    else if (before && same(before.at, x.at) && last.to - last.from < 2) { out.pop(); before.to = x.to; } else out.push({ ...x });
  }
  return out;
}
// ---------- who ran when ----------
// Up to our own first snapshot the chain says who voted, epoch by epoch; from there on it is who had a place.
// A validator that is back within eight epochs has not left.
const ran = new Map(), own0 = trends.epochs[0], put = (v, from, to) => { (ran.get(v) || ran.set(v, []).get(v)).push([from, to]); };
for (const [v, list] of Object.entries(pastVoted.voted)) for (const [from, to] of list) put(v, from, to);
for (const [v, list] of Object.entries(moves.stays)) for (const [from, to] of list) put(v, from, to ?? Infinity);
// on the first day only those count that voted in that very epoch, as the chain counts them
const first = new Set([...ran].filter(([, list]) => list.some(([from, to]) => from <= E0 && to >= E0)).map(([v]) => v));
for (const [v, list] of ran) ran.set(v, list.sort((a, b) => a[0] - b[0]).reduce((all, [from, to]) => { const last = all.at(-1); if (last && from - last[1] <= 9) last[1] = Math.max(last[1], to); else all.push([from, to]); return all; }, []));
const here = (e) => new Set([...ran].filter(([, list]) => list.some(([from, to]) => from <= e && to >= e)).map(([v]) => v));
const start = first, end = here(E1), ever = new Set([...ran].filter(([, list]) => list.some(([from, to]) => from <= E1 && to >= E0)).map(([v]) => v));
const months = Array.from({ length: 13 }, (_, m) => (m === 12 ? i1 : dates.findIndex(d => d >= `${YEAR}-${String(m + 1).padStart(2, '0')}-01`))).filter((i, m, all) => i >= 0 && i <= i1 && (m === 0 || i > all[m - 1]));
// some closed their vote accounts since: the chain counts them and does not name them, and all of them have left
const unnamed = (i) => (i < n ? past.lines.unnamed?.[i] || 0 : 0), at = months.map(i => (i === i0 ? start : here(epochs[i])));
const byMonth = at.slice(1).map((b, m) => { const a = at[m], less = unnamed(months[m]) - unnamed(months[m + 1]); return { month: dates[months[m]].slice(0, 7), came: [...b].filter(v => !a.has(v)).length + Math.max(0, -less), left: [...a].filter(v => !b.has(v)).length + Math.max(0, less) }; });
const changes = [];
for (const v of ever) { const way = settle(ways.get(v) || []); way.slice(1).forEach((x, i) => { if (x.from > E0 && x.from <= E1) changes.push({ vote: v, epoch: x.from, a: way[i].at, b: x.at }); }); }
// of those who ran from the first day to the last: who stands somewhere else now
const stay = [...start].filter(v => end.has(v)), where = (v, e) => ways.get(v)?.findLast(x => x.from <= e && x.to >= e - 9)?.at, nowhere = stay.filter(v => !where(v, E0) || !where(v, E1));
if (nowhere.length) throw new Error(`${nowhere.length} still run and their place on the first or the last day is not known: the page has no words for them`);
const moved = stay.filter(v => !same(where(v, E0), where(v, E1)));
// how many ran on the first and on the last day the chain says itself: the list has to agree
const began = (i0 < n ? past : trends).lines.validators[i0 < n ? i0 : i0 - n], runs = trends.lines.validators.at(-1 - (dates.length - 1 - i1));
if (start.size + unnamed(i0) !== began) throw new Error(`${start.size} on the list of the first day and ${unnamed(i0)} without a name, ${began} by the chain`);
if (end.size !== runs) console.warn(`${end.size} on the list of the last day, ${runs} by the chain`);
// and how many ran when the year before began: the page says which of the two years took more of them
const j0 = dates.filter(d => d <= `${YEAR - 1}-01-01`).length - 1, before = (j0 < n ? past : trends).lines.validators[j0 < n ? j0 : j0 - n] ?? null;
const flow = byMonth.reduce((s, m) => s + m.came - m.left, began);
if (flow !== end.size) throw new Error(`the months end with ${flow} validators and not with ${end.size}`);
const tally = (list) => Object.entries(list.reduce((o, k) => { o[k] = (o[k] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]);

// ---------- who gained and who lost ----------
const known = (k) => k && !/^(unknown|unresolved|null|OFFLINE)$/i.test(k);
const change = (dim, few) => {
  const rows = [...new Set([...Object.keys(past.by[dim]), ...Object.keys(trends.by[dim])])].filter(known).map(k => [k, round(share(dim, k, i0), 1), round(share(dim, k, i1), 1)]).filter(([, a, b]) => Math.abs(b - a) >= 0.3).sort((x, y) => (y[2] - y[1]) - (x[2] - x[1]));
  return { gained: rows.filter(r => r[2] > r[1]).slice(0, few), lost: rows.filter(r => r[2] < r[1]).reverse().slice(0, few) };
};
const clients = Object.fromEntries([...new Set([...Object.keys(past.by.client), ...Object.keys(trends.by.client)])].filter(known).map(k => [k, range.map(i => round(share('client', k, i), 1))]).filter(([, v]) => v.some(x => x >= 0.5)));
// every client counts here, the smallest too, as on the page of the clients
const code = (kind, i) => round([...new Set([...Object.keys(past.by.client), ...Object.keys(trends.by.client)])].filter(k => known(k) && codeOf(k) === kind).reduce((s, k) => s + share('client', k, i0 + i), 0), 1);

const seconds = (d) => Date.parse(`${d}T00:00:00Z`) / 1000, inYear = (t) => t >= seconds(`${YEAR}-01-01`) && t < seconds(`${YEAR + 1}-01-01`);
// until our own watch began outages are read from the votes on the chain
const events = [...pastOutages.events, ...outages.events].map(e => ({ t: typeof e.start === 'number' ? e.start : Date.parse(e.from) / 1000, minutes: Math.max(1, Math.round(e.chain?.minutes ?? e.minutes ?? e.minutes_of_votes)), provider: e.provider, validators: e.chain?.validators ?? e.validators, stake_pct: round(e.chain?.stake_pct ?? e.stake_pct, 1), city: e.cities?.length === 1 ? e.cities[0].city : null })).filter(e => inYear(e.t)).sort((a, b) => a.t - b.t);
// for a while in spring the chain did not tell Jito from JitoBAM: only the two together are known
const u = past.meta.unsure, blur = u && u.to_epoch >= E0 && u.from_epoch <= E1 ? range.map(i => (epochs[i] >= u.from_epoch && epochs[i] <= u.to_epoch ? round(u.together_pct[epochs[i] - u.from_epoch], 1) : null)) : null;
if (blur) for (const k of u.clients) if (clients[k]) clients[k] = clients[k].map((v, i) => (blur[i] == null ? v : null));
// Jito and JitoBAM together are known for every epoch; what depends on the code of Agave, wholly or by half
const jitos = range.map(i => round(epochs[i] >= u?.from_epoch && epochs[i] <= u?.to_epoch ? u.together_pct[epochs[i] - u.from_epoch] : (share('client', 'Jito', i) || 0) + (share('client', 'JitoBAM', i) || 0), 1));
const onAgave = (i) => round([...new Set([...Object.keys(past.by.client), ...Object.keys(trends.by.client)])].filter(k => known(k) && ['agave', 'both'].includes(codeOf(k))).reduce((s, k) => s + (share('client', k, i) || 0), 0), 1);
const complete = after > 0;
// ---------- who lasts a year, the rules of the year, the hours that went wrong, what comes next ----------
const lasted = lastYear(survival), each = yearsLater(survival), earlier = lasted && each.find(x => x.date.slice(0, 7) === `${lasted.from.slice(0, 4) - 1}${lasted.from.slice(4, 7)}`);
if (!lasted || !earlier) throw new Error('survival.json does not say who lasted a year');
const heads = (cc, i) => (i < n ? past.by.country[cc]?.validators[i] : trends.by.country[cc]?.validators[i - n]) || 0, lands = [...new Set([...Object.keys(past.by.country), ...Object.keys(trends.by.country)])].filter(known).map(cc => [cc, heads(cc, i0), heads(cc, i1)]).filter(([, a, b]) => b > a).sort((x, y) => (y[2] - y[1]) - (x[2] - x[1])).slice(0, 3);
const host1 = Object.keys(trends.by.provider).filter(known).sort((a, b) => share('provider', b, i1) - share('provider', a, i1))[0], harmonic = (i) => round(Object.entries(clients).reduce((s, [k, v]) => s + (/^Harmonic/.test(k) ? v[i] || 0 : 0), 0), 1);
const slots = releases.opened.map(f => [/slot time to (\d+) ?ms/i.exec(f.title || '')?.[1], f.date]).filter(([ms, d]) => ms && d?.startsWith(String(YEAR))).map(([ms, d]) => [Number(ms), d]).sort((a, b) => (a[1] < b[1] ? -1 : 1));
const left = departuresOf(departures).filter(e => inYear(e.start)).sort((a, b) => a.start - b.start).map(e => ({ provider: e.provider, t: e.start, before_pct: round(e.before.stake_pct, 1), now_pct: round(share('provider', e.provider, i1), 1), wave: e.wave && { minutes: Math.round((e.wave.to - e.wave.from) / 60), stake_pct: e.wave.stake_pct, validators: e.wave.validators } }));
const thin = (halts.skipped || []).filter(h => inYear(h.start) && h.why).sort((a, b) => b.max_pct * b.minutes - a.max_pct * a.minutes)[0];
const nextOf = (id) => calendar.events.find(e => e.cluster === 'mainnet-beta' && !e.done && id.test(e.id) && e.start > dates[i1]), next = nextOf(/^mainnet-[\d.]+(-recommended)?$/), opens = nextOf(/^mainnet-[\d.]+-activations$/);
const out = {
  year: YEAR, complete, from: { epoch: E0, date: dates[i0] }, to: { epoch: E1, date: dates[i1] }, epochs: range.map(i => epochs[i]), dates: range.map(i => dates[i]),
  validators: { line: line('validators'), before, start: began, no_place: began - [...start].filter(v => ways.get(v)?.some(x => x.from <= E0 && x.to >= E0)).length, end: end.size, still: stay.length, elsewhere: moved.length, abroad: moved.filter(v => where(v, E0).country_code !== where(v, E1).country_code).length, came: [...end].filter(v => !start.has(v)).length, both: [...ever].filter(v => !start.has(v) && !end.has(v)).length, by_month: byMonth },
  shared_risk: line('shared_fate', 3),   // one more digit than the page shows, two would round it twice
  third: { validator: line('nakamoto_validator'), provider: line('nakamoto_provider'), city: line('nakamoto_city'), country: line('nakamoto_country') }, half_km: line('half_km'),
  moves: { changes: changes.length, validators: new Set(changes.map(c => c.vote)).size, abroad: changes.filter(c => c.a.country_code !== c.b.country_code).length, to: tally(changes.filter(c => c.a.city !== c.b.city).map(c => `${c.b.city}, ${c.b.country_code}`)).slice(0, 5), from: tally(changes.filter(c => c.a.city !== c.b.city).map(c => `${c.a.city}, ${c.a.country_code}`)).slice(0, 5) },
  provider: change('provider', 6), country: change('country', 6), city: change('city', 6), top_city: null,
  clients, jito_or_jitobam: blur, jito_and_jitobam: jitos, on_agave_code: [onAgave(i0), onAgave(i1)], code: { firedancer: [code('firedancer', 0), code('firedancer', range.length - 1)], both: [code('both', 0), code('both', range.length - 1)] }, firedancer_code: range.map((_, i) => code('firedancer', i)),
  lasted: { from: lasted.from, line_sol: LINE_SOL, small_pct: lasted.small.pct, large_pct: lasted.large.pct, all_pct: lasted.all.pct, year_before_pct: earlier.pct }, more_validators: lands, top_provider: { name: host1, was: round(share('provider', host1, i0), 1), now: round(share('provider', host1, i1), 1) }, harmonic: [harmonic(0), harmonic(range.length - 1)], slots, left,
  thin: thin ? { t: thin.start, minutes: thin.minutes, max_pct: thin.max_pct, why: thin.why, url: thin.url } : null, ahead: next ? { release: /[\d.]+/.exec(next.id)[0], day: next.start.slice(0, 10), rules: opens?.start.slice(0, 10) || null } : null,
  outages: events, releases: releases.releases.filter(r => r.reached?.['95'] && r.reached['95'].startsWith(String(YEAR))).map(r => ({ release: r.release, half: r.reached['50'], most: r.reached['95'], days: r.days_to_95 })), features: releases.opened.filter(f => f.date?.startsWith(String(YEAR))).length, alpenglow: { epoch: axis.alpenglow_from_epoch, date: dates[epochs.indexOf(axis.alpenglow_from_epoch)] || null, on_agave_code: onAgave(epochs.indexOf(axis.alpenglow_from_epoch)) },
};
const big = Object.keys(trends.by.city).filter(known).sort((a, b) => share('city', b, i1) - share('city', a, i1))[0];
out.top_city = { name: big, line: range.map(i => round(share('city', big, i), 1)) };
writeFileSync(new URL(`../src/data/year-${YEAR}.json`, import.meta.url), `{\n${Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(`${YEAR}: epochs ${E0} to ${E1}, ${dates[i0]} to ${dates[i1]}${complete ? '' : ', still going on'}; ${began} validators at the start, ${end.size} at the end, ${out.validators.still} of them the same; ${changes.length} moves; ${events.length} common outages`);
