/** Words of /map. */
import { continentOf, countryName, inSentence } from '../countries.js';
import { C, cityLink, cityName, inPlaceOf, known, link, list, monthYear, num, one, PAST, speaker, two, up } from './base.js';

/** months: src/data/past-months.json; its first_week is the first one of the map (src/data/past-map.json). */
function mapPage({ trends: t, months: m }) {
  const end = t.epochs.length - 1, was = m?.to_epoch === t.epochs[0] - 1 ? m : null, z = was?.first_week, at = Date.parse(t.dates[end]), since = was ? monthYear(was.dates[0]) : null;
  const then = new Date(at - 365 * 86400000).toISOString().slice(0, 10), year = was ? was.dates.findLastIndex(d => d <= then) : -1;
  const rows = (dim) => Object.entries(t.by[dim]).filter(([k]) => known(k)).map(([k, x]) => ({ k, now: x.stake_pct[end] || 0, n: x.validators[end] || 0, year: year >= 0 ? was[dim][k]?.[year] || 0 : null, then: was ? was[dim][k]?.[0] || 0 : null })).filter(x => x.now > 0 || x.then > 0).sort((a, b) => b.now - a.now);
  const city = rows('city'), land = rows('country'), stand = city.filter(x => x.n), km = (v) => `[[${num(Math.round(v / 10) * 10)} km]]`, half = t.lines.half_km?.[end], n = num(t.lines.validators[end]), asks = [];
  const part = (key) => { const out = {}; for (const x of land) { const c = continentOf(x.k); if (c) out[c] = (out[c] || 0) + (x[key] || 0); } return out; }, now = part('now'), old = z?.continents || null;
  asks.push(['Where do Solana validators run?', ['Every circle is a city with validator nodes, and the larger it is the more stake they hold.', `Most stake is in ${cityLink(stand[0].k)}: [[${num(stand[0].n)}]] validators with [[${one(stand[0].now)}]].`, `Then come ${list(stand.slice(1, 6).map(x => `${cityLink(x.k)} with [[${one(x.now)}]]`))}.`], 'cities']);
  asks.push(['Which country has the most Solana validators?', [`${up(inSentence(land[0].k))}, with [[${num(land[0].n)}]] validators and [[${one(land[0].now)}]] of the stake.`, `Then come ${list(land.slice(1, 5).map(x => `${inPlaceOf(inSentence(x.k), x.k)} with [[${num(x.n)}]] and [[${one(x.now)}]]`))}.`]]);
  const moved = was ? [...city].filter(x => Math.abs(x.now - x.then) >= 1.5).sort((a, b) => Math.abs(b.now - b.then) - Math.abs(a.now - a.then)).slice(0, 4).sort((a, b) => b.now - b.then - (a.now - a.then)) : [];
  if (z) asks.push([`How has the map changed since ${since}?`, [...(moved.length ? [`Of the stake ${list(moved.map(x => `${cityLink(x.k)} had [[${one(x.then)}]] and has [[${one(x.now)}]]`))}.`] : [`Then [[${num(z.validators)}]] validators voted, now [[${n}]].`])]]);
  if (now.EU) asks.push(['How much of Solana is in Europe?', [`[[${one(now.EU)}]] of the stake${old ? `, in ${since} it was [[${one(old.EU || 0)}]]` : ''}.`, `North America has [[${one(now.NA || 0)}]]${old ? `, it was [[${one(old.NA || 0)}]]` : ''}; Asia has [[${one(now.AS || 0)}]]${old ? `, it was [[${one(old.AS || 0)}]]` : ''}.`, `${link('What distance costs a validator', '/moving/')} has a page of its own.`]]);
  if (was) asks.push(['How do you know where a validator was in 2024?', ['The chain keeps the address of every validator for every epoch since May 2024, in a program written by Jito.', "SONDA turned the addresses into places and corrected those that a ping or the provider's own list disproves.", 'Towns can be wrong here and there, countries and providers seldom.']]);
  asks.push(['Can I use the map?', ['Yes. The Share button makes a picture with the date on it, and ' + link('one line of HTML', '/embed/#charts') + ' puts the live map on your page.', 'Please keep the link to SONDA.']]);
  return {
    title: 'Map of Solana validators', at: t.meta?.updated || at, epoch: t.meta?.to_epoch, asks,
    lead: z?.half_km && half ? [`In ${since} Solana had [[${num(z.validators)}]] validators, and half of the stake stood within ${km(z.half_km)} of Frankfurt.`, `Today there are [[${n}]], and ${km(half)} ${half < z.half_km ? 'is enough' : 'is what it takes'}.`]
      : [`[[${n}]] validators run on Solana.`, half ? `Half of all stake stands within ${km(half)} of Frankfurt.` : `${cityName(stand[0].k)} holds [[${one(stand[0].now)}]] of the stake.`],
    table: { name: 'Cities by share of stake', columns: [['city', 'City'], ['country', 'Country'], C.validators, C.share, ...(year >= 0 ? [['stake_pct_year_ago', 'A year ago', one]] : []), ...(was ? [['stake_pct_may_2024', since, one]] : [])], rows: stand.map(x => ({ city: x.k.slice(0, x.k.lastIndexOf(', ')), country: countryName(x.k.slice(-2)), country_code: x.k.slice(-2), validators: x.n, stake_pct: two(x.now), ...(year >= 0 ? { stake_pct_year_ago: x.year } : {}), ...(was ? { stake_pct_may_2024: x.then } : {}) })) },
  };
}

export const PAGES = {
  '/map/': { file: 'map', read: { trends: `${PAST}trends` }, say: mapPage },
};
export const wordsOf = speaker(PAGES);
