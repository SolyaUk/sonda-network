/**
 * What a page says, in words: a few sentences with the answer, questions people ask, and a
 * table. Made from the same files that the pages draw their charts from, on mainnet. The page
 * shows it to everybody, and the same words go out as JSON, Markdown and CSV (words-page.js).
 *
 * A question is [question, sentences]; with a third value it has a place of its own on the page,
 * the slot of that name, and does not stand among the others.
 *
 * Only strings and numbers here, no page and no network. In a text [[30.7%]] marks a figure:
 * bold on the page, plain everywhere else. A sentence whose figure is not known is left out.
 */
import { PLACES } from '../data/places.js';
import { cardName, pctShort, readCards, shortKey, townOf } from './cards.js';
import { codeOf, CODES, codeShare, stacked } from './clients.js';
import { continentOf, countryName, inSentence, placePath } from './countries.js';
import { ecef, LEADERS, PROOFS, PROPOSAL } from './ecef.js';
import { epochAt, failureOf, halfYears, kmBetween, placeOfMiddle, STOPS } from './decentralization.js';
import { endpointName, endpointRows } from './endpoint-rows.js';
import { changeText, pct as jitoPct, verdictOf } from './jito.js';
import { sharesThen, timesOf } from './history.js';
import { JAG_GROUPS, jagFromFile, partName, proofOf, provenOf, RECORD_FROM } from './jagpool.js';
import { bestOf, entriesOf, joinFile, namedCount, picksOf, sizeText } from './join.js';
import { ENOUGH, STEADY, togetherIn, YEARS } from './place-limits.js';
import { order } from './plain.js';
import { clientLines, joinClients, joinLines, pastLines } from './past-lines.js';
import { spanText } from './status.js';
import { behind, FAMILY, findFeature, INFLATION, inflationAt, plainOf, simdText, stepsOf, storagePrice, tokenAccountText, USUAL, versionOf, yearsToFloor } from './upgrades.js';

const SITE = 'https://sonda.network';
// by hand and not by Intl: a function of Cloudflare has ten milliseconds, and Intl takes most of them the first time
const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const one = (v) => (v > 0 && v < 0.05 ? 'less than 0.1%' : `${v.toFixed(1)}%`);
const sol = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M SOL` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K SOL` : `${Math.round(v)} SOL`);
const points = (v) => (Math.abs(v) < 0.05 ? '0' : `${v > 0 ? '+' : '-'}${Math.abs(v).toFixed(1)}`);
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const up = (t) => t.replace(/^./, c => c.toUpperCase());
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const word = (n) => NUMBERS[n] ?? num(n);
const many = (n, a, b = `${a}s`) => `${num(n)} ${n === 1 ? a : b}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (t, year = true) => { const d = new Date(t); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${year ? ` ${d.getUTCFullYear()}` : ''}`; };
const monthYear = (d) => `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
const clock = (t) => `${new Date(t).toISOString().slice(11, 16)} UTC`;
const whose = (name) => (/s$/.test(name) ? `${name}'` : `${name}'s`);
const slug = (name) => String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const two = (v) => (v == null ? null : Math.round(v * 100) / 100);
const known = (k) => k && !/^(unknown|unresolved|null|undefined|\?\?)\b/i.test(k);
const median = (a) => { const v = a.filter(x => x != null).sort((x, y) => x - y), m = v.length >> 1; return !v.length ? null : v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
/** "Frankfurt am Main, DE" -> "Frankfurt"; in a sentence everybody knows which one. */
const townName = (c) => (c === 'Frankfurt am Main' ? 'Frankfurt' : c);
const cityName = (key) => { const at = key.lastIndexOf(', '); return townName(at > 0 ? key.slice(0, at) : key); };
/** [name, share] of an object of shares, the largest first. */
const shares = (o) => Object.entries(o || {}).filter(([k, v]) => v > 0 && known(k)).sort((a, b) => b[1] - a[1]);
const providerLink = (name) => `/datacenter/?provider=${slug(name)}`;
/** A word of a sentence that opens a page: words-html.js makes a link of it, in plain text the word alone stays. */
const link = (text, href) => (href ? `\u0001${text}\u0002${href}\u0003` : text);
/** An option of a program or a key: in letters of equal width. */
const code = (text) => `\u0004${text}\u0005`;
const hostName = (name) => link(name, known(name) && slug(name) ? providerLink(name) : null);
/** A country, or a city of it, opens the page of the country. */
const inPlaceOf = (text, cc) => link(text, placePath(cc));
const cityLink = (key) => inPlaceOf(cityName(key), key.slice(-2));

const stakeOf = (s) => { const v = s.metrics.cluster_health?.total_active_stake; return v ? Number(v) / 1e9 : null; };
const coefficient = (s, what) => s.metrics.validators.decentralization?.current?.[`nakamoto_${what}`]?.value ?? null;

// Columns of tables: [key, heading, how a value reads]; a value without a reader is a word
const C = {
  provider: ['provider', 'Provider'], city: ['city', 'City'], country: ['country', 'Country'], name: ['name', 'Validator'],
  share: ['stake_pct', 'Share of stake', one], stake: ['stake_sol', 'Stake', sol], validators: ['validators', 'Validators', num], cities: ['cities', 'Cities', num],
  change: ['change_30d_points', 'Change in 30 days, points', points],
};

// ---------- overview ----------
function overview({ summary: s, past }) {
  const v = s.metrics.validators, countries = shares(v.stake_by_country), city = shares(v.stake_by_city)[0], provider = shares(v.stake_by_provider)[0], stake = stakeOf(s);
  const where = Object.keys(v.country_distribution || {}).filter(known).length;
  if (countries.length < 4 || !city || !provider || !stake) return null;
  const lead = [`On ${day(s.timestamp)}, [[${num(v.total)}]] validators in [[${where}]] countries keep Solana running with [[${sol(stake)}]] of stake.`,
    `${inPlaceOf(up(inSentence(countries[0][0])), countries[0][0])} holds [[${one(countries[0][1])}]] of it, ${list(countries.slice(1, 4).map(([c, p]) => `${inPlaceOf(inSentence(c), c)} [[${one(p)}]]`))}.`,
    `One city, ${cityLink(city[0])}, has [[${one(city[1])}]], and one hosting provider, ${hostName(provider[0])}, has [[${one(provider[1])}]].`];
  // what people ask most, each with its figure and the page that says more
  const n = coefficient(s, 'validator'), p = coefficient(s, 'provider'), c = coefficient(s, 'city'), then = past?.validators?.[0], w = s.metrics.rewards, u = s.metrics.upgrades, cut = findFeature(u, INFLATION.simd), tx = s.metrics.post_quantum?.features?.tx_v2, asks = [];
  asks.push(['How many validators does Solana have?', [`[[${num(v.total)}]] on ${day(s.timestamp)}.`, then ? `In ${monthYear(past.dates[0])} there were [[${num(then)}]].` : null, `The ${link('list of validators', '/validators/')} has all of them, with their place, fees and results.`]]);
  if (n && p && c) asks.push(['How decentralized is Solana?', [`[[${num(n)}]] validators together hold a third of the stake.`, `So ${p === 1 ? `does one hosting provider, ${provider[0]}` : `do [[${word(p)}]] hosting providers`}, and so ${c === 1 ? `does [[one]] city, ${cityName(city[0])}` : `do [[${word(c)}]] cities`}.`, `SONDA shows ${link('how it has changed since May 2024', '/decentralization/')}.`]]);
  if (w?.median_apy_pct != null) asks.push(['What do Solana stakers really get?', [`Of every 100 SOL its stake could earn, the validator in the middle passes on [[${w.median_kept_pct.toFixed(1)}]]: that makes [[${w.median_apy_pct.toFixed(2)}%]] a year.`, `There is ${link('a calculator with the result of every validator', '/staking-rewards/')}.`]]);
  if (u?.queue?.length) asks.push(['What changes next on Solana?', [`${up(word(u.queue.length))} feature${u.queue.length === 1 ? ' is' : 's are'} in line for mainnet.`, cut?.state === 'queue' ? `[[${one(cut.feature.ready_stake_pct)}]] of the stake is ready for ${link('the faster inflation cut', '/inflation-cut/')}, and features usually go live from ${USUAL}%.` : null, `SONDA shows ${link('who is ready for each', '/upgrades/')}.`]]);
  if (tx) asks.push(['Is Solana quantum resistant?', [tx.active ? 'For wallets, yes: mainnet takes transactions with post-quantum signatures.' : `Not yet: [[${tx.ready_stake_pct ? one(tx.ready_stake_pct) : '0%'}]] of the stake runs software that knows post-quantum signatures.`, !tx.active && Date.parse(s.timestamp) < PQ_PLAN.over ? `The Solana Foundation plans them for ${PQ_PLAN.month}.` : null, `SONDA follows ${link('the plan and who is ready', '/post-quantum/')}.`]]);
  asks.push(['Where should a new validator run?', [`Where little stake is: in ${inSentence(countries[0][0])} it would share the country with [[${one(countries[0][1])}]] of all stake.`, `SONDA ${link('compares the places', '/where/')} and tells ${link('what a new node needs to join', '/join/')}.`]]);
  return {
    title: 'Solana validators by country', lead,
    asks: asks.map(([q, a]) => [q, a.filter(Boolean)]),
    table: { name: 'Validators and stake by country', columns: [C.country, C.share, C.stake, C.validators], rows: countries.filter(([cc]) => v.country_distribution?.[cc]).map(([cc, pct]) => ({ country: countryName(cc), country_code: cc, stake_pct: two(pct), stake_sol: Math.round((stake * pct) / 100), validators: v.country_distribution[cc], href: placePath(cc) || `/validators/?country=${cc}` })) },
  };
}

// ---------- datacenters ----------
function datacenters({ summary: s, trends, cards }) {
  const v = s.metrics.validators, all = shares(v.stake_by_provider), stake = stakeOf(s), then = sharesThen(trends, 'provider');
  if (all.length < 6 || !stake) return null;
  const five = all.slice(0, 5), hosts = Object.keys(v.provider_distribution || {}).filter(known).length, rows = readCards(cards);
  const lead = [`On ${day(s.timestamp)}, Solana validators run at [[${num(hosts)}]] hosting providers.`,
    `Five of them hold [[${one(five.reduce((a, [, p]) => a + p, 0))}]] of the stake: ${list(five.map(([n, p]) => `${hostName(n)} [[${one(p)}]]`))}.`];
  // a change is told with the shares as they are shown, one digit after the point
  const moved = then ? [...new Set([...all.map(([n]) => n), ...Object.keys(trends.by.provider).filter(known)])].map(n => [n, (v.stake_by_provider[n] || 0) - then.of(n)]).sort((a, b) => b[1] - a[1]) : [];
  if (moved.length && moved[0][1] >= 0.05 && moved[moved.length - 1][1] <= -0.05) lead.push(`In the last 30 days ${hostName(moved[0][0])} gained the most ([[${points(moved[0][1])}]] points) and ${hostName(moved[moved.length - 1][0])} lost the most ([[${points(moved[moved.length - 1][1])}]]).`);
  const [name, top] = all[0], cities = rows.some(r => r.metro);
  const without = top >= 40 ? 'Without it finality would stop: more than 40% of the stake would be offline.'
    : top >= 20 ? 'Without it blocks still become final, but in two rounds of votes instead of one: one round needs 80% of the stake, two rounds need 60%. If more than 40% went offline at once, finality would stop.'
      : 'Without it blocks still become final in one round of votes: that takes 80% of the stake. If more than 40% went offline at once, finality would stop.';
  return {
    title: 'Solana validators by hosting provider', lead,
    asks: [['What if the largest provider goes down?', [`${name} hosts [[${one(top)}]] of the stake.`, without]]],
    table: {
      name: `The ${Math.min(30, all.length)} largest hosting providers`, columns: [C.provider, C.share, C.stake, C.validators, ...(cities ? [C.cities] : []), ...(then ? [C.change] : [])],
      rows: all.slice(0, 30).map(([n, pct]) => ({ provider: n, stake_pct: two(pct), stake_sol: Math.round((stake * pct) / 100), validators: v.provider_distribution?.[n] ?? null, ...(cities ? { cities: new Set(rows.filter(r => r.provider === n && r.metro).map(r => `${r.metro}, ${r.country_code}`)).size } : {}), ...(then ? { change_30d_points: two(pct - then.of(n)) } : {}), href: providerLink(n) })),
    },
  };
}

// ---------- validators ----------
const validatorRow = (r) => ({ name: cardName(r), vote_account: r.vote, city: townOf(r) || null, country_code: r.country_code, provider: r.provider, stake_sol: Math.round(r.stake_sol), commission_pct: r.commission_pct, mev_commission_pct: r.mev_commission_pct, online_90d_pct: r.online_90d_pct, missed_votes_pct: r.missed_votes_pct, href: `/validator/?id=${r.vote}` });
const VALIDATOR_COLUMNS = [C.name, C.city, C.provider, C.stake, ['commission_pct', 'Commission', pctShort], ['mev_commission_pct', 'Commission on MEV', pctShort], ['online_90d_pct', 'Online in 90 days', pctShort], ['missed_votes_pct', 'Missed votes', (v) => pctShort(v, v < 0.1 ? 3 : 2)]];

function validators({ summary: s, cards }) {
  const v = s.metrics.validators, rows = readCards(cards), voting = rows.filter(r => !r.delinquent), off = v.total_all - v.total, silent = v.total - voting.length;
  if (rows.length < 10) return null;
  const middle = median(voting.map(r => r.commission_pct)), free = voting.filter(r => r.commission_pct === 0).length, k = v.checks;
  const rest = [silent > 0 && `[[${num(silent)}]] ${silent === 1 ? 'is on but does not' : 'are on but do not'} vote`, off > 0 && `[[${num(off)}]] ${off === 1 ? 'is' : 'are'} offline`].filter(Boolean);
  const lead = [`On ${day(s.timestamp)}, [[${num(voting.length)}]] validators vote on Solana${rest.length === 2 ? `, ${rest[0]}, and ${rest[1]}` : rest.length ? ` and ${rest[0]}` : ''}.`,
    `The largest holds [[${one(rows[0].stake_pct)}]] of the stake.`,
    ...(middle == null ? [] : [`The median commission of those that vote is [[${pctShort(middle)}]] of rewards, and [[${num(free)}]] of them take none.`])];
  const asks = [];
  if (k?.limits && k.all) {
    asks.push(['How do I choose a validator to stake with?', [
      `SONDA checks five things: it misses less than ${pctShort(k.limits.votes_missed_pct)} of its votes, it was online ${pctShort(k.limits.online_90d_pct)} of the last 90 days, it passes its leader slots on in time, it takes ${pctShort(k.limits.commission_pct)} or less, and it has a public name.`,
      `[[${num(k.all)}]] of ${num(k.validators)} validators pass all five today.`, 'To help the network, pick one whose provider, city and country hold little stake.']]);
  }
  return { title: 'Solana validators', lead, asks, table: { name: 'The 100 validators with the most stake', columns: VALIDATOR_COLUMNS, rows: rows.slice(0, 100).map(validatorRow), all: rows.map(validatorRow) } };
}

// ---------- one validator, one provider ----------
const KIND = { testnet: 'on Solana testnet', devnet: 'on Solana devnet', 'alpenglow-community': 'on the community cluster of Solana' };
/** r: its row of cards.json, rows: all of them, meta: of the file. */
export function validatorWords(r, rows, meta, cluster) {
  const name = cardName(r), city = townName(townOf(r)), main = cluster === 'mainnet-beta', takes = main && r.commission_pct != null, on = r.online_90d_pct != null;
  const lead = [`${name} is a ${main ? 'Solana validator' : `validator ${KIND[cluster]}`}${city ? ` in ${main ? inPlaceOf(city, r.country_code) : city}` : ''}${r.provider ? `, hosted by ${link(r.provider, `${providerLink(r.provider)}${main ? '' : `&cluster=${cluster}`}`)}` : ''}.`];
  const does = [`holds [[${sol(r.stake_sol)}]], number ${num(r.stake_rank)} of ${num(rows.length)} by stake`, ...(takes ? [`takes [[${pctShort(r.commission_pct)}]] of rewards${r.mev_commission_pct != null ? ` and [[${pctShort(r.mev_commission_pct)}]] of MEV` : ''}`] : []), ...(on ? [`was online [[${pctShort(r.online_90d_pct)}]] of the last 90 days`] : [])];
  lead.push(`It ${does.length > 1 ? `${does.slice(0, -1).join(', ')}, and ${does[does.length - 1]}` : does[0]}.`);
  if (r.delinquent) lead.push('It does not vote now.');
  else if (r.missed_votes_pct != null && meta.epoch) lead.push(`In epoch ${meta.epoch - 1} it missed [[${pctShort(r.missed_votes_pct, r.missed_votes_pct < 0.1 ? 3 : 2)}]] of its votes.`);
  // people look a validator up by its keys too
  lead.push(`Its vote account is ${r.vote}${r.identity ? `, its identity is ${r.identity}` : ''}.`);
  return { title: name, lead, asks: [], table: null, page: `${SITE}/validator/?id=${r.vote}${main ? '' : `&cluster=${cluster}`}`, at: meta.timestamp };
}
/** mine: rows of the validators of one provider; outages: outages.json, mainnet only. */
export function providerWords(mine, rows, meta, cluster, outages) {
  const name = mine[0].provider, main = cluster === 'mainnet-beta', pct = mine.reduce((a, r) => a + (r.stake_pct || 0), 0), stake = mine.reduce((a, r) => a + (r.stake_sol || 0), 0), by = new Map();
  const land = new Map();   // the country of every city
  for (const r of mine) { const c = townName(townOf(r)); if (c) { by.set(c, (by.get(c) || 0) + (r.stake_sol || 0)); land.set(c, main ? r.country_code : null); } }
  const cities = [...by].sort((a, b) => b[1] - a[1]), part = (v) => one((100 * v) / (stake || 1));
  const lead = [`${name} hosts [[${num(mine.length)}]] ${main ? 'Solana ' : ''}validator${mine.length === 1 ? '' : 's'}${main ? '' : ` ${KIND[cluster]}`} with [[${sol(stake)}]], [[${one(pct)}]] of all stake${cities.length > 1 ? `, in ${num(cities.length)} cities` : cities.length ? `, in ${inPlaceOf(cities[0][0], land.get(cities[0][0]))}` : ''}.`];
  if (cities.length > 1 && stake) lead.push(`Most of it is in ${list(cities.slice(0, 3).map(([c, v]) => `${inPlaceOf(c, land.get(c))} (${part(v)})`))}.`);
  const seen = outages?.events?.filter(e => e.provider === name || e.chain?.networks?.some(n => n.provider === name)), since = outages?.since ? day(Date.parse(outages.since)) : '';
  if (seen && since) {
    if (seen.length) lead.push(`Since ${since} several of its validators went offline together ${seen.length === 1 ? 'once' : seen.length === 2 ? 'twice' : many(seen.length, 'time')}, for ${seen.length === 1 ? '' : 'up to '}${many(Math.max(...seen.map(e => e.chain?.minutes ?? e.minutes)), 'minute')}.`);
    else if (mine.length > 2) lead.push(`Since ${since} SONDA has not seen several of its validators go offline together.`);
  }
  const tail = main ? '' : `&cluster=${cluster}`;
  return { title: `Validators at ${name}`, lead, asks: [], page: `${SITE}/datacenter/?provider=${slug(name)}${tail}`, at: meta.timestamp, table: { name: `Validators at ${name}`, columns: VALIDATOR_COLUMNS.filter(c => c[0] !== 'provider' && (main || !/commission/.test(c[0]))), rows: mine.map(r => { const x = validatorRow(r); return { ...x, href: `${x.href}${tail}` }; }) } };
}

// ---------- one country ----------
const inPlace = (cc) => ({ summary: s, cards, months: m }) => {
  const v = s.metrics.validators, rows = readCards(cards), mine = rows.filter(r => r.country_code === cc), here = inSentence(cc), n = v.country_distribution?.[cc] || 0, pct = v.stake_by_country?.[cc], all = shares(v.stake_by_country), was = m?.country?.[cc]?.[0];
  if (!mine.length || !n || pct == null || !stakeOf(s)) return null;
  const sum = (key) => { const by = new Map(); for (const r of mine) { const k = key(r); if (k) by.set(k, (by.get(k) || 0) + (r.stake_sol || 0)); } return [...by].sort((a, b) => b[1] - a[1]); };
  const total = mine.reduce((a, r) => a + (r.stake_sol || 0), 0) || 1, part = (x) => one((100 * x) / total), towns = sum(townOf), hosts = sum(r => r.provider), then = m?.dates?.[0] ? monthYear(m.dates[0]) : '';
  const lead = [`On ${day(s.timestamp)}, [[${num(n)}]] Solana validator${n === 1 ? ' runs' : 's run'} in ${here} with [[${sol((stakeOf(s) * pct) / 100)}]].`,
    `That is [[${one(pct)}]] of all stake${all[0]?.[0] === cc ? ', more than anywhere else' : ''}${was > 0 && then ? `; in ${then} it was [[${one(was)}]]` : ''}.`];
  const at = hosts.length === 1 ? `at ${hostName(hosts[0][0])}` : '', town = towns.length === 1 && townName(towns[0][0]) !== countryName(cc) ? `in ${townName(towns[0][0])}` : '';
  if (towns.length === 1) { if (at || town) lead.push(`${n === 1 ? 'It is' : 'All of them are'} ${[town, at].filter(Boolean).join(', ')}.`); }
  else if ((100 * towns[0][1]) / total > 95) lead.push(`Almost all of the stake, [[${part(towns[0][1])}]], is in ${townName(towns[0][0])}.`);
  else lead.push(`${towns.slice(0, 3).reduce((a, [, x]) => a + x, 0) > total / 2 ? 'Most of the stake is in' : 'The cities with the most stake are'} ${list(towns.slice(0, 3).map(([t, x]) => `${townName(t)} ([[${part(x)}]])`))}.`);
  if (hosts.length === 2) lead.push(`They stand at ${list(hosts.map(([h, x]) => `${hostName(h)} ([[${part(x)}]] of the stake here)`))}.`);
  if (hosts.length > 2) lead.push(`The largest hosts are ${list(hosts.slice(0, 3).map(([h, x], i) => `${hostName(h)} ([[${part(x)}]]${i ? '' : ` of the stake in ${here}`})`))}.`);
  // a validator shares its provider or its country: the same for everybody at one provider here
  const risk = [...new Map(mine.filter(r => r.shared_fate_pct != null && r.provider).map(r => [r.provider, r.shared_fate_pct]))].sort((a, b) => a[1] - b[1]), low = risk[0], high = risk[risk.length - 1], usual = v.decentralization?.shared_fate?.pct, land = ['HK', 'MO', 'TW'].includes(cc) ? 'place' : 'country', asks = [];
  if (low) asks.push([`How much does a validator in ${here} share with others?`, [high[1] - low[1] >= 0.2
    ? `At ${hostName(low[0])} it shares its provider or its ${land} with [[${one(low[1])}]] of all Solana stake, the least in ${here}. At ${hostName(high[0])} it is [[${one(high[1])}]], the most.`
    : `It shares its provider or its ${land} with [[${one(high[1])}]] of all Solana stake.`, ...(usual ? [`For the average staked SOL it is ${one(usual)}. The less is shared, the less one failure takes down.`] : [])]]);
  return {
    title: `Solana validators in ${here}`, lead, asks,
    table: { name: `Validators in ${here} by stake`, columns: VALIDATOR_COLUMNS.filter(c => c[0] !== 'city' || towns.length > 1), rows: mine.slice(0, 100).map(validatorRow), ...(mine.length > 100 ? { all: mine.map(validatorRow) } : {}) },
  };
};

// ---------- where to run ----------
/** The first lines of /where/: how different places are, how many there are and how many are good at everything. average: shared risk of the network. */
export function placesLead(places, average) {
  const enough = places.filter(p => p.watched >= ENOUGH), told = enough.filter(p => p.shared_fate_pct != null && p.validators >= ENOUGH && known(p.provider) && p.city).sort((a, b) => a.shared_fate_pct - b.shared_fate_pct);
  const best = enough.filter(p => p.shared_fate_pct != null && average != null && p.shared_fate_pct < average && p.offline_90d_min != null && p.offline_90d_min <= STEADY && togetherIn(p)?.events === 0), out = [];
  const at = (p) => `${hostName(p.provider)} in ${inPlaceOf(cityName(p.city), p.country_code)}`, few = [];
  for (const p of told) if (few.length < 2 && !few.some(q => q.city === p.city)) few.push(p);
  if (told.length > 5) {
    const most = told[told.length - 1];
    out.push(`A validator at ${at(most)} shares its provider or its country with [[${one(most.shared_fate_pct)}]] of all Solana stake.`, `At ${list(few.map((p, i) => `${i ? 'at ' : ''}${at(p)}${i ? '' : ' it is'} [[${one(p.shared_fate_pct)}]]`))}.`);
  }
  out.push(`Of [[${num(enough.length)}]] places with enough validators to compare, [[${num(best.length)}]] pass every check: the shared risk is below the average, nodes are rarely offline and never went down together.`);
  return out;
}
/** Places that nobody saw down for two years: how many there are and the larger ones, provider by provider. */
function steadyFor(places) {
  const calm = places.filter(p => p.since_2024?.events === 0 && p.since_2024.days >= YEARS && p.validators >= ENOUGH && known(p.provider) && p.city).sort((a, b) => b.validators - a.validators), by = new Map();
  if (calm.length < 3) return null;
  for (const p of calm.slice(0, 7)) by.set(p.provider, [...(by.get(p.provider) || []), inPlaceOf(cityName(p.city), p.country_code)]);
  return [`[[${up(word(calm.length))}]] places have gone two years without a single outage that hit several validators at once.`, `Among them are ${list([...by].map(([provider, cities]) => `${hostName(provider)} in ${list(cities)}`))}.`, 'The past of a place promises nothing for a new server.'];
}
function where({ outages, summary }) {
  const all = outages?.places || [], enough = all.filter(p => p.shared_fate_pct != null && p.validators >= ENOUGH && known(p.provider) && p.city).sort((a, b) => a.shared_fate_pct - b.shared_fate_pct);
  if (enough.length < 8) return null;
  const calm = steadyFor(all);
  return {
    title: 'Places for a Solana node compared', at: outages.meta?.updated, epoch: outages.meta?.to_epoch,
    lead: placesLead(all, summary?.metrics?.validators?.decentralization?.shared_fate?.pct ?? null),
    asks: [['What is shared risk?', ['It is the part of all stake that stands at the same provider or in the same country. If that provider fails or that country cuts the network off, all of it goes offline together. The smaller it is, the more a new node adds to the network.']], ...(calm ? [['Which places have been steady for years?', calm]] : [])],
    table: {
      name: 'Places with three validators or more, the lowest shared risk first',
      columns: [C.provider, C.city, C.country, ['shared_risk_pct', 'Shared risk', one], ['offline_90d_min', 'Offline in 90 days, median node', (v) => spanText(v)], ['outages_since_2024', 'Outages of several nodes since December 2024', (v) => (v == null ? 'not enough nodes to tell' : num(v))], ['outages_together', 'Since May 2026', num], C.validators],
      rows: enough.map(p => ({ provider: p.provider, city: p.city, country: countryName(p.country_code), country_code: p.country_code, shared_risk_pct: p.shared_fate_pct, offline_90d_min: p.offline_90d_min, outages_since_2024: p.since_2024?.events ?? null, outages_together: p.events, validators: p.validators, href: `${providerLink(p.provider)}&city=${encodeURIComponent(p.city)}` })),
    },
  };
}

// ---------- history ----------
/** months: src/data/past-months.json, one epoch of every month before our own snapshots. */
function history({ trends: t, moves, months: m }) {
  const own = timesOf(t?.dates || []);
  if (own.length < 3) return null;
  const old = m && m.to_epoch === t.epochs[0] - 1 ? m : null, before = old ? old.dates.length : 0, dates = [...(old?.dates || []), ...t.dates], times = [...timesOf(old?.dates || []), ...own], n = times.length - 1, none = (k) => new Array(k).fill(0);
  const a = times[0], b = times[n], sameYear = new Date(a).getUTCFullYear() === new Date(b).getUTCFullYear();
  const change = (dim) => [...new Set([...Object.keys(t.by[dim] || {}), ...Object.keys(old?.[dim] || {})])].filter(known).map(k => ({ k, all: [...(old?.[dim][k] || none(before)), ...(t.by[dim][k]?.stake_pct || none(own.length))] }))
    .map(x => ({ ...x, was: x.all[0] || 0, now: x.all[n] || 0 })).map(x => ({ ...x, d: x.now - x.was })).sort((x, y) => y.d - x.d);
  const country = change('country'), provider = change('provider'), city = change('city'), up1 = country[0], down1 = country[country.length - 1], up2 = provider[0], down2 = provider[provider.length - 1];
  const went = (x) => (x.d >= 0 ? 'grew' : 'fell'), lead = [];
  lead.push(`Between ${day(a, !sameYear)} and ${day(b)} ${inPlaceOf(whose(inSentence(up1.k)), up1.k)} share of Solana stake ${went(up1)} from [[${one(up1.was)}]] to [[${one(up1.now)}]], and ${inPlaceOf(whose(inSentence(down1.k)), down1.k)} ${went(down1)} from [[${one(down1.was)}]] to [[${one(down1.now)}]].`);
  lead.push(`Among hosting providers ${hostName(up2.k)} gained the most ([[${points(up2.d)}]] points) and ${hostName(down2.k)} lost the most ([[${points(down2.d)}]]).`);
  const fresh = (moves?.moves || []).filter(x => !x.returns), movers = new Set(fresh.map(x => x.vote)).size;
  if (fresh.length) lead.push(`[[${num(movers)}]] validators have moved to a new place since ${day(own[0], new Date(own[0]).getUTCFullYear() !== new Date(b).getUTCFullYear() || !sameYear)}, ${num(fresh.length)} moves in all.`);
  const big = (x) => [...x].sort((p, q) => q.now - p.now), place = big(city)[0], host = big(provider)[0], count = [...(old?.validators || []), ...(t.lines?.validators || [])], since = `${MONTHS[new Date(a).getUTCMonth()]}${sameYear ? '' : ` ${new Date(a).getUTCFullYear()}`}`;
  const says = [`By place ${place.d > 1 ? 'it is getting more crowded' : place.d < -1 ? 'it is getting less crowded' : 'little has changed'}: ${cityName(place.k)} had [[${one(place.was)}]] of the stake in ${since} and has [[${one(place.now)}]] now.`,
    `The largest hosting provider, ${host.k}, went from [[${one(host.was)}]] to [[${one(host.now)}]].`];
  // the two largest hosts of every epoch together: where they are now and when they had the most
  const two = times.map((_, i) => { let a1 = 0, a2 = 0; for (const x of provider) { const v = x.all[i] || 0; if (v > a1) { a2 = a1; a1 = v; } else if (v > a2) a2 = v; } return a1 + a2; }), top = Math.max(...two), past = old?.two_most, most = Math.max(top, past?.pct || 0), when = new Date(past?.pct === most ? past.date : times[two.indexOf(top)]);
  if (old && most - two[n] >= 2) says.push(`The two largest together held [[${one(most)}]] at most, in ${MONTHS[when.getUTCMonth()]} ${when.getUTCFullYear()}, and have [[${one(two[n])}]] now.`);
  if (count[0] && count[n] && count[0] !== count[n]) says.push(`The number of validators ${count[n] < count[0] ? 'fell' : 'grew'} from [[${num(count[0])}]] to [[${num(count[n])}]].`);
  // one row per month: the first epoch of it, and the newest one at the end
  const rows = [], ps = big(provider).slice(0, 6), cs = big(country).slice(0, 6);
  dates.forEach((d, i) => { if (!rows.some(q => q.m === d.slice(0, 7))) rows.push({ m: d.slice(0, 7), i }); });
  if (rows[rows.length - 1].i !== n) rows.push({ m: 'now', i: n });
  return {
    title: 'How Solana stake has moved', at: t.meta?.updated || b, epoch: t.meta?.to_epoch, lead, asks: [['Is Solana getting more or less decentralized?', says]],
    table: {
      name: 'Share of stake month by month, the six largest providers and countries', columns: [['date', 'Date', (v) => day(v)], ...ps.map((x, i) => [`p${i}`, x.k, one]), ...cs.map((x, i) => [`c${i}`, countryName(x.k), one])],
      rows: rows.map(({ i }) => ({ date: dates[i], ...Object.fromEntries(ps.map((x, k) => [`p${k}`, x.all[i]])), ...Object.fromEntries(cs.map((x, k) => [`c${k}`, x.all[i]])) })), named: Object.fromEntries([...ps.map((x, i) => [`p${i}`, x.k]), ...cs.map((x, i) => [`c${i}`, countryName(x.k)])]),
    },
  };
}

// ---------- endpoints ----------
const PLURAL = { 'jito/block-engine': ['Jito block engine', 'Jito block engines'], 'jito/bam': ['BAM node', 'BAM nodes'], harmonic: ['Harmonic endpoint', 'Harmonic endpoints'], 'solana/entrypoint': ['mainnet entrypoint', 'mainnet entrypoints'] };
export function endpoints({ infra, endpoints: past, summary: s }) {
  const groups = { 'jito/block-engine': [0, 0], 'jito/bam': [0, 0], harmonic: [0, 0], 'solana/entrypoint': [0, 0], 'solana/rpc-official': [0, 0] };
  for (const r of infra?.records || []) {
    const e = r.endpoint, g = e && !e.shared && e.reachable != null && (e.provider === 'harmonic' ? 'harmonic' : `${e.provider}/${e.service}`);
    if (g && groups[g]) { groups[g][1]++; if (e.reachable) groups[g][0]++; }
  }
  if (!groups['jito/block-engine'][1]) return null;
  const at = s?.timestamp || infra?.meta?.timestamp, rows = endpointRows(infra, past), down = rows.filter(r => r.up === false), spot = (r) => (r.city ? `in ${cityName(r.city)}` : r.label);
  const say = (g) => { const [ok, all] = groups[g], [a, b] = PLURAL[g]; return ok === all ? `${all === 1 ? `the ${a}` : `all [[${all}]] ${b}`}` : `[[${ok} of ${all}]] ${b}`; };
  const main = ['jito/block-engine', 'jito/bam', 'harmonic'].filter(g => groups[g][1]), entry = groups['solana/entrypoint'], rpc = groups['solana/rpc-official'], lead = [];
  if (down.length) lead.push(`${up(list(down.slice(0, 3).map(r => `the ${endpointName(r)} ${spot(r)}`.trim())))}${down.length > 3 ? ` and ${num(down.length - 3)} more` : ''} ${down.length === 1 ? 'does' : 'do'} not answer now.`);
  const fine = entry[1] && entry[0] === entry[1] && rpc[0] === rpc[1] && rpc[1];
  lead.push(`At ${clock(at)} on ${day(at)} ${list(main.map(say))} we can check answered${fine ? `, and so did the ${entry[1]} mainnet entrypoints and the public RPC` : ''}.`);
  if (!fine && entry[1]) lead.push(`Of the mainnet entrypoints ${entry[0]} of ${entry[1]} answered, and the public RPC ${rpc[0] ? 'did too' : 'did not'}.`);
  const engines = rows.filter(r => r.group === 'jito/block-engine' && r.past?.up_90d_pct != null), worst = engines.length ? Math.min(...engines.map(r => r.past.up_90d_pct)) : null;
  if (worst != null) lead.push(`Over 90 days every Jito block engine was up at least [[${worst >= 100 ? '100' : (Math.floor(worst * 100) / 100).toFixed(2)}%]] of the time.`);
  const part = (v) => (v >= 100 ? '100%' : `${Math.min(99.99, v).toFixed(2)}%`);
  return {
    title: 'Jito, BAM and Solana RPC endpoints', at, epoch: s?.epoch, lead, asks: [],
    table: {
      name: 'Every endpoint by service and region', columns: [['service', 'Service'], ['region', 'Region'], ['provider', 'Host'], ['state', 'Now'], ['up_30d_pct', 'Up in 30 days', part], ['up_90d_pct', 'Up in 90 days', part], ['down_90d_min', 'No answer in 90 days', (v) => (v ? spanText(v) : 'never'), 'minutes']],
      rows: rows.sort((x, y) => order(x.group, y.group) || order(x.region, y.region)).map(r => ({ service: endpointName(r), region: r.city || r.label || r.region, country_code: r.cc || null, provider: r.host || null, state: r.up == null ? 'not checked' : r.up ? 'answers' : 'does not answer', up_30d_pct: r.past?.up_30d_pct ?? null, up_90d_pct: r.past?.up_90d_pct ?? null, down_90d_min: r.past?.down_90d_min ?? null })),
    },
  };
}

// ---------- the Jito pool ----------
/** The texts of /jito-stake-pool/: what happens at the next scoring, how the pool chooses, what can be changed, what the last place costs. d: jito.json with rows as objects. */
export function jitoTexts(d) {
  const f = d.forecast, k = d.rules, at = d.scoring_at * 1000, past = d.history || [], first = past[0], later = f.later || [], free = later.find(x => x.last_place?.mev_commission_avg === 0);
  // about the half hour that the estimate falls into
  const about = clock(Math.round(at / 1800000) * 1800000), when = `epoch [[${d.scoring_epoch}]], about ${about} on [[${day(Math.round(at / 1800000) * 1800000)}]]`;
  const over = at < Date.now(), p = d.proof, t = d.tried, epochAt = (e) => at + (e - d.scoring_epoch) * 86400000;
  const lead = [`The Jito stake pool ${over ? 'was to score' : 'scores'} Solana validators again in ${when}, and ${over ? 'to keep' : 'keeps'} [[${num(d.places)}]] of them.`,
    `[[${num(d.shares_now)}]] have a place now: [[${num(f.keep)}]] keep it and [[${num(f.lose)}]] lose it if nobody changes anything before then${f.come ? `, and ${word(f.come)} ${f.come === 1 ? 'comes' : 'come'} in` : ''}.`];
  if (p?.compared) lead.push(`SONDA repeats the rules of the pool's own program on live data: on the last scoring ${p.match_pct >= 100 ? `all ${num(p.compared)}` : `${p.match_pct}% of ${num(p.compared)}`} scores came out the same.`);
  const half = k.votes_ratio_min_pct === 50 ? 'less than half' : `less than ${jitoPct(k.votes_ratio_min_pct)}`;
  const choose = ['Once in ten epochs a program on the chain, the steward, scores every validator in the pool.',
    `It drops those that in the last ${k.window_epochs} epochs took more than ${jitoPct(k.commission_max)} commission or more than ${jitoPct(k.mev_commission_max)} of MEV, or earned ${half} of the possible vote rewards in some epoch, and those that ran BAM in fewer than ${k.bam_epochs_min} of the last ${k.bam_window} epochs.`,
    `The rest are put in order: lower commission first, then lower average commission on MEV, then the older validator. The first ${num(d.places)} get an equal share.`];
  const change = [`The pool looks at the highest commission of the last ${k.window_epochs} epochs, so a cut helps only a month later. For MEV it takes the average of ${k.window_epochs} epochs, so a cut helps from the next epoch.`,
    'Find your validator above: if it has no place, SONDA shows the smallest change that gets one and the scoring at which it works.'];
  const mev = (x) => x?.last_place?.mev_commission_avg, cost = [], place = d.place_sol;
  if (first && mev(first) != null) cost.push(`At a ${jitoPct(f.last_place.commission_max)} commission the last place went to an average commission on MEV of [[${jitoPct(mev(first))}]] on ${day(epochAt(first.epoch), false)}.`);
  cost.push(`At the next scoring, on ${day(at, false)}, it will be about [[${jitoPct(mev(f))}]]${free && mev(f) > 0 ? `, and by ${day(epochAt(free.epoch), false)} about [[0%]]` : ''} if everybody stays as they are.`);
  const cuts = past.reduce((a, x) => a + (x.mev_cuts || 0), 0);
  if (cuts) cost.push(`In the last ${many(past.length, 'epoch')} validators of the pool lowered theirs [[${many(cuts, 'time')}]].`);
  const worth = place?.now && place?.next ? [`One place brings about [[${num(Math.round(place.now / 100) * 100)} SOL]] of stake now and about [[${num(Math.round(place.next / 100) * 100)} SOL]] when there are ${num(d.places)} of them.`] : [];
  const sure = t?.of ? [`The same forecast, made ${many(t.epochs_ahead, 'epoch')} before the last scoring, had [[${num(t.right)} of ${num(t.of)}]] places right.`] : [];
  return { lead, choose, change, cost, worth, sure };
}
const VERDICT = { keeps: 'keeps its place', loses: 'loses its place', comes: 'gets a place', out: 'has no place' };
/** "keeps its place in the Jito stake pool: number 44 of 250" */
export function jitoVerdictText(x, d) {
  const v = verdictOf(x), way = x.place ? '' : changeText(x.way, d.rules);
  return `${VERDICT[v]} in the Jito stake pool${x.rank != null && !(x.failed || []).length ? `: number ${num(x.rank)} for ${num(d.places)} places` : ''}${way ? `. To get one, ${way}` : ''}`;
}
/** jito.json with rows as objects; the page has them so already. */
export const jitoRows = (jito) => (Array.isArray(jito.rows?.[0]) ? { ...jito, rows: readCards(jito) } : jito);

function jito({ jito: file }) {
  if (!file?.rows?.length || !file.forecast) return null;
  const d = jitoRows(file), t = jitoTexts(d), rows = d.rows.filter(x => x.place || x.has_share).sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
  return {
    title: 'Who keeps a place in the Jito stake pool', at: d.checked * 1000, epoch: d.epoch, lead: t.lead, texts: t,
    asks: [['How does the Jito stake pool choose validators?', t.choose], ['What can I still change?', t.change], ['What does the last place cost?', [...t.cost, ...t.worth], 'cost']],
    table: {
      name: 'Validators with a place now or after the scoring', columns: [['rank', 'Number', num], C.name, ['forecast', 'At the scoring'], ['commission_max', 'Commission', jitoPct], ['mev_commission_avg', 'Commission on MEV, average', jitoPct], ['age', 'Age, epochs', num], ['change', 'What gives a place']],
      rows: rows.map(x => ({ rank: x.rank, name: x.name || shortKey(x.vote), vote_account: x.vote, forecast: VERDICT[verdictOf(x)], commission_max: x.commission_max, mev_commission_avg: x.mev_commission_avg, age: x.age, change: x.place || !x.way ? null : `${changeText(x.way, d.rules) || 'nothing, it comes by itself'}, epoch ${x.way.epoch}`, href: `/validator/?id=${x.vote}` })),
    },
  };
}

// ---------- JagPool ----------
function jagPool({ jag }) {
  const d = jag?.pool && jag.rows?.[0]?.vote ? jag : jagFromFile(jag);   // the page has its rows already
  if (!d) return null;
  const p = d.pool, n = d.rows.length, sure = provenOf(d.rows), groups = Object.entries(p.groups).map(([k, v]) => `${JAG_GROUPS[k] || k} with [[${num(v)}]]`), parts = Object.entries(p.parts).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), all = parts.reduce((a, [, v]) => a + v, 0);
  const rows = d.rows.map(r => ({
    name: cardName(r), vote_account: r.vote, identity: r.identity, group: r.group, rank: r.rank, score: r.score, stake_sol: Math.round(r.stake_sol), target_sol: Math.round(r.target_sol), ...Object.fromEntries(parts.map(([k]) => [`for_${k}_sol`, Math.round(r.parts?.[k] || 0)])),
    city: r.metro || r.city, district: r.metro && r.metro !== r.city ? r.city : null, country_code: r.country_code, provider: r.provider, asn: r.asn, ...(d.rows.some(x => x.since) ? { here_since: r.since || null } : {}), place_known_by: r.basis, ping_ms: r.rtt_ms, ping_from: r.from, ping_checked: r.checked, in_finality_certificates_pct: r.finality_pct ?? null, shared_risk_pct: r.shared_fate_pct, proof: proofOf(r).text, href: `/validator/?id=${r.vote}`,
  }));
  return {
    title: 'Validators of JagPool', at: d.at, epoch: jag.meta?.epoch ?? null,
    lead: [`JagPool stakes [[${sol(p.stake_sol)}]] with [[${num(n)}]] Solana validators and ranks them in ${word(groups.length)} ${groups.length === 1 ? 'group' : 'groups'}, ${list(groups)}.`, sure ? `SONDA has proven where ${sure === n ? 'every one' : `[[${num(sure)}]]`} of them ${sure === n ? 'stands' : 'stand'}.` : ''].filter(Boolean),
    asks: [
      ...(all ? [['What is the stake given for?', [`${up(list(parts.map(([k, v]) => `${partName(k).toLowerCase().replace('jagsol', 'jagSOL')} [[${one((100 * v) / all)}]]`)))}, by the stake that the pool plans for each validator now.`], 'parts']] : []),
      ...(p.shared_fate_pct != null && p.network_shared_fate_pct != null ? [['How spread out is this stake?', [`A SOL that JagPool stakes shares its provider or its country with [[${one(p.shared_fate_pct)}]] of all Solana stake. For the average staked SOL it is [[${one(p.network_shared_fate_pct)}]].`], 'risk']] : []),
      ['How does SONDA know where a validator runs?', ['It asks probes in the same city to ping the node. An answer in under 2 ms from two independent networks can only come from nearby: in that time light in fibre gets no farther than 200 km and back. Databases of addresses can be wrong by a whole country, a ping cannot. For a node that does not answer, its neighbours in the same block of addresses decide.', ...(d.rows.some(r => r.finality_pct != null) ? ['There is a second proof that has nothing to do with addresses. A certificate that makes a block final closes as soon as enough stake has signed, and most stake is in Europe, so a node far from Europe is seldom in it.'] : [])], 'proof'],
    ],
    table: {
      name: 'Validators of the pool by rank', columns: [C.name, ['group', 'Group'], ['rank', 'Rank', num], ['score', 'Score', (v) => v.toFixed(2)], ['stake_sol', 'Stake from the pool', sol], ['target_sol', 'Planned', sol], C.city, C.provider, ...(d.rows.some(x => x.since) ? [['here_since', 'Here since', (v) => (v <= RECORD_FROM ? 'before May 2024' : day(v))]] : []), ['proof', 'Place known']], rows,
    },
  };
}

// ---------- what stakers got ----------
function stakingRewards({ summary: s, cards }) {
  const w = s?.metrics?.rewards, rows = w ? readCards(cards).filter(r => r.stake_sol > 0).sort((a, b) => b.stake_sol - a.stake_sol) : [];
  if (w?.median_apy_pct == null || !rows.some(r => r.kept_pct != null)) return null;
  const pct2 = (v) => `${v.toFixed(2)}%`, on = findFeature(s.metrics.upgrades, INFLATION.simd)?.state === 'on', none = w.keep_everything;
  const row = (r) => ({ name: cardName(r), vote_account: r.vote, stake_sol: Math.round(r.stake_sol), commission_pct: r.commission_pct, reached_stakers_pct: r.kept_pct, a_year_pct: r.apy_pct, href: `/validator/?id=${r.vote}` });
  return {
    title: 'What do Solana stakers really get?',
    lead: [`Over the last ${w.epochs} epochs, about ${num(w.epochs * w.epoch_days)} days, staking with a validator that takes no commission and misses nothing paid [[${pct2(w.possible_apy_pct)}]] a year.`, `The validator in the middle paid [[${pct2(w.median_apy_pct)}]]: of every 100 SOL its stake could earn, [[${w.median_kept_pct.toFixed(1)}]] reached the stakers.`],
    asks: [
      ['How much does MEV add?', ['Very little: in December 2026 it gave stakers less than 0.1% a year.', 'The commission on MEV hardly changes what a staker gets, the commission on rewards does.'], 'mev'],
      ...(none?.validators ? [['Why do some validators pay nothing?', [`[[${num(none.validators)}]] validators with [[${one(none.stake_pct)}]] of the stake keep everything.`, 'Most are exchanges and private nodes: they stake their own SOL or pay their clients in another way.'], 'nothing']] : []),
      ['Will it stay like this?', [on ? `No. The rewards come from new SOL, and its rate falls by ${INFLATION.next}% a year now.` : `No. The rewards come from new SOL, and its rate falls by ${INFLATION.was}% a year now and by ${INFLATION.next}% once ${link('the faster inflation cut', '/inflation-cut/')} is on.`, 'These figures are the past and not a promise.'], 'later'],
    ],
    table: { name: 'The 100 validators with the most stake', columns: [C.name, C.stake, ['commission_pct', 'Commission now', pctShort], ['reached_stakers_pct', 'Of the possible reward reached the stakers', (v) => `${v.toFixed(1)}%`], ['a_year_pct', 'A year', pct2]], rows: rows.slice(0, 100).map(row), all: rows.map(row) },
  };
}

// ---------- missed votes ----------
function missedVotes({ summary: s, cards }) {
  const m = s?.metrics?.votes, last = m?.previous, now = m?.now, e = last?.measured ? last : now, rows = readCards(cards).filter(r => r.stake_sol > 0).sort((a, b) => b.stake_sol - a.stake_sol);
  if (!e?.measured || e.missed_own_pct_by_stake == null || !rows.some(r => r.missed_votes_pct != null)) return null;
  const share = (v) => `${v < 0.095 ? v.toFixed(3) : v.toFixed(2)}%`, partly = e.watched_pct != null && e.watched_pct < 95;
  const row = (r) => ({ name: cardName(r), vote_account: r.vote, city: townOf(r) || null, country_code: r.country_code, provider: r.provider, stake_sol: Math.round(r.stake_sol), missed_votes_pct: r.missed_votes_pct, href: `/validator/?id=${r.vote}` });
  const lead = [`In epoch [[${e.epoch}]]${partly ? `, of which SONDA has watched ${Math.round(e.watched_pct)}%,` : ','} [[${num(e.missed_nothing)}]] of [[${num(e.measured)}]] Solana validators ${e === now && last !== now && !last ? 'have not missed' : 'did not miss'} a single vote of their own.`,
    `Counted by stake, validators missed [[${share(e.missed_own_pct_by_stake)}]] of all votes.`];
  if (e === last && now?.measured) lead.push(`Epoch ${now.epoch} is under way: [[${num(now.missed_nothing)}]] of [[${num(now.measured)}]] have missed none so far.`);
  const out = now?.not_admitted?.validators;
  return {
    title: 'Missed votes of Solana validators', lead,
    asks: [
      ['Why do vote credits no longer show who votes well?', ['Since Alpenglow votes are not transactions any more, and credits grow with stake: they show how big a validator is.', 'SONDA reads every vote account once in 20 seconds and divides the growth of its credits by the price of one vote, which gives the exact number of votes.', 'A vote that at least 5% of validators lost at once is the fault of the block and is left out.'], 'credits'],
      ['What does a missed vote cost?', ['The reward for it. Every vote that the network accepts pays a validator the same amount all epoch long, so one that misses 1% of its votes earns 1% less for voting, and its stakers get that much less too.', 'A validator that is far away and comes too late for the certificate of a block is still paid.'], 'cost'],
      ...(out ? [['Who does not vote at all?', [`[[${num(out)}]] validators are outside the voting set of this epoch: when it was formed, they had no 0.8 SOL for the epoch ticket or no BLS key.`, 'They cannot vote, so they are not counted here.'], 'out']] : []),
    ],
    table: { name: 'Missed votes of the 100 validators with the most stake', columns: [C.name, C.city, C.provider, C.stake, ['missed_votes_pct', `Missed in epoch ${e.epoch}`, (v) => pctShort(v, v < 0.1 ? 3 : 2)]], rows: rows.slice(0, 100).map(row), all: rows.map(row) },
  };
}

// ---------- the next upgrades ----------
/** When the epoch of the snapshot ends, by the usual time of a slot; null when it is not known. */
export function epochEnd(s) {
  const c = s?.metrics?.chain || {}, ms = c.slot_time_ms_typical || c.slot_time_ms;
  return ms && s.epoch_completed_percent != null ? Date.parse(s.timestamp) + (1 - s.epoch_completed_percent / 100) * 432000 * ms : null;
}
const about = (t) => { const r = Math.round(t / 600000) * 600000; return `about ${clock(r)} on [[${day(r)}]]`; };
const goes = (f) => { const next = stepsOf(f).findIndex(x => x.state !== 'on'); return next === 0 ? 'New features go live on testnet first, then on devnet, then on mainnet, and this one is not on testnet yet.' : next === 1 ? 'It is live on testnet already. Devnet is next, then mainnet.' : 'It is live on testnet and on devnet already. Mainnet is next.'; };
/** "Most of the others, 17% of the stake, are on Firedancer 26.11 and have to move to 26.12.1." */
function othersText(s, f) {
  const left = 100 - f.ready_stake_pct, late = behind(s.metrics.cluster_health?.stake_by_version, f), b = late[0], min = Object.entries(f.min || {}).map(([k, v]) => `${FAMILY[k] || k} ${v}`);
  if (left < 1) return 'Nearly everybody is ready.';
  return b && b.stake_pct > left / 2 ? `Most of the others, [[${one(b.stake_pct)}]] of the stake, are on ${FAMILY[b.family]} ${b.line} and have to move to ${b.needs}.` : min.length ? `The others have to move to ${min.join(' or ')}.` : '';
}
/** How ready the network was for what it has switched on since May 2024. */
function usualText(releases) {
  const n = releases?.opened?.length, less = releases?.opened_below_95;
  return n ? [`Since May 2024 Solana has switched on [[${num(n)}]] features on mainnet. For ${less ? `[[${num(n - less)}]] of them` : 'all of them'} more than ${USUAL}% of the stake was ready on the day.`] : [];
}
/** Versions of the software with the stake on each: [{ version, family, needs, ready }]; needs is null when nothing has to be done, ready is null when it is not known. */
export function versionRows(s, f) {
  const share = (v) => (v > 0 && v < 0.01 ? +v.toPrecision(1) : two(v));
  const by = s.metrics.cluster_health?.stake_by_version || {}, sum = (x) => (x.currentActiveStake || 0) + (x.delinquentActiveStake || 0), all = Object.values(by).reduce((a, x) => a + sum(x), 0) || 1;
  return Object.entries(by).map(([version, x]) => {
    const v = versionOf(version), min = v && f?.min?.[v.family], ready = !min ? null : v.n >= versionOf(min).n;
    return { version: v ? `${FAMILY[v.family]} ${version}` : version === 'unknown' ? 'not known, offline' : `other, ${version}`, stake_pct: share(100 * sum(x) / all), stake_sol: Math.round(sum(x) / 1e9), validators: (x.currentValidators || 0) + (x.delinquentValidators || 0), ready, needs: ready === false ? min : null };
  }).filter(x => x.stake_sol > 0 || x.validators > 0).sort((a, b) => b.stake_pct - a.stake_pct || b.validators - a.validators);
}
const VERSION_COLUMNS = [['version', 'Software'], C.share, C.stake, C.validators];

function inflationCut({ summary: s, releases }) {
  const u = s.metrics.upgrades, x = findFeature(u, INFLATION.simd), f = x?.feature, end = epochEnd(s);
  if (!f || x.state === 'later') return null;
  const on = x.state === 'on', opened = releases?.opened?.find(o => o.id === f.id), lead = [];
  if (on) lead.push(`It has started. SIMD-${INFLATION.simd} has been on since epoch [[${f.epoch}]]${opened ? ` (${day(opened.date)})` : ''}.`, `Inflation now falls by ${INFLATION.next}% a year instead of ${INFLATION.was}%.`);
  else if (f.waits) lead.push(`It goes live with the next epoch, [[${s.epoch + 1}]]${end ? `, ${about(end)}` : ''}.`, `Validators with [[${one(f.ready_stake_pct)}]] of the stake run software that knows the change, SIMD-${INFLATION.simd}.`);
  else lead.push('There is no date yet.', `On ${day(s.timestamp)} validators with [[${one(f.ready_stake_pct)}]] of the stake run software that knows the change, SIMD-${INFLATION.simd}.`, othersText(s, f), goes(f));
  // the rate now by the schedule: the page of the Solana Foundation gives it for one day, the rest is arithmetic
  const from = on && opened ? Date.parse(opened.date) : null, rate = inflationAt(Date.parse(s.timestamp), from), slow = yearsToFloor(rate, INFLATION.was), fast = yearsToFloor(rate, INFLATION.next);
  const change = [on ? `Inflation did not drop on the first day: it goes on from where it was, and is about [[${rate.toFixed(1)}%]] a year now.` : `Nothing on the first day: inflation goes on from where it is, about [[${rate.toFixed(1)}%]] a year.`,
    `${on ? 'It falls' : 'After that it falls'} by [[${INFLATION.next}%]] a year instead of ${INFLATION.was}%, so it reaches the floor of ${INFLATION.floor}% in about [[${fast.toFixed(1)}]] years instead of ${slow.toFixed(1)}.`,
    'Rewards from new SOL get smaller faster. Fees, MEV and block rewards stay as they are.'];
  return {
    title: "When does Solana's inflation cut start?", lead: lead.filter(Boolean), usual: usualText(releases),
    asks: [['What will change for stakers?', change, 'stakers'], ['How ready does the network have to be?', usualText(releases), 'usual'],
      ['Who decided it?', [`Validators and delegators voted for it on 28 August 2026: 67% were for the change, 25% against, 8% abstained. The change itself is described in SIMD-${INFLATION.simd}. SIMD-${INFLATION.math}, exact math for inflation, has to come before it or together with it.`]],
      ...(on ? [] : [['What does a validator have to do?', [`Update before the change goes live, to ${Object.entries(f.min).map(([k, v]) => `${FAMILY[k] || k} ${v}`).join(' or ')} or newer. A node with older software stops following the network at that moment.`]]])].filter(([, a]) => a.length),
    table: { name: 'Versions of the software and who is ready', columns: [...VERSION_COLUMNS, ['ready', 'Ready', (v) => (v ? 'yes' : 'no')], ['needs', 'Has to move to']], rows: versionRows(s, on ? null : f) },
  };
}

/** The plan of the Solana Foundation of 17 December 2026 for post-quantum signatures, in words where a sentence needs it. */
export const PQ_PLAN = { month: 'February 2027', over: Date.UTC(2027, 2, 1), news: 'https://solana.com/news/solana-accelerates-post-quantum-roadmap-to-february-including-consensus' };
/** What has to change on the network, proposal by proposal: [key of metrics.post_quantum.features, proposal, what changes]. */
export const PQ_PARTS = [['tx_8192_bytes', 'SIMD-0742', 'Transactions of up to 8,192 bytes, twice as much as now'], ['tx_v2', 'SIMD-0759', 'Transactions signed with ML-DSA-44'], ['finality', 'SIMD-0772', 'Post-quantum votes that a block is final']];
const daysTo95 = (releases) => { const d = (releases?.releases || []).slice(-6).map(r => r.days_to_95).filter(v => v != null); return d.length ? [Math.min(...d), Math.max(...d)] : null; };
/** The next release that mainnet has not been asked to install yet. */
export const nextRelease = (u) => (u?.calendar || []).find(c => c.recommended?.[0] && !c.recommended[1]) || null;
function postQuantum({ summary: s, community: c, releases }) {
  const f = s.metrics.post_quantum?.features, tx = f?.tx_v2, q = c?.metrics?.post_quantum;
  if (!tx) return null;
  const today = Date.parse(s.timestamp), plans = today < PQ_PLAN.over ? 'plans' : 'planned', next = nextRelease(s.metrics.upgrades), days = daysTo95(releases), ready = tx.ready_stake_pct || 0, lead = [];
  if (tx.active) lead.push(`For wallets, yes: mainnet has taken transactions with post-quantum signatures since epoch [[${tx.epoch}]].`, f.finality?.active ? 'The votes of validators have them too.' : 'The votes of validators do not have them yet.');
  else lead.push('Not yet.', `On ${day(s.timestamp)}, ${tx.id ? `validators with [[${one(ready)}]] of the mainnet stake run software that knows post-quantum signatures` : `[[${ready ? one(ready) : '0%'}]] of the mainnet stake runs software with post-quantum signatures, because no release of Agave or Firedancer has them`}.`, `The Solana Foundation ${plans} them for ${PQ_PLAN.month}.`);
  const when = [];
  if (!tx.active && next) when.push(`The next big release, Agave ${next.release}, is due on mainnet from [[${day(next.recommended[0])}]]${next.activations?.[0] ? `, and its features can go live from [[${day(next.activations[0], next.activations[0].slice(0, 4) !== next.recommended[0].slice(0, 4))}]]` : ''}.`);
  if (!tx.active && days) when.push(`The last six releases reached ${USUAL}% of the stake [[${days[0] === days[1] ? many(days[0], 'day') : `${days[0]} to ${many(days[1], 'day')}`}]] after the call to update.${tx.id ? '' : ` If the new signatures come with ${next ? next.release : 'one of the next'}, readiness stays at zero until then and goes up almost at once.`}`);
  const where = [];
  if (q?.txs) {
    const all = q.pq_senders <= 12, whole = Date.parse(q.updated) - Date.parse(q.since) >= 23 * 3600000;
    where.push(`On the community cluster, where operators run [[${num(c.metrics.validators.total)}]] validators.`, `${whole ? 'In the last 24 hours' : 'So far today'} [[${one(q.pq_share_pct)}]] of its transactions carried an ML-DSA-44 signature, by a sample of three blocks a minute.${all && q.pq_senders ? ` ${up(word(q.pq_senders))} wallet${q.pq_senders === 1 ? ' sends' : 's send'} all of them: this is a test.` : ''}`);
    if (q.avg_bytes_pq && q.avg_bytes_classic) where.push(`One such transaction takes [[${num(q.avg_bytes_pq)} bytes]], an ordinary one ${num(q.avg_bytes_classic)}.`);
  }
  where.push('Programs on mainnet can check such signatures already: a post-quantum multisig of Squads has been live since December 2026. Its fees are still paid by an ordinary wallet.');
  const votes = [f.finality?.active ? 'They have post-quantum signatures too, by SIMD-0772.' : `They are a separate change, SIMD-0772, ${today < PQ_PLAN.over ? 'planned' : 'which was planned'} for ${PQ_PLAN.month} too: next to the usual vote validators sign that a block is final with ML-DSA-44, so nobody can fake that a block is final. SONDA counts its readiness next to the signatures of wallets.`];
  return {
    title: 'Is Solana quantum resistant yet?', lead,
    asks: [['When will validators be ready?', when, 'when'], ['Where do post-quantum signatures work already?', where, 'where'], ['What about the votes of validators?', votes],
      ['What do I have to do with my SOL?', [`${tx.active ? '' : 'Nothing now. '}An owner has to move SOL and tokens to an address with a post-quantum key${tx.active ? '' : ' once the new signatures are on'}. The Solana Foundation expects it to be one button in a wallet, and exchanges to do it for their clients.`]],
      ['Why does a quantum computer matter?', ['A large enough one could work out the secret key of a wallet from its public key and sign in place of the owner. No such computer exists today. ML-DSA-44 is a standard of NIST, FIPS 204, made to hold against one.']]].filter(([, a]) => a.length),
    table: {
      name: 'What has to change, and who is ready', columns: [['change', 'What changes'], ['simd', 'Proposal'], ['mainnet_ready_stake_pct', 'Mainnet stake that is ready', one], ['mainnet', 'Mainnet'], ['community_ready_stake_pct', 'Community cluster, stake that is ready', one], ['community', 'Community cluster']],
      rows: PQ_PARTS.map(([key, simd, change]) => { const a = f[key] || {}, b = q?.features?.[key] || {}, state = (x) => (x.active ? 'live' : x.id ? 'not live yet' : 'not in any release'); return { change, simd, mainnet_ready_stake_pct: a.ready_stake_pct ?? null, mainnet: state(a), community_ready_stake_pct: b.ready_stake_pct ?? null, community: state(b) }; }),
    },
  };
}

/** The rows of the queue, as the page and the files show them. */
export const queueRows = (u) => (u?.queue || []).map(f => { const [name, note] = plainOf(f, u); return { feature: f, name, note, simd: simdText(f), ready_stake_pct: f.ready_stake_pct, ready_validators: f.ready_validators, agave: f.min?.agave || null, firedancer: f.min?.firedancer || null, next: stepsOf(f).find(x => x.state !== 'on')?.name || null }; });
function upgradesPage({ summary: s, releases }) {
  const u = s.metrics.upgrades, rows = queueRows(u), end = epochEnd(s);
  if (!u?.queue) return null;
  const lead = [], waits = rows.filter(r => r.feature.waits), ready = rows.filter(r => r.ready_stake_pct >= USUAL), late = rows.filter(r => r.ready_stake_pct < USUAL).sort((a, b) => a.ready_stake_pct - b.ready_stake_pct);
  if (waits.length) lead.push(`${up(list(waits.map(r => `[[${r.name}]]`)))}: ${waits.length === 1 ? 'this goes' : 'these go'} live on mainnet with the next epoch, ${s.epoch + 1}${end ? `, ${about(end)}` : ''}.`);
  if (!rows.length) lead.push(`On ${day(s.timestamp)} no feature is waiting in line for Solana mainnet.`);
  else {
    lead.push(`${up(word(rows.length))} feature${rows.length === 1 ? ' is' : 's are'} next in line for Solana mainnet.`);
    const low = Math.min(...ready.map(r => r.ready_stake_pct)), cut = late.some(r => r.simd === `SIMD-${INFLATION.simd}`), needs = late.length ? behind(s.metrics.cluster_health?.stake_by_version, late[0].feature)[0] : null;
    if (ready.length) lead.push(`Validators with [[${one(low)}]] of the stake are ready for ${late.length ? `[[${word(ready.length)}]] of them` : 'all of them'}.`);
    if (late.length) lead.push(`${ready.length ? `${up(word(late.length))}${cut && late.length > 1 ? `, ${link('the faster inflation cut', '/inflation-cut/')} among them,` : ''}` : 'They'} ${needs ? `need${late.length === 1 ? 's' : ''} ${FAMILY[needs.family]} ${needs.needs}` : `wait${late.length === 1 ? 's' : ''} for updates`}, and [[${one(late[0].ready_stake_pct)}]] is ready.`);
  }
  const next = (u.calendar || []).find(c => c.recommended && !c.recommended[1] && c.recommended[0]);
  if (next) lead.push(`The next big release, Agave ${next.release}, is due on mainnet from [[${day(next.recommended[0])}]].`);
  const now = storagePrice(u), step = findFeature({ queue: (u.queue || []).filter(f => /lamports per byte/.test(f.title)) }, '0437')?.feature, price = +(step?.title.match(/(\d+)$/)?.[1] || 0), since = releases?.opened?.find(f => f.simds?.[0] === '0437' && f.title.endsWith(` ${now}`));
  const asks = [['How do new features go live?', ['A feature waits in the software of validators until it is switched on. That happens at the start of an epoch, on testnet first, then on devnet, then on mainnet. A node whose software does not know the feature stops following the network at that moment, so most of the stake has to update before it.', ...usualText(releases)], 'how']];
  if (now < 6960) asks.push(['How much does a token account cost now?', [`Opening a token account used to lock ${tokenAccountText(6960)}.`, `${since ? `Since ${day(since.date)} it takes` : 'Now it takes'} [[${tokenAccountText(now)}]]${price && price < now ? `, and the next step in the queue makes it [[${tokenAccountText(price)}]]` : ''}.`, 'The SOL comes back when the account is closed.'], 'token']);
  return {
    title: 'What comes next on Solana', lead, asks,
    table: {
      name: 'The queue of features for mainnet', columns: [['change', 'What changes'], ['simd', 'Proposal'], ['ready_stake_pct', 'Stake that is ready', one], ['ready_validators', 'Validators', num], ['agave', 'Agave, from'], ['firedancer', 'Firedancer, from'], ['next', 'Goes live next on']],
      rows: rows.map(r => ({ change: r.name, meaning: r.note, simd: r.simd, title: r.feature.title, id: r.feature.id, ready_stake_pct: two(r.ready_stake_pct), ready_validators: r.ready_validators, agave: r.agave, firedancer: r.firedancer, next: r.next })),
    },
  };
}

// ---------- decentralization ----------
/** The first of January of every year after the first epoch: numbers of the epochs. */
const januaries = (dates) => { const out = []; for (let y = +dates[0].slice(0, 4) + 1; y <= +dates[dates.length - 1].slice(0, 4); y++) out.push(epochAt(dates, `${y}-01-01`)); return out.filter(i => i > 0); };
const flat = (n) => Math.round(n / 10) * 10;
/** past: src/data/past-lines.json or the same made of past.json, every epoch before our own snapshots. */
function decentralization({ summary: s, trends: t, past }) {
  const v = s.metrics.validators, n = Object.fromEntries(['validator', 'provider', 'city', 'country'].map(k => [k, coefficient(s, k)])), city = shares(v.stake_by_city), provider = shares(v.stake_by_provider), country = Object.fromEntries(shares(v.stake_by_country));
  if (!n.validator || !n.provider || !n.city || city.length < 3 || provider.length < 3 || !t?.epochs?.length) return null;
  const old = past && past.epochs[past.epochs.length - 1] === t.epochs[0] - 1 ? past : null, dates = [...(old?.dates || []), ...t.dates], at = halfYears(dates), a = old?.epochs.length || 0;
  const L = joinLines(old, pastLines(t, at.map(i => i - a))), end = dates.length - 1, start = monthYear(dates[0]), them = (x, one_, more) => (x === 1 ? `[[one]] ${one_}` : `[[${word(x)}]] ${more}`);
  const lead = [`On ${day(s.timestamp)}, [[${num(n.validator)}]] validators together hold a third of Solana's stake.`,
    `So ${n.provider === 1 ? 'does' : 'do'} ${them(n.provider, `hosting provider, ${hostName(provider[0][0])}`, 'hosting providers')}, and so ${n.city === 1 ? 'does' : 'do'} ${them(n.city, `city, ${cityLink(city[0][0])}`, 'cities')}.`];
  if (L.third_validator[0]) lead.push(`In ${start} it took [[${num(L.third_validator[0])}]] validators, ${them(L.third_provider[0], 'provider', 'providers')} and ${them(L.third_city[0], 'city', 'cities')}.`);

  // where the stake went: the two largest cities together and the country that lost the most
  const moved = [], [c1, c2] = city, first = L.first, was = (key) => first.city[key]?.[1] || 0, ccs = [c1, c2].map(([key]) => key.slice(-2));
  const lost = Object.entries(first.country).map(([cc, x]) => ({ cc, was: x[1], now: country[cc] || 0 })).sort((p, q) => (p.now - p.was) - (q.now - q.was))[0];
  if (c1[1] + c2[1] - was(c1[0]) - was(c2[0]) >= 5 && ccs.every(cc => continentOf(cc) === 'EU')) moved.push('To two cities in Europe.');
  moved.push(`${cityLink(c1[0])} and ${cityLink(c2[0])} had [[${one(was(c1[0]) + was(c2[0]))}]] of the stake in ${start} and have [[${one(c1[1] + c2[1])}]] now.`);
  if (lost && lost.was - lost.now >= 2) moved.push(`The share of ${inPlaceOf(inSentence(lost.cc), lost.cc)} fell from [[${one(lost.was)}]] to [[${one(lost.now)}]].`);

  const jan = januaries(dates), counts = v.country_distribution || {}, change = Object.keys({ ...first.country, ...counts }).filter(known).map(cc => ({ cc, was: first.country[cc]?.[0] || 0, now: counts[cc] || 0 })).sort((p, q) => (p.now - p.was) - (q.now - q.was)), less = change[0], more = change[change.length - 1];
  const many_ = [`[[${num(v.total)}]] are online on ${day(s.timestamp)}.`, `There were ${list([`[[${num(L.validators[0])}]] in ${start}`, ...jan.map(i => `[[${num(L.validators[i])}]] in January ${dates[i].slice(0, 4)}`)])}.`];
  if (less.now < less.was) many_.push(`${up(inSentence(less.cc))} lost the most, from [[${num(less.was)}]] to [[${num(less.now)}]].`);
  if (more.now > more.was && first.country[more.cc]) many_.push(`${up(inSentence(more.cc))} grew from [[${num(more.was)}]] to [[${num(more.now)}]].`);

  const mid = L.centre[end], mid0 = L.centre[0], half = L.half_km[end], half0 = L.half_km[0], middle = [];
  if (mid) middle.push(`If every staked SOL were a weight on the globe, it would balance ${placeOfMiddle(mid)}.`);
  if (mid && mid0 && end > 200) middle.push(`In ${start} that point was ${placeOfMiddle(mid0)}, [[${num(flat(kmBetween(mid0, mid)))} km]] away.`);
  if (half) middle.push(`Half of the stake now stands within [[${num(flat(half))} km]] of Frankfurt${half0 && Math.abs(half0 - half) > 50 ? `; in ${start} it took [[${num(flat(half0))} km]]` : ''}.`);

  const sets = [[provider[0][0], provider[0][1]], [cityName(c1[0]), c1[1]]], slow = sets.filter(([, p]) => failureOf(p) === 'slow'), stop = sets.filter(([, p]) => failureOf(p) === 'stop'), two_ = provider[0][1] + provider[1][1], said = (x) => list(x.map(([name, p], i) => `${name} ${i ? '' : 'has '}[[${one(p)}]]`));
  const fails = ['A block becomes final in one round of votes when 80% of the stake answers, and in two rounds when 60% does.', 'If 20% goes silent, finality gets slower. If 40% does, it stops until enough of the stake is back.'];
  if (stop.length) fails.push(`${said(stop)}: without ${stop.length > 1 ? 'either of them' : 'it'} finality would stop.`);
  if (slow.length) fails.push(`${said(slow)}: without ${slow.length > 1 ? 'either of them' : 'it'} finality would be slower, and it would not stop.`);
  if (!stop.length && two_ >= STOPS) fails.push(`The two largest providers, ${provider[0][0]} and ${provider[1][0]}, could stop it together: they have [[${one(two_)}]].`);

  const row = (M, i) => ({ date: dates[i], epoch: M.epochs[i], validators: M.validators[i], third_validator: M.third_validator[i], third_provider: M.third_provider[i], third_city: M.third_city[i], third_country: M.third_country[i],
    ...Object.fromEntries(['provider', 'city', 'country'].flatMap(k => { const x = M.top[k][i]; return [[`largest_${k}`, x ? (k === 'country' ? countryName(M.names[k][x[0]]) : k === 'city' ? cityName(M.names[k][x[0]]) : M.names[k][x[0]]) : null], [`largest_${k}_pct`, x ? x[1] : null]]; })), centre_lat: M.centre[i]?.[0] ?? null, centre_lon: M.centre[i]?.[1] ?? null, half_km: M.half_km[i], stake_sol: M.stake_sol[i] });
  return {
    title: 'How decentralized is Solana?', lead,
    asks: [['Where did the stake move?', moved, 'moved'], ['How many validators does Solana have?', many_, 'count'], ['Where is the middle of Solana?', middle, 'middle'], ['What happens if one of them fails?', fails, 'fails']].filter(([, x]) => x.length),
    table: {
      name: 'How many hold a third of the stake', columns: [['date', 'Date', (d) => day(d)], C.validators, ['third_validator', 'Validators with a third', num], ['third_provider', 'Providers', num], ['third_city', 'Cities', num], ['third_country', 'Countries', num], ['largest_provider_pct', 'Largest provider', one], ['largest_city_pct', 'Largest city', one]],
      rows: at.map(i => row(L, i)),
      // every epoch, for the CSV only: a function has little time for a page
      since: start, history: () => { const M = joinLines(old, pastLines(t)); return dates.map((_, i) => row(M, i)); },
    },
  };
}

// ---------- clients ----------
const YEAR = 365 * 86400000;
function clientsPage({ trends: t, past }) {
  if (!t?.epochs?.length || !t.by?.client) return null;
  const old = past && past.epochs[past.epochs.length - 1] === t.epochs[0] - 1 ? past : null, a = old?.epochs.length || 0, m = t.epochs.length, dates = [...(old?.dates || []), ...t.dates], end = dates.length - 1;
  const all = joinClients(old?.clients || {}, clientLines(t), a, m), now = Object.entries(all).map(([name, x]) => [name, x[end] || 0]).filter(([name, v]) => v > 0 && known(name)).sort((p, q) => q[1] - p[1]), names = now.map(([name]) => name);
  if (now.length < 2) return null;
  const lead = [`On ${day(dates[end])} ${now[0][0]} runs [[${one(now[0][1])}]] of Solana's stake, ${list(now.slice(1, 5).map(([name, v]) => `${name} [[${one(v)}]]`))}.`];
  let most = { v: 0 };
  for (const [name, x] of Object.entries(all)) x.forEach((v, i) => { if (v > most.v) most = { v, i, name }; });
  if (most.v - now[0][1] >= 10) lead.push(`In ${monthYear(dates[most.i])} ${most.name} alone had [[${one(most.v)}]].`);
  // a year ago, or the first epoch we know
  const ago = Math.max(0, dates.findIndex(d => Date.parse(d) >= Date.parse(dates[end]) - YEAR)), fire = codeShare(all, 'firedancer', end), fire0 = codeShare(all, 'firedancer', ago), half = codeShare(all, 'both', end), half0 = codeShare(all, 'both', ago), agave = codeShare(all, 'agave', end);
  const own = names.filter(name => codeOf(name) === 'firedancer'), built = own.filter(name => name !== 'Firedancer'), of = (name) => `${name} ([[${one(all[name][end])}]])`, firedancer = [];
  if (fire > 0) firedancer.push(`[[${one(fire)}]] of the stake${built.length ? `, counting ${own.includes('Firedancer') ? of('Firedancer') : 'the clients'} ${own.includes('Firedancer') ? `and the client${built.length === 1 ? '' : 's'} built on it, ` : 'built on it, '}${list(built.map(of))}` : ''}.`, `In ${monthYear(dates[ago])} it was [[${one(fire0)}]].`);
  if (half0 >= 1) firedancer.push(`Frankendancer, the version half way there, had [[${one(half0)}]] in ${monthYear(dates[ago])} and ${half < 0.05 ? 'is gone now' : `has [[${one(half)}]] now`}.`);
  const why = ['A bug in one client stops only the validators that run it, and a bug in code that many clients share stops them all.', `[[${one(agave)}]] of the stake runs code that goes back to Agave, so a bug there could ${agave >= STOPS ? 'stop finality' : 'slow finality down'}.`];
  if (fire > 0) why.push(`If the validators on Firedancer code went silent, ${failureOf(fire) === 'ok' ? 'blocks would still become final in one round of votes' : failureOf(fire) === 'slow' ? 'blocks would still become final, in two rounds of votes instead of one' : 'finality would stop too'}.`);
  const back = Math.max(0, dates.findIndex(d => Date.parse(d) >= Date.parse(dates[end]) - 30 * 86400000)), order = stacked(Object.keys(all));
  const unsure = (i) => old?.unsure && old.epochs[i] >= old.unsure.from_epoch && old.epochs[i] <= old.unsure.to_epoch;
  return {
    title: 'Which software runs Solana', at: t.meta?.updated || dates[end], epoch: t.epochs[m - 1], lead,
    asks: [['How much of Solana runs Firedancer?', firedancer, 'firedancer'], ['Why does it matter?', why, 'why']].filter(([, x]) => x.length),
    table: {
      name: 'Clients of Solana validators by stake', columns: [['client', 'Client'], ['code', 'Code'], C.share, C.validators, C.change, ['year_ago_pct', `In ${monthYear(dates[ago])}`, one]],
      rows: now.map(([client, v]) => ({ client, code: CODES[codeOf(client)], stake_pct: two(v), validators: t.by.client[client]?.validators[m - 1] ?? null, change_30d_points: two(v - (all[client][back] || 0)), year_ago_pct: two(all[client][ago] || 0), href: `/validators/?client=${encodeURIComponent(client)}` })),
      // every epoch, a column for each client; for some epochs of 2026 only the sum of Jito and JitoBAM is known
      since: monthYear(dates[0]), history: () => dates.map((date, i) => ({ date, epoch: i < a ? old.epochs[i] : t.epochs[i - a], ...Object.fromEntries(order.map(name => [name, all[name][i] ?? null])), jito_and_jitobam: unsure(i) ? old.unsure.together_pct[old.epochs[i] - old.unsure.from_epoch] : two((all.Jito?.[i] || 0) + (all.JitoBAM?.[i] || 0)) })),
    },
  };
}

// ---------- how to join a cluster ----------
const JOIN = [['mainnet', 'mainnet-beta', 'mainnet'], ['testnet', 'testnet', 'testnet'], ['devnet', 'devnet', 'devnet'], ['community', 'alpenglow-community', 'the community cluster']];
/** Who gives a snapshot of a cluster now, its shred version and entrypoints. `when` goes before the first words, for a text that is read away from the page. */
export function joinLead(d, where, when = '') {
  const of = where.startsWith('the ') ? where : `Solana ${where}`, first = (t) => (when ? `${when}, ${t}` : up(t));
  if (!d.live) return [first(`${of} stands still: nobody can join until it runs again.`)];
  const entry = entriesOf(d), ok = entry.filter(e => e.up !== false).length, best = bestOf(d), n = d.counts?.fresh ?? 0, named = namedCount(d);
  const known = !named || !n ? '' : named.give === named.all ? `, all ${word(named.all)} known validators from the Agave docs among them` : named.give ? `, but only ${word(named.give)} of the ${word(named.all)} known validators from the Agave docs ${named.give === 1 ? 'does' : 'do'}` : '';
  return [
    first(n ? `[[${many(n, 'node')}]] of ${of} ${n === 1 ? 'gives' : 'give'} a fresh snapshot, less than an hour old${known}.` : `no node of ${of} that we asked gives a snapshot less than an hour old.`),
    named && !named.give ? `None of ${n ? 'them is' : 'its nodes is'} among the ${word(named.all)} known validators from the Agave docs, and the example command there asks only those ${word(named.all)}.` : null,
    `The shred version is [[${d.shred_version}]], and ${ok === entry.length ? (ok === 1 ? 'the entrypoint answers' : `all ${word(ok)} entrypoints answer`) : `${ok ? word(ok) : 'none'} of the ${word(entry.length)} entrypoints ${ok > 1 ? 'answer' : 'answers'}`}.`,
    best.full ? `A full snapshot is [[${sizeText(best.full)}]].` : null,
  ].filter(Boolean);
}
/** Whom to name with --known-validator, as a sentence. */
function joinPicks(d) {
  const ids = picksOf(d), from = ids.map(id => d.sources.find(x => x.identity === id));
  return ids.length ? `To take one, name ${ids.length === 1 ? 'this node' : 'these'} with ${code('--known-validator')}: ${list(from.map(x => `${code(x.identity)} in ${x.city}`))}.` : null;
}
function joinPage(data) {
  const all = JOIN.map(([key, cluster, where]) => ({ key, cluster, where, d: data[key] })).filter(x => x.d?.shred_version), main = all.find(x => x.key === 'mainnet');
  if (!main) return null;
  const at = main.d.meta.generated, when = `At ${at.slice(11, 16)} UTC on ${day(at)}`, sized = all.map(x => [x, bestOf(x.d)]).filter(([x, b]) => b.full > 1e9 && x.key !== 'community').sort((a, b) => b[1].full - a[1].full), say = (f) => list(all.map(f));
  const question = { mainnet: 'Where do I get a Solana mainnet snapshot?', testnet: 'Where do I get a testnet snapshot?', devnet: 'Where do I get a devnet snapshot?', community: 'Where do I get a snapshot of the community cluster?' };
  return {
    title: 'Where to get a Solana snapshot', at,
    lead: [
      `A fresh snapshot is given by ${say((x) => `[[${num(x.d.counts.fresh)}]] ${x === main ? `${x.d.counts.fresh === 1 ? 'node' : 'nodes'} of Solana ${x.where}` : `of ${x.where}`}`)} now.`,
      `The shred version is ${say((x) => `[[${x.d.shred_version}]] on ${x.where}`)}.`,
      'A new node needs both, and an entrypoint that answers.',
    ],
    asks: [
      ...all.map(x => [question[x.key], [...joinLead(x.d, x.where, when), joinPicks(x.d)].filter(Boolean)]),
      ['What is a shred version?', ['A number that all nodes of a cluster share.', `A node with another one is ignored, so ${code('--expected-shred-version')} has to be right.`, 'It changes when the cluster is restarted.', 'SONDA reads it from the network every ten minutes.']],
      ['"Unable to find any RPC peers": what is wrong?', [`With ${code('--only-known-rpc')} a node downloads only from the validators named with ${code('--known-validator')}, and it gives up after five minutes if none of them announces an RPC address.`, 'Name one that gives a snapshot now.', `Or leave out ${code('--only-known-rpc')}: then any node may send the snapshot, and its hash still has to match the one your known validators announce.`]],
      ['"Giving up, did not get newer snapshots from the cluster": what is wrong?', ['In three minutes no node offered a snapshot with a hash that your known validators announce.', 'One reason is a known validator that makes no snapshots: then there is nothing to compare with.', 'Name one that does.']],
      ['Can I trust a snapshot from a stranger?', ['Only as far as you trust your known validators: the hash has to match theirs.', 'If you name none, nothing is checked at all.', 'This page shows how many other nodes give the same hash.']],
      ...(sized.length ? [['How large is a Solana snapshot?', [`On ${day(at)} a full snapshot is ${list(sized.map(([x, b]) => `[[${sizeText(b.full)}]] on ${x.where}`))}.`, 'An incremental one, which brings it up to date, is mostly well under 1 GB.', `A node that was off for a few minutes needs neither: with ${code('--no-snapshot-fetch')} it starts from its own.`]]] : []),
      ['How does SONDA know who gives one?', ['Every ten minutes it asks each node that announces an RPC address which snapshot it has.', 'It does not download any, so it cannot tell how fast they are.']],
    ],
    table: {
      name: 'Snapshots, shred versions and entrypoints of every cluster', columns: [['cluster', 'Cluster'], ['shred_version', 'Shred version', String], ['entrypoints', 'Entrypoints that answer'], ['fresh_snapshots', 'Nodes with a fresh snapshot'], ['snapshot_gb', 'Full snapshot', (v) => sizeText(v * 1e9), 'GB'], ['genesis_hash', 'Genesis hash']],
      rows: all.map(x => { const e = entriesOf(x.d), b = bestOf(x.d), answer = e.filter(y => y.up !== false); return { cluster: x.where.replace('the ', ''), shred_version: x.d.shred_version, entrypoints: `${answer.length} of ${e.length}`, answering: answer.map(y => y.at).join(' '), fresh_snapshots: x.d.counts.fresh, snapshot_gb: b.full == null ? null : Number((b.full / 1e9).toPrecision(3)), known_validators: picksOf(x.d).join(' '), genesis_hash: x.d.genesis_hash }; }),
    },
  };
}

// ---------- the location of a validator, SIMD-0674 ----------
const SOLYA = 'HwcVgFSgmfeeF7zGFUBLoVA8Hpx8rtwyfCrJ1npBaSVC';   // the example: our own node
/** The two gates of the proposal: { may, must }, each { feature, state: queue, later, on or null }. */
export function locationGates(u) {
  const all = [['queue', u?.queue], ['later', u?.later], ['on', u?.opened]].flatMap(([state, xs]) => (xs || []).filter(f => f.simds?.includes('0674')).map(feature => ({ feature, state })));
  return { may: all.find(x => !/enforce/i.test(x.feature.title)) || null, must: all.find(x => /enforce/i.test(x.feature.title)) || null };
}
function validatorLocation({ summary: s, cards }) {
  const c = s?.metrics?.validators?.location_check;
  if (!c?.online || !c.proven) return null;
  const { may, must } = locationGates(s.metrics.upgrades), opened = may?.state === 'on', forced = must?.state === 'on', ready = may?.feature.ready_stake_pct, only = c.basis?.databases?.validators, simd = link('SIMD-0674', PROPOSAL);
  const lead = [forced ? `Every Solana validator has to have its location in its vote account since epoch [[${must.feature.epoch}]], as ${simd} says.` : opened ? `Since epoch [[${may.feature.epoch}]] every Solana validator can write its location into its vote account, and later it will have to, as ${simd} says.` : `Soon every Solana validator may have to write its location into its vote account: the proposal, ${simd}, was merged on 23 December 2026.`,
    'The network will only check that the point lies on the surface of the Earth, not that a server stands there.',
    `SONDA checks the server: on ${day(s.timestamp)} it has proven by ping where [[${num(c.proven)}]] of [[${num(c.online)}]] validators run${only ? `, and only [[${num(only)}]] rest on IP databases alone` : ''}.`];
  const rows = readCards(cards).filter(r => r.stake_sol > 0 && ecef(r.lat, r.lon)).sort((a, b) => b.stake_sol - a.stake_sol), example = rows.find(r => r.vote === SOLYA), at = example && ecef(example.lat, example.lon);
  const row = (r) => { const [x, y, z] = ecef(r.lat, r.lon); return { name: cardName(r), vote_account: r.vote, city: r.city, country_code: r.country_code, provider: r.provider, known_by: PROOFS[r.basis]?.[0] ?? null, x, y, z, href: `/validator/?id=${r.vote}` }; };
  return {
    title: 'Registering the location of a Solana validator', lead,
    asks: [
      ['What would my validator register?', ['Three whole numbers, x, y and z: metres from the centre of the Earth, at height zero (ECEF, WGS84). The proposal allows the precision of a city, so the numbers on this page mean the city. If you know the coordinates of your datacenter, use those.', at ? `Solya, for example, runs in ${inPlaceOf(example.city, example.country_code)} and would register x = ${at[0]}, y = ${at[1]}, z = ${at[2]}.` : ''].filter(Boolean), 'what'],
      ['Can a validator register a false place?', ['Yes. The proposal expects that a lie mostly hurts the one who tells it: its turn would come after leaders that are really far away.', 'From outside it can be seen, though. A ping needs about 1 ms for every 100 km there and back, so a node that answers in under 2 ms to probes in Hong Kong does not stand in Amsterdam.'], 'lie'],
      ['When does it start?', [forced ? `It has. Since epoch [[${must.feature.epoch}]] a validator without a location neither votes nor makes blocks.` : opened ? `The first step is done: since epoch [[${may.feature.epoch}]] validators may register.` : may?.state === 'queue' ? `It is in the queue for mainnet, without a date yet. ${goes(may.feature)}` : 'There is no date yet.', ...(forced ? [] : [opened ? 'After the second step they must.' : 'It comes in two steps: first validators may register, later they must.', 'After the second step a validator without a location neither votes nor makes blocks.'])], 'when'],
      ['What do I need for it?', ['The authorized withdrawer of the vote account has to sign, so find out where that key is.', ready == null ? 'And your software has to know the instruction.' : ready < 50 ? `And your software has to know the instruction: so far Firedancer and the clients built on it do, [[${one(ready)}]] of the stake. Agave does not yet.` : `And your software has to know the instruction: [[${one(ready)}]] of the stake runs such software.`], 'need'],
      ['How wrong are IP databases?', ['Mostly right, sometimes by half a continent.', 'In December 2026 one of them put a validator from Chicago in Alaska, 4,600 km away, and one from Newark in the Cayman Islands.', c.corrected ? `In [[${num(c.corrected)}]] cases the ping corrected the database.` : ''].filter(Boolean), 'bases'],
      ['What is it for?', ['So that leaders who are close to each other make blocks one after another.', `In the simulation of the authors the average handover between two leaders takes 17 ms instead of 36. That is a separate proposal, ${link('SIMD-0675', LEADERS)}, still under discussion.`], 'why'],
    ],
    table: rows.length ? { name: 'What the 100 validators with the most stake would register', columns: [C.name, C.city, C.provider, ['known_by', 'Place known by'], ['x', 'x', String], ['y', 'y', String], ['z', 'z', String]], rows: rows.slice(0, 100).map(row), all: rows.map(row) }
      : { name: 'How SONDA knows where validators run', columns: [['known', 'Known'], C.validators, C.share], rows: Object.entries(c.basis || {}).filter(([, x]) => x?.validators).map(([k, x]) => ({ known: (PROOFS[k] || PROOFS.databases)[1], validators: x.validators, stake_pct: x.stake_pct })) },
  };
}

// ---------- which page has what ----------
const NOW = 'current/mainnet-beta/', PAST = 'epochs/mainnet-beta/';
/** path of the page -> the name of its files, what it reads, what it says */
export const WORDS = {
  '/': { file: 'overview', read: { summary: `${NOW}network_summary` }, say: overview },
  '/datacenters/': { file: 'datacenters', read: { summary: `${NOW}network_summary`, trends: `${PAST}trends`, cards: `${NOW}cards` }, say: datacenters },
  '/validators/': { file: 'validators', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: validators },
  '/where/': { file: 'where', read: { outages: `${PAST}outages`, summary: `${NOW}network_summary` }, say: where },
  '/history/': { file: 'history', read: { trends: `${PAST}trends`, moves: `${PAST}moves` }, say: history },
  '/endpoints/': { file: 'endpoints', read: { infra: `${NOW}infrastructure`, endpoints: `${PAST}endpoints`, summary: `${NOW}network_summary` }, say: endpoints },
  '/jito-stake-pool/': { file: 'jito-stake-pool', read: { jito: `${NOW}jito` }, say: jito },
  ...Object.fromEntries(PLACES.map(cc => [placePath(cc), { file: placePath(cc).slice(1, -1), read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: inPlace(cc) }])),
  '/decentralization/': { file: 'decentralization', read: { summary: `${NOW}network_summary`, trends: `${PAST}trends` }, say: decentralization },
  '/clients/': { file: 'clients', read: { trends: `${PAST}trends` }, say: clientsPage },
  '/missed-votes/': { file: 'missed-votes', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: missedVotes },
  '/staking-rewards/': { file: 'staking-rewards', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: stakingRewards },
  '/jagpool/': { file: 'jagpool', read: { jag: `${NOW}jagpool` }, say: jagPool },
  '/upgrades/': { file: 'upgrades', read: { summary: `${NOW}network_summary`, releases: `${PAST}releases` }, say: upgradesPage },
  '/validator-location/': { file: 'validator-location', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: validatorLocation },
  '/inflation-cut/': { file: 'inflation-cut', read: { summary: `${NOW}network_summary`, releases: `${PAST}releases` }, say: inflationCut },
  '/join/': { file: 'join', read: Object.fromEntries(JOIN.map(([key, cluster]) => [key, joinFile(cluster)])), say: joinPage },
  '/post-quantum/': { file: 'post-quantum', read: { summary: `${NOW}network_summary`, community: 'current/alpenglow-community/network_summary', releases: `${PAST}releases` }, say: postQuantum },
};

/** The words of a page with its address, the time of the data and its epoch; null when there is nothing to say. */
export function wordsOf(path, data) {
  const page = WORDS[path], w = page?.say(data);
  if (!w) return null;
  return { ...w, file: page.file, page: `${SITE}${path}`, at: new Date(w.at ?? data.summary?.timestamp).toISOString(), epoch: w.epoch ?? data.summary?.epoch ?? null };
}
