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
import { ABOUT } from '../data/about.js';
import { COMPARED, comparedText, foundationText } from '../data/compared.js';
import { DOCS, ENDS, RESTART } from '../data/lost-votes.js';
import { couples, pairsOf, partnersOf, partOfLost, withHub } from './pairs.js';
import { PLACES } from '../data/places.js';
import { CALENDARS, comingUp, linksOf } from './calendar.js';
import { cardName, pctShort, readCards, shortKey, townOf } from './cards.js';
import { fromCard, quarters, usualCommission } from './compare.js';
import { codeOf, CODES, codeShare, stacked } from './clients.js';
import { ecef, LEADERS, PROOFS, proofRows, PROPOSAL } from './ecef.js';
import { continentName, continentOf, countryName, inSentence, placePath, townName } from './countries.js';
import { STOPS as MAINNET_STOPS } from '../data/mainnet-outages.js';
import { epochAt, failureOf, halfYears, kmBetween, placeOfMiddle, STOPS } from './decentralization.js';
import { priceOf, usdText } from './earnings.js';
import { PRICES_READ, SERVER_PRICES } from '../data/server-prices.js';
import { endpointName, endpointRows } from './endpoint-rows.js';
import { capPct, changeText, epochSeconds, fateOf, pct as jitoPct, turnsOf, verdictOf } from './jito.js';
import { change, minutesText, placeRows, rowsAfter, SAME_VOTES } from './decisions.js';
import { dayOf, departuresOf } from './departures.js';
import { sharesThen, timesOf } from './history.js';
import { JAG_GROUPS, jagFromFile, partName, proofOf, provenOf, RECORD_FROM } from './jagpool.js';
import { bestOf, entriesOf, joinFile, namedCount, picksOf, sizeText } from './join.js';
import { foretold, outageOf, planOf } from './maintenance.js';
import { plainTitle } from './notices.js';
import { ENOUGH, STEADY, togetherIn, YEARS } from './place-limits.js';
import { paceOf } from './pace.js';
import { order } from './plain.js';
import { clientLines, joinClients, joinLines, pastLines } from './past-lines.js';
import { spanText } from './status.js';
import { byPlace, lastYear, LINE_SOL, yearsLater } from './survival.js';
import { steep, weekEvents, weekOf } from './week.js';
import { countedByVotes, LATE, limitsOf, METRICS_DOCS, notYet, oldLimit, versionsOf, votesShare } from './sfdp.js';
import { LISTED } from '../data/metrics-listed.js';
import { closest, closestSays } from './closest.js';
import { fewestOf } from './what-if.js';
import { behind, FAMILY, findFeature, INFLATION, inflationAt, plainOf, simdText, stepsOf, storagePrice, tokenAccountText, USUAL, versionOf, yearsToFloor } from './upgrades.js';

const SITE = 'https://sonda.network';
// by hand and not by Intl: a function of Cloudflare has ten milliseconds, and Intl takes most of them the first time
const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const one = (v) => (v > 0 && v < 0.05 ? 'less than 0.1%' : `${v.toFixed(1)}%`);
const sol = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M SOL` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K SOL` : `${Math.round(v)} SOL`);
const points = (v) => (Math.abs(v) < 0.05 ? '0' : `${v > 0 ? '+' : '-'}${Math.abs(v).toFixed(1)}`);
const signed1 = (v, digits = 1) => `${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.abs(v).toFixed(digits)}`;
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
const coefficient40 = (s) => s.metrics.validators.decentralization?.current?.superminority_validator_40?.value ?? null;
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
    `${inPlaceOf(up(inSentence(countries[0][0])), countries[0][0])} holds [[${one(countries[0][1])}]] of it and ${inPlaceOf(inSentence(countries[1][0]), countries[1][0])} [[${one(countries[1][1])}]].`,
    `One city, ${cityLink(city[0])}, has [[${one(city[1])}]], and one hosting provider, ${hostName(provider[0])}, has [[${one(provider[1])}]].`];
  // what people ask most, each with its figure and the page that says more
  const n = coefficient(s, 'validator'), p = coefficient(s, 'provider'), c = coefficient(s, 'city'), then = past?.validators?.[0], w = s.metrics.rewards, u = s.metrics.upgrades, cut = findFeature(u, INFLATION.simd), tx = s.metrics.post_quantum?.features?.tx_v2, asks = [];
  asks.push(['How many validators does Solana have?', [`[[${num(v.total)}]] on ${day(s.timestamp)}.`, then ? `In ${monthYear(past.dates[0])} there were [[${num(then)}]].` : null, `The ${link('list of validators', '/validators/')} has all of them, with their place, fees and results.`]]);
  if (n && p && c) asks.push(['How decentralized is Solana?', [`[[${num(n)}]] validators together hold a third of the stake.`, `So ${p === 1 ? `does one hosting provider, ${provider[0]}` : `do [[${word(p)}]] hosting providers`}, and so ${c === 1 ? `does [[one]] city, ${cityName(city[0])}` : `do [[${word(c)}]] cities`}.`, `SONDA shows ${link('how it has changed since May 2024', '/decentralization/')}.`]]);
  asks.push(['What if a hosting provider fails?', [`Without ${provider[0]} [[${one(provider[1])}]] of the stake would go silent: ${{ ok: 'Solana would go on as before', slow: 'finality would get slower, and Solana would not stop', stop: 'new blocks would stop becoming final' }[failureOf(provider[1])]}.`, `${link('Switch off any host, city or country', '/what-if/')} and see what is left.`]]);
  asks.push(['Has Solana ever stopped?', [`Yes, [[${num(MAINNET_STOPS.length)}]] times since the launch in 2020, and the last time on ${day(Date.parse(MAINNET_STOPS[0].from))}: that is [[${num((Date.parse(s.timestamp) - Date.parse(MAINNET_STOPS[0].to || MAINNET_STOPS[0].from)) / 86400000)}]] days ago.`, `SONDA keeps ${link('every stop with its length and its cause', '/outages/')}.`]]);
  if (w?.median_apy_pct != null) asks.push(['What do Solana stakers really get?', [`Of every 100 SOL its stake could earn, the validator in the middle passes on [[${w.median_kept_pct.toFixed(1)}]]: that makes [[${w.median_apy_pct.toFixed(2)}%]] a year.`, `There is ${link('a calculator with the result of every validator', '/staking-rewards/')}.`]]);
  const e = s.metrics.earnings, need = (pct) => e?.needed?.find(x => x.commission_pct === pct)?.stake_sol;
  if (need(0) && need(5)) asks.push(['How much stake does a validator need?', [`About [[${num(Math.round(need(0) / 1000) * 1000)} SOL]] without a commission and [[${num(Math.round(need(5) / 1000) * 1000)}]] with one of 5% to earn the ${e.ticket_sol} SOL that Solana charges it for every epoch.`, `SONDA shows ${link('what an epoch brings', '/validator-earnings/')}.`]]);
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
  const lead = [`On ${day(s.timestamp)} five of [[${num(hosts)}]] hosting providers hold [[${one(five.reduce((a, [, p]) => a + p, 0))}]] of Solana's stake: ${list(five.map(([n, p]) => `${hostName(n)} [[${one(p)}]]`))}.`];
  // a change is told with the shares as they are shown, one digit after the point
  const moved = then ? [...new Set([...all.map(([n]) => n), ...Object.keys(trends.by.provider).filter(known)])].map(n => [n, (v.stake_by_provider[n] || 0) - then.of(n)]).sort((a, b) => b[1] - a[1]) : [];
  if (moved.length && moved[0][1] >= 0.05 && moved[moved.length - 1][1] <= -0.05) lead.push(`In 30 days ${hostName(moved[0][0])} gained [[${Math.abs(moved[0][1]).toFixed(1)}]] points and ${hostName(moved[moved.length - 1][0])} lost [[${Math.abs(moved[moved.length - 1][1]).toFixed(1)}]].`);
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
    ...(middle == null ? [] : [`The median commission is [[${pctShort(middle)}]] of rewards, and [[${num(free)}]] take none.`])];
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
  // a validator shares its provider or its country: the same for everybody at one provider here
  const risk = [...new Map(mine.filter(r => r.shared_fate_pct != null && r.provider).map(r => [r.provider, r.shared_fate_pct]))].sort((a, b) => a[1] - b[1]), low = risk[0], high = risk[risk.length - 1], usual = v.decentralization?.shared_fate?.pct, land = ['HK', 'MO', 'TW'].includes(cc) ? 'place' : 'country', asks = [];
  if (hosts.length > 2) asks.push([`Who hosts Solana validators in ${here}?`, [`${up(word(hosts.length))} providers. The largest are ${list(hosts.slice(0, 3).map(([h, x], i) => `${hostName(h)} ([[${part(x)}]]${i ? '' : ` of the stake in ${here}`})`))}.`], 'hosts']);
  if (low) asks.push([`How much does a validator in ${here} share with others?`, [high[1] - low[1] >= 0.2
    ? `At ${hostName(low[0])} it shares its provider or its ${land} with [[${one(low[1])}]] of all Solana stake, the least in ${here}. At ${hostName(high[0])} it is [[${one(high[1])}]], the most.`
    : `It shares its provider or its ${land} with [[${one(high[1])}]] of all Solana stake.`, ...(usual ? [`For the average staked SOL it is ${one(usual)}. The less is shared, the less one failure takes down.`] : [])]]);
  return {
    title: `Solana validators in ${here}`, about: `${one(pct)} of all stake: who runs there, who hosts them and where a new node would fit.`, lead, asks,
    table: { name: `Validators in ${here} by stake`, columns: VALIDATOR_COLUMNS.filter(c => c[0] !== 'city' || towns.length > 1), rows: mine.slice(0, 100).map(validatorRow), ...(mine.length > 100 ? { all: mine.map(validatorRow) } : {}) },
  };
};

// ---------- where to run ----------
/** The first lines of /where/: how different places are, how many there are and how many are good at everything. average: shared risk of the network. */
export function placesLead(places, average) {
  const enough = places.filter(p => p.watched >= ENOUGH), told = enough.filter(p => p.shared_fate_pct != null && p.validators >= ENOUGH && known(p.provider) && p.city).sort((a, b) => a.shared_fate_pct - b.shared_fate_pct);
  const best = enough.filter(p => p.shared_fate_pct != null && average != null && p.shared_fate_pct < average && p.offline_90d_min != null && p.offline_90d_min <= STEADY && togetherIn(p)?.events === 0), out = [];
  const at = (p) => `${hostName(p.provider)} in ${inPlaceOf(cityName(p.city), p.country_code)}`;
  if (told.length > 5) {
    const most = told[told.length - 1];
    out.push(`A validator at ${at(most)} shares its provider or its country with [[${one(most.shared_fate_pct)}]] of all Solana stake, one at ${at(told[0])} with [[${one(told[0].shared_fate_pct)}]].`);
  }
  out.push(`Of [[${num(enough.length)}]] places with enough validators to compare, [[${num(best.length)}]] pass every check.`);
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
/** early: src/data/past-2021.json, what the public records of those years say. */
function yearsBefore(early) {
  if (!early?.hetzner) return null;
  const { start: a, amazon, hetzner: h } = early, out = [`In ${monthYear(a.date)} there were [[${num(a.validators)}]] validators.`];
  if (amazon.third_from) out.push(`Amazon alone held more than a third of the stake from ${monthYear(amazon.third_from)} to ${monthYear(amazon.third_to)}, [[${one(amazon.most_pct)}]] at most.`);
  out.push(`In ${monthYear(h.date)} the largest provider was Hetzner, with [[${one(h.stake_pct)}]] of the stake and [[${num(h.validators)}]] of [[${num(h.network)}]] validators. On 2 November it cut off its Solana servers: an epoch later [[${one(h.after_pct)}]] of the stake was there, and Solana had not stopped.`);
  out.push(a.country[0] === h.country[0] ? `The largest country was ${inSentence(a.country[0])} both times, with [[${one(a.country[1])}]] and [[${one(h.country[1])}]].` : `The largest country was ${inSentence(a.country[0])} in ${monthYear(a.date)}, with [[${one(a.country[1])}]], and ${inSentence(h.country[0])} in ${monthYear(h.date)}, with [[${one(h.country[1])}]].`);
  out.push(`The ${link('chart since May 2021', '/history/?days=2021')} is made from public records of the Solana Foundation and Marinade Finance.`);
  return out;
}
/** months: src/data/past-months.json, one epoch of every month before our own snapshots. */
function history({ trends: t, moves, months: m, early }) {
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
  // the whole way since 2021 in four sentences; what has changed since May 2024 is then a question of its own
  const long = early?.hetzner && early.start?.provider ? [] : null;
  if (long) {
    const { start: z, hetzner: h } = early, top = (x, key) => [...x].sort((p, q) => q[key] - p[key])[0], p1 = top(provider, 'now'), c1 = top(country, 'now'), c0 = top(country, 'was');
    long.push(`${up(hostName(z.provider[0]))} hosted [[${one(z.provider[1])}]] of Solana's stake in ${monthYear(z.date)}, Hetzner [[${one(h.stake_pct)}]] in ${monthYear(h.date)}, ${hostName(p1.k)} has [[${one(p1.now)}]] today.`);
    long.push(c0.k === c1.k ? `By country ${inPlaceOf(inSentence(c1.k), c1.k)} leads with [[${one(c1.now)}]].` : `In ${monthYear(dates[0])} ${inPlaceOf(inSentence(c0.k), c0.k)} led with [[${one(c0.was)}]], now ${inPlaceOf(inSentence(c1.k), c1.k)} does with [[${one(c1.now)}]].`);
  }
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
    title: 'How Solana stake has moved', at: t.meta?.updated || b, epoch: t.meta?.to_epoch, lead: long || lead, asks: [['Is Solana getting more or less decentralized?', says], [`What has changed since ${since}?`, long ? lead : []], ['Where was the stake of Solana in 2021 and 2022?', yearsBefore(early) || []]].filter(([, x]) => x.length),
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
  const every = fine && main.every(g => groups[g][0] === groups[g][1]);
  lead.push(every ? `At ${clock(at)} on ${day(at)} all ${list([...main.map(g => `[[${groups[g][1]}]] ${PLURAL[g][groups[g][1] === 1 ? 0 : 1]}`), `${entry[1]} mainnet entrypoints`, 'the public RPC'])} answered.`
    : `At ${clock(at)} on ${day(at)} ${list(main.map(say))} we can check answered${fine ? `, and so did the ${entry[1]} mainnet entrypoints and the public RPC` : ''}.`);
  if (!fine && entry[1]) lead.push(`Of the mainnet entrypoints ${entry[0]} of ${entry[1]} answered, and the public RPC ${rpc[0] ? 'did too' : 'did not'}.`);
  const engines = rows.filter(r => r.group === 'jito/block-engine' && r.past?.up_90d_pct != null), worst = engines.length ? Math.min(...engines.map(r => r.past.up_90d_pct)) : null;
  if (worst != null) lead.push(`Over 90 days every Jito block engine was up at least [[${worst >= 100 ? '100' : (Math.floor(worst * 100) / 100).toFixed(2)}%]] of the time.`);
  const part = (v) => (v >= 100 ? '100%' : `${Math.min(99.99, v).toFixed(2)}%`);
  return {
    title: 'Jito, BAM and Solana RPC endpoints', at, epoch: s?.epoch, lead, asks: [],
    about: down.length ? `Not answering now: ${list(down.slice(0, 3).map(r => `${endpointName(r)} ${spot(r)}`.trim()))}${down.length > 3 ? ` and ${num(down.length - 3)} more` : ''}. Below, every region day by day.` : 'All of them answer now. Below, every region day by day for 90 days.',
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
  const over = at < Date.now(), p = d.proof, t = d.tried, epochAt = (e) => at + (e - d.scoring_epoch) * epochSeconds(d) * 1000;
  const lead = [`The Jito stake pool ${over ? 'was to score' : 'scores'} Solana validators again in ${when}, and ${over ? 'to keep' : 'keeps'} [[${num(d.places)}]].`,
    `Of the [[${num(d.shares_now)}]] with a place now, [[${num(f.keep)}]] stay and [[${num(f.lose)}]] lose it if nobody changes anything${f.come ? `, and ${word(f.come)} ${f.come === 1 ? 'comes' : 'come'} in` : ''}.`];
  if (p?.compared) lead.push(`On the last scoring ${p.match_pct >= 100 ? `all ${num(p.compared)}` : `${p.match_pct}% of ${num(p.compared)}`} scores came out the same.`);
  const line = over ? 'See who stays, who drops out and what would change it.' : `The next scoring is on ${day(Math.round(at / 1800000) * 1800000, false)}, ${about}. See who stays and what would change it.`;
  const half = k.votes_ratio_min_pct === 50 ? 'less than half' : `less than ${jitoPct(k.votes_ratio_min_pct)}`;
  const choose = ['Once in ten epochs a program on the chain, the steward, scores every validator in the pool.',
    `It drops those that in the last ${k.window_epochs} epochs took more than ${jitoPct(k.commission_max)} commission or more than ${jitoPct(k.mev_commission_max)} of MEV, or earned ${half} of the possible vote rewards in some epoch, and those that ran BAM in fewer than ${k.bam_epochs_min} of the last ${k.bam_window} epochs.`,
    `The rest are put in order: lower commission first, then lower average commission on MEV, then the older validator. The first ${num(d.places)} get an equal share.`];
  const change = [`The pool looks at the highest commission of the last ${k.window_epochs} epochs, so a cut helps only a month later. For MEV it takes the average of ${k.window_epochs} epochs, so a cut helps from the next epoch.`,
    'Find your validator above: if it has no place, SONDA shows the smallest change that gets one and the scoring at which it works.'];
  // the stake goes in turns: from the file (analyzer 3.30.0), before that as it was counted on 27 December 2026
  const L = d.leaving, turns = L?.cycles || [], each = L ? turnsOf(d).slice(0, Math.max(1, turns.length - 1)) : [], [least, most] = [Math.min(...each), Math.max(...each)], end = turns.at(-1)?.gone_at;
  const lost = L ? d.rows.filter(x => x.has_share && !x.place) : [], fate = (k, one, more) => { const n = lost.filter(x => fateOf(x, d) === k).length; return n ? [`[[${num(n)}]] ${n === 1 ? one : more}`] : []; };
  const fates = [...fate('back', 'wins it back in time', 'win it back in time'), ...fate('goes', 'loses the stake', 'lose the stake'), ...fate('none', 'has almost none to lose', 'have almost none to lose'), ...fate('stays', 'keeps what holders of JitoSOL direct to it', 'keep what holders of JitoSOL direct to them')];
  const leave = ['Not all at once.', `After every scoring, once in ten epochs, the program takes stake back from the validators without a place, the lowest scores first, and at most ${jitoPct(capPct(d))} of what it spreads itself, about [[${num(L?.cap_sol ? Math.round(L.cap_sol / 1000) * 1000 : 253000)} SOL]] ${L?.cap_sol ? 'now' : 'on 27 December 2026'}.`,
    ...(L && !turns.length ? ['By the figures of today it has nothing to take back.'] : [`That is ${L ? (least === most ? many(least, 'validator') : `${least} ${most - least === 1 ? 'or' : 'to'} ${most} validators`) : '12 to 16 validators'} each time, so by the figures of ${L ? 'today' : 'that day'} it takes [[${word(L ? turns.length : 5)}]] ${L && turns.length === 1 ? 'scoring' : 'scorings'}, until ${L ? `about ${day(end * 1000, false)}` : 'the middle of February'}.`]),
    `A validator just below the line keeps its stake until its turn comes, and a place won back before that saves it.`, ...(turns.length && fates.length > 1 ? [`Of the [[${num(lost.length)}]] that lose their place by the same figures, ${list(fates)}.`] : [])];
  const mev = (x) => x?.last_place?.mev_commission_avg, cost = [], place = d.place_sol;
  if (first && mev(first) != null) cost.push(`At a ${jitoPct(f.last_place.commission_max)} commission the last place went to an average commission on MEV of [[${jitoPct(mev(first))}]] on ${day(epochAt(first.epoch), false)}.`);
  cost.push(`At the next scoring, on ${day(at, false)}, it will be about [[${jitoPct(mev(f))}]]${free && mev(f) > 0 ? `, and by ${day(epochAt(free.epoch), false)} about [[0%]]` : ''} if everybody stays as they are.`);
  const cuts = past.reduce((a, x) => a + (x.mev_cuts || 0), 0);
  if (cuts) cost.push(`In the last ${many(past.length, 'epoch')} validators of the pool lowered theirs [[${many(cuts, 'time')}]].`);
  const worth = place?.now && place?.next ? [`One place brings about [[${num(Math.round(place.now / 100) * 100)} SOL]] of stake now and about [[${num(Math.round(place.next / 100) * 100)} SOL]] when there are ${num(d.places)} of them.`] : [];
  const sure = t?.of ? [`The same forecast, made ${many(t.epochs_ahead, 'epoch')} before the last scoring, had [[${num(t.right)} of ${num(t.of)}]] places right.`] : [];
  return { about: line, lead, choose, change, leave, cost, worth, sure };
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
    title: 'Who keeps a place in the Jito stake pool', at: d.checked * 1000, epoch: d.epoch, about: t.about, lead: t.lead, texts: t,
    asks: [['How does the Jito stake pool choose validators?', t.choose], ['What can I still change?', t.change], ['When does the stake leave?', t.leave], ['What does the last place cost?', [...t.cost, ...t.worth], 'cost']],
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
    title: 'Validators of JagPool', about: `Where its ${num(n)} validators stand${sure === n ? ', proven by ping,' : ''} and how they rank in ${groups.length === 1 ? 'their group' : `their ${word(groups.length)} groups`}.`, at: d.at, epoch: jag.meta?.epoch ?? null,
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
  const pct2 = (v) => `${v.toFixed(2)}%`, on = findFeature(s.metrics.upgrades, INFLATION.simd)?.state === 'on', none = w.keep_everything, ahead = s.metrics.commission_ahead, next = ahead && rows[0].commission_next_pct !== undefined;
  const row = (r) => ({ name: cardName(r), vote_account: r.vote, stake_sol: Math.round(r.stake_sol), commission_pct: r.commission_pct, reached_stakers_pct: r.kept_pct, a_year_pct: r.apy_pct, ...(next ? { commission_next_pct: r.commission_next_pct, commission_next_from_epoch: r.commission_from_epoch } : {}), href: `/validator/?id=${r.vote}` });
  return {
    title: 'What do Solana stakers really get?',
    about: `${pct2(w.median_apy_pct)} a year at the validator in the middle, ${pct2(w.possible_apy_pct)} at most, over the last ${w.epochs} epochs.`,
    lead: [`Measured over the last ${w.epochs} epochs, about ${num(w.epochs * w.epoch_days)} days.`, `A validator that takes no commission and misses nothing paid [[${pct2(w.possible_apy_pct)}]] a year.`, `With the one in the middle, [[${w.median_kept_pct.toFixed(1)}]] of every 100 SOL its stake could earn reached the stakers.`],
    asks: [
      ['How much does MEV add?', ['Very little: in December 2026 it gave stakers less than 0.1% a year.', 'The commission on MEV hardly changes what a staker gets, the commission on rewards does.'], 'mev'],
      ...(none?.validators ? [['Why do some validators pay nothing?', [`[[${num(none.validators)}]] validators with [[${one(none.stake_pct)}]] of the stake keep everything.`, 'Most are exchanges and private nodes: they stake their own SOL or pay their clients in another way.'], 'nothing']] : []),
      ...(ahead ? [['What if my validator raises its commission?', [`You have time. The rewards of an epoch are paid by the commission that stood when the epoch before it began, so a raise costs you nothing for at least one full epoch${w.epoch_days >= 1 ? ', more than a day' : ''}.`, 'SONDA shows a raise within a minute and says which epoch pays it first.', ahead.raises?.validators ? `[[${num(ahead.raises.validators)}]] ${ahead.raises.validators === 1 ? 'raise is' : 'raises are'} on the way now, with [[${one(ahead.raises.stake_pct)}]] of the stake.` : 'No raise is waiting right now.'], 'raise']] : []),
      ['Will it stay like this?', [on ? `No. The rewards come from new SOL, and its rate falls by ${INFLATION.next}% a year now.` : `No. The rewards come from new SOL, and its rate falls by ${INFLATION.was}% a year now and by ${INFLATION.next}% once ${link('the faster inflation cut', '/inflation-cut/')} is on.`, 'These figures are the past and not a promise.'], 'later'],
    ],
    table: { name: 'The 100 validators with the most stake', columns: [C.name, C.stake, ['commission_pct', 'Commission now', pctShort], ['reached_stakers_pct', 'Of the possible reward reached the stakers', (v) => `${v.toFixed(1)}%`], ['a_year_pct', 'A year', pct2]], rows: rows.slice(0, 100).map(row), all: rows.map(row) },
  };
}

// ---------- missed votes ----------
/**
 * What the Foundation's program asks of the votes from January on, and how many of its validators had them in the last epoch that is
 * over, in sentences: by the figure of the collector once it is made from votes, else by our own count of every vote.
 */
function programVotes(s, file, cards) {
  const p = s.metrics.sfdp, L = limitsOf(p), at = (k) => file?.fields?.indexOf(k) ?? -1, last = s.metrics.votes?.previous, own = countedByVotes(file?.fields || []) ? null : at('vote') >= 0 && last?.watched_pct >= 95 ? new Map(readCards(cards).map(r => [r.vote, r.missed_votes_pct])) : new Map();
  const had = (r) => { if (!own) return r[at('votes_pct')]; const missed = own.get(r[at('vote')]); return missed == null ? null : 100 - missed; };
  const all = at('votes_count') < 0 ? [] : file.rows.filter(r => r[at('votes_count')]).map(had).filter(v => v != null), few = all.filter(v => v < L.votes_pct).length, low = all.length && votesShare(Math.min(...all), L.votes_pct), epoch = own ? last.epoch : p?.votes_epoch;
  return [`${Date.parse(s.timestamp) < Date.parse(L.votes_from) ? 'From' : 'Since'} ${day(Date.parse(L.votes_from))} the Solana Foundation wants at least [[${L.votes_pct}%]] of the cluster median from every validator in ${link('its program', '/sfdp/')} with ${num(L.votes_from_sol)} SOL or more.`,
    ...(low && epoch ? [few ? `In epoch ${epoch}, [[${num(few)}]] of [[${num(all.length)}]] had fewer, the lowest [[${low}]].` : `In epoch ${epoch} all [[${num(all.length)}]] of them passed, the lowest with [[${low}]].`] : []),
    ...(mayMiss(s) ? [`For a validator that otherwise misses nothing, ${100 - L.votes_pct}% is about [[${mayMiss(s)}]] minutes offline in an epoch.`] : [])];
}
function missedVotes({ summary: s, cards, sfdp }) {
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
      ['Where do the votes of a healthy validator get lost?', ['Mostly between two servers that do not hear each other: when one of them is the leader, its blocks have no vote of the other, although everybody else has them.', `SONDA ${link('names those pairs', '/who-hears-whom/')} and says what an operator should look at.`]],
      ...(out ? [['Who does not vote at all?', [`[[${num(out)}]] validators are outside the voting set of this epoch: when it was formed, they had no 0.8 SOL for the epoch ticket or no BLS key.`, 'They cannot vote, so they are not counted here.'], 'out']] : []),
      ['How many votes does the Foundation\'s program ask for?', programVotes(s, sfdp, cards), 'program'],
    ],
    table: { name: 'Missed votes of the 100 validators with the most stake', columns: [C.name, C.city, C.provider, C.stake, ['missed_votes_pct', `Missed in epoch ${e.epoch}`, (v) => pctShort(v, v < 0.1 ? 3 : 2)]], rows: rows.slice(0, 100).map(row), all: rows.map(row) },
  };
}

// ---------- who does not hear whom ----------
function whoHears({ summary: s, cards, unheard }) {
  const e = pairsOf(unheard), rows = readCards(cards), card = new Map(rows.map(r => [r.vote, r]));
  if (!e || !rows.length) return null;
  const list2 = couples(e.pairs), share = new Map(), at = (v) => card.get(v), town = (v) => (at(v) ? `${townOf(at(v))}|${at(v).country_code}` : ''), when = `${e.full ? 'In epoch' : 'So far in epoch'} [[${e.epoch}]],`;
  for (const p of e.pairs) share.set(p.validator, (share.get(p.validator) || 0) + ((at(p.leader)?.stake_pct || 0) * p.lost) / (p.of || 1));
  const losses = [...share.values()].filter(Boolean).sort((a, b) => a - b), middle = losses[Math.floor(losses.length / 2)], near = list2.filter(x => town(x.a) && town(x.a) === town(x.b)).length, far = list2.filter(x => at(x.a) && at(x.b) && at(x.a).country_code !== at(x.b).country_code).length;
  const hub = withHub(list2, partnersOf(e.pairs)), got = e.left_out_pct == null ? null : 100 - e.left_out_pct, cost = e.cost_sol >= 0.5 ? num(e.cost_sol) : null, part = partOfLost(e, (v) => at(v)?.stake_pct), dear = list2[0]?.cost_sol, small = (v) => pctShort(v, v < 0.95 ? 2 : 1);
  const lead = list2.length ? [`${when} [[${num(list2.length)}]] ${list2.length === 1 ? 'pair' : 'pairs'} of Solana validators did not hear each other: when one of the two was the leader, the votes of the other were missing in its blocks, and nobody is paid for such a vote.`, 'Operators call it a vote blackhole.', ...(cost ? [`Together they lose about [[${cost} SOL]] in every epoch that way.`] : [])]
    : [`${when} every leader had the votes of all validators in its blocks.`];
  const side = (v) => ({ name: at(v) ? cardName(at(v)) : null, vote_account: v, city: at(v) ? townOf(at(v)) || null : null, provider: at(v)?.provider || null });
  const row = (p) => { const l = side(p.leader), v = side(p.validator); return { leader: l.name || p.leader, leader_vote_account: p.leader, leader_place: [l.city, l.provider].filter(Boolean).join(', ') || null, validator: v.name || p.validator, validator_vote_account: p.validator, validator_place: [v.city, v.provider].filter(Boolean).join(', ') || null, votes_lost: p.lost, votes_of: p.of, ...(p.since_epoch != null ? { since_epoch: p.since_epoch, since_is_exact: p.since_exact !== false } : {}), ...(p.cost_sol != null ? { cost_sol: p.cost_sol } : {}), href: `/validator/?id=${p.validator}` }; };
  return {
    title: 'Solana validators that do not hear each other', lead,
    asks: [
      ['Why does a validator that is online lose votes?', ['A vote counts only if one leader, the one eight slots later, puts it into its block, and votes travel straight from server to server.', 'When that leader never hears from a validator, its votes are missing in all of its blocks, even if everybody else has them.', ...(part && part >= 0.5 ? [part >= 0.96 ? `Nearly all votes that were lost on the way in epoch ${e.epoch} were lost between these pairs.` : `Of all votes that were lost on the way in epoch ${e.epoch}, [[${Math.round(100 * part)}]] in 100 were lost between these pairs.`] : [])]],
      ...(list2.length ? [['What does it cost?', ['Both sides lose, because a vote is paid twice: to the validator that sends it and to the leader that puts it into its block.', ...(middle ? [`In the middle a validator on this page loses [[${small(middle)}]] of its votes: little money, but enough to slip down in the ranks of stake pools.`] : []), ...(dear >= 1 ? [`The most expensive pair loses about [[${num(dear)} SOL]] in every epoch.`] : [])]]] : []),
      ...(list2.length > 4 ? [['Is it the distance?', [`Hardly. [[${num(near)}]] of the ${num(list2.length)} pairs stand in the same city${far ? `, [[${num(far)}]] in two countries` : ''}.`, 'A server that is far away is heard a little later, and on an ordinary day that is early enough. Those on this page are not heard at all.']]] : []),
      ['How does SONDA know who does not hear whom?', ['From the chain alone. A leader is paid as much for every vote in its block as the validator that sent it, and the vote of each validator has a price of its own.', 'So the income of a leader tells which votes its blocks did not have, to the lamport.', ...(e.complete_pct != null && got ? [`[[${pctShort(e.complete_pct)}]] of the leader turns had every single vote; of all votes, counted by stake, [[${got.toFixed(2)}%]] got into a block.`] : []), `The signatures in the blocks say the same: all 53 cases that SONDA had found in the first 95 minutes of epoch 1125 were in the records of ${link('vx.tools', 'https://vx.tools')} too.`]],
      ['Which of the two has to change something?', [hub >= list2.length / 2 && list2.length > 4 ? `The chain does not say, but the list often does. In [[${num(hub)}]] of the ${num(list2.length)} pairs one of the two has the same trouble with two more servers at least, so that one should look first.` : 'The chain does not say.', 'Usually something between the two addresses is closed, and only for this pair: a rule of a firewall, a datacenter that does not pass traffic between its own servers, a route, or an old address after a move.', `Both operators should look, first of all at ${link('the ports a validator needs', DOCS)}.`]],
      [RESTART[0], [RESTART[1].replace(/(\d+) (times|of)/g, '[[$1]] $2')]],
      ['Where do these pairs come from?', [`Mostly from nothing that can be seen from outside. In [[${ENDS.began.nothing_seen}]] of ${ENDS.began.all} cases neither of the two had moved, restarted or been offline when it began.`, 'That leaves a firewall, a route or something inside one of the two nodes.'], 'began'],
      ['Does it go away by itself?', [`Sometimes. Of ${ENDS.ended.all} cases that ended, [[${ENDS.ended.nothing_seen}]] ended while nothing could be seen from outside.`, 'It can take weeks, though. When Alpenglow started, on 21 October 2026, Solya, a validator in Hong Kong, and seven others did not hear each other. Two days later one of the seven was left. That lasted for three weeks and cost Solya more than 7,000 votes. On 12 November it ended within minutes for all five validators that the other one had not heard, so the reason was on that side.'], 'ends'],
      ['How many votes does each validator miss in all?', [`That is on another page: ${link('missed votes', '/missed-votes/')}, for whatever reason.`]],
    ],
    table: list2.length ? { name: 'Leaders and the validators that they do not hear', columns: [['leader', 'Leader'], ['leader_place', 'Where'], ['validator', 'Does not hear'], ['validator_place', 'Where'], ['votes_lost', 'Votes lost', num], ['votes_of', 'Of', num], ...(e.pairs[0]?.since_epoch != null ? [['since_epoch', 'Since epoch', String]] : []), ...(e.pairs[0]?.cost_sol != null ? [['cost_sol', 'SOL an epoch', (v) => v.toFixed(2)]] : [])], rows: e.pairs.slice(0, 100).map(row), all: e.pairs.map(row) } : null,
  };
}

// ---------- the next upgrades ----------
/** When the epoch of the snapshot ends, by the usual time of a slot; null when it is not known. */
export function epochEnd(s) {
  const c = s?.metrics?.chain || {}, ms = c.slot_time_ms_typical || c.slot_time_ms;
  return ms && s.epoch_completed_percent != null ? Date.parse(s.timestamp) + (1 - s.epoch_completed_percent / 100) * 432000 * ms : null;
}
/** When an epoch begins, at the pace of the network now; null for one that has begun. */
export function epochStart(s, epoch) {
  const end = epochEnd(s), c = s?.metrics?.chain || {};
  return end && epoch > s.epoch ? end + (epoch - s.epoch - 1) * 432000 * (c.slot_time_ms_typical || c.slot_time_ms) : null;
}
/** How long a validator may be offline in an epoch and still have enough votes for the Foundation's program, in minutes. */
const mayMiss = (s) => { const c = s?.metrics?.chain || {}, ms = c.slot_time_ms_typical || c.slot_time_ms; return ms ? Math.floor(((100 - limitsOf(s.metrics.sfdp).votes_pct) / 100) * 432000 * ms / 300000) * 5 : null; };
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
  else lead.push(`On ${day(s.timestamp)} validators with [[${one(f.ready_stake_pct)}]] of the stake run software that knows the change, SIMD-${INFLATION.simd}.`, othersText(s, f));
  const first = stepsOf(f).findIndex(q => q.state !== 'on'), line = on ? `It has started: inflation falls by ${INFLATION.next}% a year now instead of ${INFLATION.was}%.` : f.waits ? `With the next epoch${end ? `, ${about(end)}` : ''}.` : `No date yet: ${one(f.ready_stake_pct)} of the stake is ready${first === 0 ? ', and testnet and devnet go first' : first === 1 ? ', and devnet goes first' : ''}.`, ready = [...(usualText(releases) || []), ...(on || f.waits ? [] : [goes(f)])];
  // the rate now by the schedule: the page of the Solana Foundation gives it for one day, the rest is arithmetic
  const from = on && opened ? Date.parse(opened.date) : null, rate = inflationAt(Date.parse(s.timestamp), from), slow = yearsToFloor(rate, INFLATION.was), fast = yearsToFloor(rate, INFLATION.next);
  const change = [on ? `Inflation did not drop on the first day: it goes on from where it was, and is about [[${rate.toFixed(1)}%]] a year now.` : `Nothing on the first day: inflation goes on from where it is, about [[${rate.toFixed(1)}%]] a year.`,
    `${on ? 'It falls' : 'After that it falls'} by [[${INFLATION.next}%]] a year instead of ${INFLATION.was}%, so it reaches the floor of ${INFLATION.floor}% in about [[${fast.toFixed(1)}]] years instead of ${slow.toFixed(1)}.`,
    'Rewards from new SOL get smaller faster. Fees, MEV and block rewards stay as they are.'];
  return {
    title: "When does Solana's inflation cut start?", about: line, lead: lead.filter(Boolean), usual: ready,
    asks: [['What will change for stakers?', change, 'stakers'], ['How ready does the network have to be?', ready, 'usual'],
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
  else lead.push(`On ${day(s.timestamp)}, ${tx.id ? `validators with [[${one(ready)}]] of the mainnet stake run software that knows post-quantum signatures` : `[[${ready ? one(ready) : '0%'}]] of the mainnet stake runs software with post-quantum signatures`}.`, `The Solana Foundation ${plans} them for ${PQ_PLAN.month}.`);
  const line = tx.active ? 'For wallets, yes: mainnet takes transactions with post-quantum signatures.' : tx.id ? `Not yet: ${one(ready)} of the stake is ready for them.` : 'Not yet: no release of Agave or Firedancer has post-quantum signatures.';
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
    title: 'Is Solana quantum resistant yet?', about: line, lead,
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
/** When the next date comes. */
function calendarText(calendar, u, now) {
  const [e] = comingUp(calendar, now), next = nextRelease(u), out = [];
  if (!e) return out;
  out.push(`The next date is [[${day(e.t)}]]: ${e.title.replace(/\.$/, '')}.`);
  if (next && e.day < next.recommended[0]) out.push(`On mainnet Agave ${next.release} is recommended to everybody on [[${day(next.recommended[0])}]]${next.activations?.[0] ? `, and its new rules can go live from [[${day(next.activations[0], next.activations[0].slice(0, 4) !== next.recommended[0].slice(0, 4))}]]` : ''}.`);
  return out;
}
/** Not a release but a date all the same: from 1 February 2027 only the registry of Jito knows the nodes of BAM (metrics.bam.registry, null afterwards). */
export function bamDateText(s) {
  const b = s.metrics?.bam?.registry;
  if (!b?.validators || !b.until || Date.parse(s.timestamp) >= Date.parse(b.until)) return [];
  const late = Object.entries(b.not_ready_by_software || {}).filter(([, n]) => n).map(([k, n]) => `${num(n)} with ${k}`);
  return [
    `On [[${day(b.until, true)}]] the old addresses of BAM stop working, on testnet too. From then on only the registry of Jito knows where its nodes are.`,
    `jito-solana ${b.needs['jito-solana']} and newer reads the registry by itself. FireBAM needs ${b.needs.FireBAM} or newer, which on 27 December 2026 was out for testnet only, and the address of the registry in its settings.`,
    `[[${num(b.ready)}]] of ${num(b.validators)} validators on BAM have such software${b.not_ready ? `, [[${num(b.not_ready)}]] do not yet: ${late.join(' and ')}, ${two(b.not_ready_stake_pct)}% of all stake` : ''}.`,
    'The subsidy for BAM and a place in the Jito pool are only for validators that are connected to it.',
  ];
}
function upgradesPage({ summary: s, releases, calendar }) {
  const u = s.metrics.upgrades, rows = queueRows(u), end = epochEnd(s);
  if (!u?.queue) return null;
  const lead = [], waits = rows.filter(r => r.feature.waits), ready = rows.filter(r => r.ready_stake_pct >= USUAL), late = rows.filter(r => r.ready_stake_pct < USUAL).sort((a, b) => a.ready_stake_pct - b.ready_stake_pct);
  if (waits.length) lead.push(`${up(list(waits.map(r => `[[${r.name}]]`)))}: ${waits.length === 1 ? 'this goes' : 'these go'} live on mainnet with the next epoch, ${s.epoch + 1}${end ? `, ${about(end)}` : ''}.`);
  if (!rows.length) lead.push(`On ${day(s.timestamp)} no feature is waiting in line for Solana mainnet.`);
  else {
    lead.push(`${up(word(rows.length))} feature${rows.length === 1 ? ' is' : 's are'} next in line for Solana mainnet.`);
    const low = Math.min(...ready.map(r => r.ready_stake_pct)), cut = late.some(r => r.simd === `SIMD-${INFLATION.simd}`), wants = late.map(r => behind(s.metrics.cluster_health?.stake_by_version, r.feature)[0]).filter(Boolean), needs = wants[0], same = wants.length === late.length && wants.every(x => x.family === needs.family);
    // the features may ask for different patches of one release: then only the release is named
    const from = !needs || !same ? null : wants.every(x => x.needs === needs.needs) ? needs.needs : wants.every(x => x.needs.split('.').slice(0, 2).join() === needs.needs.split('.').slice(0, 2).join()) ? needs.needs.split('.').slice(0, 2).join('.') : null, even = late.every(r => one(r.ready_stake_pct) === one(late[0].ready_stake_pct));
    if (ready.length) lead.push(`Validators with [[${one(low)}]] of the stake are ready for ${late.length ? `[[${word(ready.length)}]] of them` : 'all of them'}.`);
    if (late.length) lead.push(`${ready.length ? `${up(word(late.length))}${cut && late.length > 1 ? `, ${link('the faster inflation cut', '/inflation-cut/')} among them,` : ''}` : 'They'} ${from ? `need${late.length === 1 ? 's' : ''} ${FAMILY[needs.family]} ${from}` : `wait${late.length === 1 ? 's' : ''} for updates`}, and ${even ? '' : 'at least '}[[${one(late[0].ready_stake_pct)}]] is ready.`);
  }
  const next = (u.calendar || []).find(c => c.recommended && !c.recommended[1] && c.recommended[0]);
  if (next) lead.push(`Agave ${next.release} is due from [[${day(next.recommended[0])}]].`);
  const now = storagePrice(u), step = findFeature({ queue: (u.queue || []).filter(f => /lamports per byte/.test(f.title)) }, '0437')?.feature, price = +(step?.title.match(/(\d+)$/)?.[1] || 0), since = releases?.opened?.find(f => f.simds?.[0] === '0437' && f.title.endsWith(` ${now}`));
  const dates = calendarText(calendar, u, Date.parse(s.timestamp)), take = linksOf(CALENDARS[0][2]);
  const asks = [...(dates.length ? [['When is the next Solana upgrade?', dates, 'dates']] : []), ['How do new features go live?', ['A feature waits in the software of validators until it is switched on. That happens at the start of an epoch, on testnet first, then on devnet, then on mainnet. A node whose software does not know the feature stops following the network at that moment, so most of the stake has to update before it.', ...usualText(releases)], 'how']];
  if (now < 6960) asks.push(['How much does a token account cost now?', [`Opening a token account used to lock ${tokenAccountText(6960)}.`, `${since ? `Since ${day(since.date)} it takes` : 'Now it takes'} [[${tokenAccountText(now)}]]${price && price < now ? `, and the next step in the queue makes it [[${tokenAccountText(price)}]]` : ''}.`, 'The SOL comes back when the account is closed.'], 'token']);
  const bam = bamDateText(s);
  if (bam.length) asks.push(['What changes for validators on BAM on 1 February 2027?', [...bam, `${link('What to change', s.metrics.bam.registry.url)}, by Jito.`], 'bam']);
  if (dates.length) asks.push(['Can I have these dates in my calendar?', [`Yes: in ${link('Google Calendar', take.google)}, in ${link('Apple Calendar or Outlook', take.apps)}, or by this address in any other program: ${link(take.address, take.address)}.`, 'When Anza moves a date, it moves in your calendar too, within about a day.']]);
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
/** past: src/data/past-lines.json or the same made of past.json, every epoch before our own snapshots; early: src/data/past-2021.json, the years before those. */
/** What the distance between validators costs the network, and whom it costs nothing. */
export function distanceText(pace, s) {
  const p = paceOf(pace);
  if (!p) return [];
  const far = p.cities[p.cities.length - 1], over = p.cities.find(c => c.city === 'New York' && c !== far), v = s.metrics.validators, europe = Object.entries(v.stake_by_country || {}).filter(([cc]) => continentOf(cc) === 'EU').reduce((a, [, x]) => a + x, 0), next = [...(s.metrics.upgrades?.queue || []), ...(s.metrics.upgrades?.later || [])].find(f => /fast leader handover/i.test(f.title || '')), at = (c) => inPlaceOf(townName(c.city), c.country_code);
  return [`[[${p.cost.value.toFixed(1)}%]] of its time.`, `A leader can start only when 60% of the stake has signed the block before its own${europe > 50 ? `, and [[${one(europe)}]] of the stake is in Europe, so the signatures have to travel` : ''}.`, `A turn of four blocks led from ${at(far)} takes [[${num(far.value)} ms]] longer than one led from ${at(p.base)}${over ? `, from ${at(over)} [[${num(over.value)} ms]] longer` : ''}.`, 'SONDA times it on the chain in every epoch.', `A validator far away loses ${link('no vote rewards', '/moving/')} by it.`,
    ...(next ? [`An upgrade on its way, ${link('fast leader handover', '/upgrades/#later')}, is to let a leader start without that wait: the first epoch after it will show here how much it saves.`] : [])];
}
/** The last epoch before the switch next to today: how many hold a third, how many there are. */
function sinceAlpenglow(s, t, now) {
  const i = t.epochs.indexOf((s.consensus?.activation_epoch ?? 0) - 1), then = t.lines?.nakamoto_validator?.[i], had = t.lines?.validators?.[i];
  if (i < 0 || !then || !had) return [];
  return [...(Math.abs(now - then) < 2 ? [now === then ? 'No.' : 'Hardly.'] : []), `On ${day(t.dates[i])}, the day before the switch, [[${num(then)}]] validators held a third of Solana's stake, and it is [[${num(now)}]] today.`, `There were [[${num(had)}]] validators then and there are [[${num(s.metrics.validators.total)}]] now.`];
}
function decentralization({ summary: s, trends: t, past, early, pace }) {
  const v = s.metrics.validators, n = Object.fromEntries(['validator', 'provider', 'city', 'country'].map(k => [k, coefficient(s, k)])), city = shares(v.stake_by_city), provider = shares(v.stake_by_provider), country = Object.fromEntries(shares(v.stake_by_country));
  if (!n.validator || !n.provider || !n.city || city.length < 3 || provider.length < 3 || !t?.epochs?.length) return null;
  const old = past && past.epochs[past.epochs.length - 1] === t.epochs[0] - 1 ? past : null, dates = [...(old?.dates || []), ...t.dates], at = halfYears(dates), a = old?.epochs.length || 0;
  const L = joinLines(old, pastLines(t, at.map(i => i - a))), end = dates.length - 1, start = monthYear(dates[0]), them = (x, one_, more) => (x === 1 ? `[[one]] ${one_}` : `[[${word(x)}]] ${more}`);
  const lead = [`On ${day(s.timestamp)}, [[${num(n.validator)}]] validators together hold a third of Solana's stake.`,
    `So ${n.provider === 1 ? 'does' : 'do'} ${them(n.provider, `hosting provider, ${hostName(provider[0][0])}`, 'hosting providers')}, and so ${n.city === 1 ? 'does' : 'do'} ${them(n.city, `city, ${cityLink(city[0][0])}`, 'cities')}.`];
  const line = `A third of the stake is with ${num(n.validator)} validators, or ${n.provider === 1 ? 'one hosting provider' : `${word(n.provider)} hosting providers`}, or ${n.city === 1 ? 'one city' : `${word(n.city)} cities`}.`;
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

  // most are gone since there were the most of them, and not one by one
  const fewer = [], waves = early?.waves || [];
  if (early?.most && early.most.validators > v.total * 1.5) {
    const [w1, w2] = waves, rest = Math.round((early.most.validators - v.total - waves.reduce((x, w) => x + w.validators, 0)) / 100) * 100, years = (Date.parse(s.timestamp) - Date.parse(early.most.date)) / (365.25 * 86400000);
    if (w1 && w2) fewer.push('Most of them did not leave one by one.');
    fewer.push(`At its highest, in ${+early.most.date.slice(8) > 20 ? 'late ' : +early.most.date.slice(8) < 11 ? 'early ' : ''}${monthYear(early.most.date)}, Solana had [[${num(early.most.validators)}]] validators.`);
    if (w1 && w2) fewer.push(`[[${num(w1.validators)}]] of them went ${w1.from.slice(0, 7) === w1.to.slice(0, 7) ? `between ${+w1.from.slice(8)} and ${+w1.to.slice(8)} ${monthYear(w1.to)}` : `in ${w1.when}`} and about [[${num(w2.validators)}]] more in ${w2.when}.`, `Nearly all took a commission of 99 or 100% and lived on the same kind of stake, about 8,700 SOL each, and ${link('when it was withdrawn', 'https://solana.com/news/validator-health-report-october-2023')}, they were gone.`);
    if (rest > 0) fewer.push(`The other [[${num(rest)}]] left over ${years % 1 > 0.7 ? `almost ${word(Math.ceil(years))}` : `more than ${word(Math.floor(years))}`} years: see ${link('how much stake it takes to stay', '/validator-earnings/')}.`);
  }

  const mid = L.centre[end], mid0 = L.centre[0], half = L.half_km[end], half0 = L.half_km[0], middle = [];
  if (mid) middle.push(`If every staked SOL were a weight on the globe, it would balance ${placeOfMiddle(mid)}.`);
  if (mid && mid0 && end > 200) middle.push(`In ${start} that point was ${placeOfMiddle(mid0)}, [[${num(flat(kmBetween(mid0, mid)))} km]] away.`);
  if (half) middle.push(`Half of the stake now stands within [[${num(flat(half))} km]] of Frankfurt${half0 && Math.abs(half0 - half) > 50 ? `; in ${start} it took [[${num(flat(half0))} km]]` : ''}.`);

  const sets = [[provider[0][0], provider[0][1]], [cityName(c1[0]), c1[1]]], slow = sets.filter(([, p]) => failureOf(p) === 'slow'), stop = sets.filter(([, p]) => failureOf(p) === 'stop'), two_ = provider[0][1] + provider[1][1], said = (x) => list(x.map(([name, p], i) => `${name} ${i ? '' : 'has '}[[${one(p)}]]`));
  const fails = ['A block becomes final in one round of votes when 80% of the stake answers, and in two rounds when 60% does.', 'If 20% goes silent, finality gets slower. If 40% does, it stops until enough of the stake is back.'];
  if (stop.length) fails.push(`${said(stop)}: without ${stop.length > 1 ? 'either of them' : 'it'} finality would stop.`);
  if (slow.length) fails.push(`${said(slow)}: without ${slow.length > 1 ? 'either of them' : 'it'} finality would be slower, and it would not stop.`);
  if (!stop.length && two_ >= STOPS) fails.push(`The two largest providers, ${provider[0][0]} and ${provider[1][0]}, could stop it together: they have [[${one(two_)}]].`);

  // one in six of those who voted at the start still does
  const still = early?.still, part = still && Math.round(still.of / still.now);
  if (part > 1) many_.splice(2, 0, `One in ${word(part)} of the validators of ${monthYear(still.date)} still votes.`);
  const first_ = early?.start, before = first_?.provider ? [`Worse and better. In ${monthYear(first_.date)} one provider, ${hostName(first_.provider[0])}, had [[${one(first_.provider[1])}]] of the stake${first_.provider[1] > 100 / 3 ? ', enough to stop the network by itself' : ''}.`, ...(early.best?.length ? [`The stake was spread best in ${list(early.best.map(m => `${early.best.length > 1 && m === early.best.at(-1) ? 'in ' : ''}${monthYear(m)}`))}.`] : [])] : [];
  const z = early?.hetzner, happened = z ? [`Yes, ${link('Hetzner did', '/outages/#close-calls')} on 2 November 2022.`, `It had [[${one(z.stake_pct)}]] of the stake and [[${num(z.validators)}]] of [[${num(z.network)}]] validators. An epoch later [[${one(z.after_pct)}]] of the stake was still there, the rest had found other places, and Solana did not stop.`] : [];

  const row = (M, i) => ({ date: dates[i], epoch: M.epochs[i], validators: M.validators[i], third_validator: M.third_validator[i], third_provider: M.third_provider[i], third_city: M.third_city[i], third_country: M.third_country[i],
    ...Object.fromEntries(['provider', 'city', 'country'].flatMap(k => { const x = M.top[k][i]; return [[`largest_${k}`, x ? (k === 'country' ? countryName(M.names[k][x[0]]) : k === 'city' ? cityName(M.names[k][x[0]]) : M.names[k][x[0]]) : null], [`largest_${k}_pct`, x ? x[1] : null]]; })), centre_lat: M.centre[i]?.[0] ?? null, centre_lon: M.centre[i]?.[1] ?? null, half_km: M.half_km[i], stake_sol: M.stake_sol[i] });
  return {
    title: 'How decentralized is Solana?', about: line, lead,
    asks: [['Where did the stake move?', moved, 'moved'], ['How many validators does Solana have?', many_, 'count'], ['Why did Solana lose most of its validators?', fewer, 'fewer'], ['Did Alpenglow change who holds the stake?', sinceAlpenglow(s, t, n.validator)], ['How was it before?', before], ['Where is the middle of Solana?', middle, 'middle'], ['What does distance cost Solana?', distanceText(pace, s), 'distance'], ['What happens if one of them fails?', fails, 'fails'], ['Has a hosting provider ever cut Solana off?', happened, 'happened']].filter(([, x]) => x.length),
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
  const line = `No client has more than ${Math.ceil(now[0][1])}% of the stake.${most.v - now[0][1] >= 10 ? ` In ${monthYear(dates[most.i])} one of them had ${Math.round(most.v)}%.` : ''}`;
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
    title: 'Which software runs Solana', about: line, at: t.meta?.updated || dates[end], epoch: t.epochs[m - 1], lead,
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
      `${when} a fresh snapshot comes from ${say((x) => `[[${num(x.d.counts.fresh)}]] ${x === main ? `${x.d.counts.fresh === 1 ? 'node' : 'nodes'} of ${x.where} (shred version ${x.d.shred_version})` : `of ${x.where} (${x.d.shred_version})`}`)}.`,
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
function validatorLocation({ summary: s, cards, pace }) {
  const c = s?.metrics?.validators?.location_check;
  if (!c?.online || !c.proven) return null;
  const { may, must } = locationGates(s.metrics.upgrades), opened = may?.state === 'on', forced = must?.state === 'on', ready = may?.feature.ready_stake_pct, only = c.basis?.databases?.validators, simd = link('SIMD-0674', PROPOSAL);
  const lead = [forced ? `Since epoch [[${must.feature.epoch}]] every Solana validator has to have its location in its vote account (${simd}), and the network cannot check it.` : opened ? `Since epoch [[${may.feature.epoch}]] every Solana validator can write its location into its vote account (${simd}), and the network cannot check it.` : `${simd}, merged on 23 December 2026, wants every Solana validator to write its location into its vote account, and the network cannot check it.`,
    `SONDA can: on ${day(s.timestamp)} it has proven [[${num(c.proven)}]] of [[${num(c.online)}]] by ping${only ? `, and only [[${num(only)}]] rest on IP databases alone` : ''}.`];
  const rows = readCards(cards).filter(r => r.stake_sol > 0 && ecef(r.lat, r.lon)).sort((a, b) => b.stake_sol - a.stake_sol), example = rows.find(r => r.vote === SOLYA), at = example && ecef(example.lat, example.lon);
  const row = (r) => { const [x, y, z] = ecef(r.lat, r.lon); return { name: cardName(r), vote_account: r.vote, city: r.city, country_code: r.country_code, provider: r.provider, known_by: PROOFS[r.basis]?.[0] ?? null, x, y, z, href: `/validator/?id=${r.vote}` }; };
  return {
    title: 'Registering the location of a Solana validator', lead,
    asks: [
      ['What would my validator register?', ['Three whole numbers, x, y and z: metres from the centre of the Earth, at height zero (ECEF, WGS84). The proposal allows the precision of a city, so the numbers on this page mean the city. If you know the coordinates of your datacenter, use those.', at ? `Solya, for example, runs in ${inPlaceOf(example.city, example.country_code)} and would register x = ${at[0]}, y = ${at[1]}, z = ${at[2]}.` : ''].filter(Boolean), 'what'],
      ['Can a validator register a false place?', ['Yes. The network only checks that the point lies on the surface of the Earth, not that a server stands there.', 'The proposal expects that a lie mostly hurts the one who tells it: its turn would come after leaders that are really far away.', 'From outside it can be seen, though. A ping needs about 1 ms for every 100 km there and back, so a node that answers in under 2 ms to probes in Hong Kong does not stand in Amsterdam.'], 'lie'],
      ['When does it start?', [forced ? `It has. Since epoch [[${must.feature.epoch}]] a validator without a location neither votes nor makes blocks.` : opened ? `The first step is done: since epoch [[${may.feature.epoch}]] validators may register.` : may?.state === 'queue' ? `It is in the queue for mainnet, without a date yet. ${goes(may.feature)}` : 'There is no date yet.', ...(forced ? [] : [opened ? 'After the second step they must.' : 'It comes in two steps: first validators may register, later they must.', 'After the second step a validator without a location neither votes nor makes blocks.'])], 'when'],
      ['What do I need for it?', ['The authorized withdrawer of the vote account has to sign, so find out where that key is.', ready == null ? 'And your software has to know the instruction.' : ready < 50 ? `And your software has to know the instruction: so far Firedancer and the clients built on it do, [[${one(ready)}]] of the stake. Agave does not yet, but Anza's library for vote accounts has had it since 21 December 2026 (${code('solana-vote-interface')} 11.0.0, ${code('UpdateLocation')}), and every place on SONDA passes its check.` : `And your software has to know the instruction: [[${one(ready)}]] of the stake runs such software.`], 'need'],
      ['How wrong are IP databases?', ['Mostly right, sometimes by half a continent.', 'In December 2026 one of them put a validator from Chicago in Alaska, 4,600 km away, and one from Newark in the Cayman Islands.', c.corrected ? `In [[${num(c.corrected)}]] cases the ping corrected the database.` : ''].filter(Boolean), 'bases'],
      ['Has anybody else checked these places?', [`Yes. ${link(COMPARED.name, COMPARED.url)} measures the round trip to validators on its own.`, comparedText(COMPARED, day(Date.parse(COMPARED.day))), foundationText()]],
      ['What is it for?', ['So that leaders who are close to each other make blocks one after another.', `In the simulation of the authors the average handover between two leaders takes 17 ms instead of 36. That is a separate proposal, ${link('SIMD-0675', LEADERS)}, still under discussion.`, ...(paceOf(pace) ? [`What distance costs today, timed on the chain: ${link(`[[${paceOf(pace).cost.value.toFixed(1)}%]] of Solana's time`, '/decentralization/#distance')}.`] : [])], 'why'],
    ],
    table: rows.length ? { name: 'What the 100 validators with the most stake would register', columns: [C.name, C.city, C.provider, ['known_by', 'Place known by'], ['x', 'x', String], ['y', 'y', String], ['z', 'z', String]], rows: rows.slice(0, 100).map(row), all: rows.map(row) }
      : { name: 'How SONDA knows where validators run', columns: [['known', 'Known'], C.validators, C.share], rows: proofRows(c).map(x => ({ known: x.long, validators: x.n, stake_pct: x.stake })) },
  };
}

// ---------- the program of the Foundation ----------
/** counted: { members, late } from the list of validators, for the days when the collector does not count them itself (metrics.sfdp). */
/** How long an update takes a validator offline (epochs/mainnet-beta/updates.json): the restart of the last month with at least 50 of them, and how many go over a second server. */
function updateSays(file) {
  const all = file?.all, month = file?.months?.filter(m => m.in_place?.updates >= 50 && m.in_place.minutes != null).at(-1);
  if (!all?.over_a_spare || all.in_place?.minutes == null) return null;
  const spare = Math.round(all.spare_pct / 10);
  return [`A restart with a new release takes it offline for [[${(month?.in_place ?? all.in_place).minutes.toFixed(1)}]] minutes in the middle${month ? `, counted in ${monthYear(`${month.month}-01`)}` : ''}.`, `${up(word(spare))} of ten updates go over a second server instead, and [[${Math.round(all.over_a_spare.unseen_pct)}]] in 100 of those are not seen offline at all.`, `SONDA has watched [[${num(all.updates)}]] of them since May 2026.`];
}
/** The share of all that the Foundation delegates: "almost a tenth", else in percent. */
const ofAll = (v) => (v >= 9 && v < 10 ? 'almost a tenth' : `[[${Math.round(v)}%]]`);
/**
 * Before January: who holds stake of the Foundation and sends too few metrics, by its own judgement of the last epoch (at = { lose, none }, counted
 * from the members); its figures for epoch 1123, checked by hand, while the collector has none. From then on: who goes without its stake, and why.
 */
function stakeAtRisk(s, p, LIMIT, at, today) {
  const o = p?.official, m = o?.metrics, from = Date.parse(LIMIT.votes_from), rule = `From ${day(from)} a validator that misses more than ${word(LIMIT.metrics_hours)} hours of an epoch gets none of it.`;
  if (o && !notYet(LIMIT, 'metrics', today)) {
    const none = o.states?.None || 0, why = (o.issues || []).filter(x => x.validators).map(x => `${x.text.replace(/^[A-Z](?=[a-z ])/, c => c.toLowerCase())} ([[${num(x.validators)}]])`);
    return ["Who goes without the Foundation's stake now?", none ? [`For epoch ${o.epoch} the Foundation gave no stake to [[${num(none)}]] of the ${num(o.validators)} validators in its program.`, ...(why.length ? [`It says why: ${why.join('; ')}.`] : [])] : [`Nobody in the program: for epoch ${o.epoch} all ${num(o.validators)} validators got it.`], 'lose'];
  }
  const live = m && at?.lose != null, held = p.will_fail_sol?.metrics ?? at?.sol, x = live ? { epoch: o.epoch, when: o.begun ? `, which began on ${day(Date.parse(o.begun))}` : '', lose: at.lose, none: at.none, sol: held, pct: held && m.stake_pct ? held / (m.stake_sol / m.stake_pct) : null } : { epoch: 1123, when: ', which ended on 24 December 2026', lose: 30, none: 20, sol: 2058807, pct: 9.4 };
  return [`Who would lose the Foundation's stake on ${day(from, false)}?`, x.lose ? [`By the Foundation's own records for epoch ${x.epoch}${x.when}, [[${many(x.lose, 'validator')}]] that ${x.lose === 1 ? 'holds its stake sends' : 'hold its stake send'} too few metrics${x.none ? `, and [[${num(x.none)}]] of them send none` : ''}.`, ...(x.sol ? [`The Foundation has [[${sol(x.sol)}]] with them${x.pct ? `, ${ofAll(x.pct)} of all it delegates` : ''}.`] : []), rule] : [`By the Foundation's own records for epoch ${x.epoch}${x.when}, nobody who holds its stake sends too few metrics.`, rule], 'lose'];
}
/** What the Foundation has staked with a row of sfdp.json. */
const fromFoundation = (x) => Math.max(0, (x.stake_sol || 0) - (x.others_sol ?? x.stake_sol ?? 0));
/** What the program has just done, from the accounts of its stake (analyzer 3.30.0): "In epoch 1129 it has taken everything back from 23 validators ..." */
function takenNow(st, today) {
  if (!st?.leaves?.validators || !(Date.parse(st.until) > today)) return [];
  // the Foundation writes its reasons a day later: until then ours, by the same rules
  const own = !st.leaves.issues && st.leaves.ours, why = (st.leaves.issues || own || []).filter(x => x.validators).map(x => `${x.text.replace(/^[A-Z](?=[a-z ])/, c => c.toLowerCase())} ([[${num(x.validators)}]])`);
  return [`In epoch ${st.epoch}${st.acted ? `, on ${day(Date.parse(st.acted))} at ${hm(Date.parse(st.acted))} UTC,` : ''} it has taken everything back from [[${many(st.leaves.validators, 'validator')}]] more, [[${st.leaves.sol >= 1e6 ? sol(st.leaves.sol) : `${num(Math.round(st.leaves.sol / 1000) * 1000)} SOL`}]].${why.length ? ` ${own ? 'The reasons by our count' : 'Its reasons'}: ${why.join('; ')}.` : ''} That stake still counts until the epoch ends, ${about(Date.parse(st.until))}.`];
}
/** Who is next because of testnet: the node there has to pass in five of the last ten epochs (analyzer 3.32.0). */
function testnetQueue(t) {
  const next = (t?.too_few_after || []).filter(x => x.with_stake && x.epoch >= t.epoch).slice(0, 3), amount = (v) => (v >= 1e6 ? sol(v) : `${num(Math.round(v / 1000) * 1000)} SOL`);
  return next.length ? [`A node on testnet can cost the stake on mainnet too. With the releases they run there now, ${list(next.map(x => `[[${many(x.with_stake, 'validator')}]] with [[${amount(x.sol)}]] of the Foundation's stake will have passed too few epochs after epoch ${x.epoch} of testnet`))}.`] : [];
}
function sfdpPage({ summary: s, sfdp: file, cards, updates, counted = null }) {
  const p = s.metrics.sfdp, LIMIT = limitsOf(p), [need, next] = versionsOf(s.epoch, p?.versions), today = Date.parse(s.timestamp), begins = next && (next.begins || epochStart(s, next.epoch)), ahead = notYet(LIMIT, 'votes', today), judged = p?.official, sent = judged?.metrics;
  const members = p?.validators ?? counted?.members, late = (p?.versions || []).find(v => v.epoch === (next || need).epoch)?.not_ready ?? counted?.late, name = 'the Solana Foundation Delegation Program', asked = next || need;
  const old = oldLimit(LIMIT, p), ruled = day(Date.parse(LIMIT.rules_of)), grown = counted?.grown ?? (file?.fields?.includes('others_sol') ? file.rows.filter(r => r[file.fields.indexOf('others_sol')] > LIMIT.others_new_sol).length : null);
  const lead = [...(members ? [`On ${day(s.timestamp)}, [[${num(members)}]] validators are in the program.`] : []),
    `${next ? `From epoch [[${next.epoch}]]${begins ? `, ${about(begins)},` : ''} it needs` : 'It needs'} Agave [[${asked.agave}]] or Firedancer [[${asked.firedancer}]]${late == null || !members ? '' : late ? `: [[${num(late)}]] ${next ? 'still have to update' : 'run something older'}` : ', and all of them have it'}.`,
    `${ahead ? `From ${day(Date.parse(LIMIT.votes_from))} also` : 'It also asks for'} ${LIMIT.votes_pct}% of the median votes and ${ahead ? '' : 'for '}metrics every hour${ahead && sent?.too_few != null ? `: in epoch ${judged.epoch}, [[${num(sent.too_few)}]] sent too few` : ''}.`];
  const stakes = counted?.largest_pct == null ? readCards(cards).map(r => r.stake_sol || 0) : [], largest = counted?.largest_pct ?? (stakes.length ? (100 * Math.max(...stakes)) / stakes.reduce((a, b) => a + b, 0) : null);
  const rules = [['Software', `Agave ${need.agave} or Firedancer ${need.firedancer}, or newer; no Frankendancer`, `epoch ${need.epoch}`], ...(next ? [['Software, next', `Agave ${next.agave} or Firedancer ${next.firedancer}, or newer`, `epoch ${next.epoch}${begins ? `, about ${day(begins)}` : ''}`]] : []),
    ['Votes', `at least ${LIMIT.votes_pct}% of the cluster median in every epoch, from ${num(LIMIT.votes_from_sol)} SOL of stake on`, day(Date.parse(LIMIT.votes_from))], ['Metrics', `every hour, no more than ${LIMIT.metrics_hours} hours missing in an epoch`, day(Date.parse(LIMIT.votes_from))],
    ['Commission', `${LIMIT.commission_pct}% or less`, 'in force'], ['Commission on MEV', `${LIMIT.mev_commission_pct}% or less`, 'in force'], ['Hosting provider', `holds less than ${LIMIT.provider_pct}% of all stake, and so does its network (ASN)`, 'in force'], ['Datacenter', `holds ${LIMIT.site_pct}% of all stake or less`, 'in force'],
    ['Stake from others', `${num(LIMIT.others_new_sol)} SOL or less, or the member retires${old ? `; in epoch ${old.epoch} the Foundation still used the old limit, ${num(old.sol)}` : ''}`, `announced ${ruled}`], ['Testnet', 'a testnet node of the same operator meets its own rules in 5 of the last 10 epochs', 'in force'], ['Replies to the Foundation', 'the operator answers its messages within 24 hours', 'in force']];
  const counts = countedByVotes(file?.fields || []), missedOf = counts ? null : new Map(readCards(cards).map(r => [r.vote, r.missed_votes_pct])), FAILS = { version: 'software', commission: 'commission', mev_commission: 'commission on MEV', votes: 'votes' }, rows = file?.rows?.length && file.fields ? file.rows.map(r => Object.fromEntries(file.fields.map((k, i) => [k, r[i]]))) : null;
  const all = rows?.map(x => ({ name: x.name || shortKey(x.vote), vote_account: x.vote, stake_sol: x.stake_sol, client: x.client, version: x.version, does_not_meet_now: x.fails?.map(k => FAILS[k] || k).join(', ') || null, needs_version: x.version_needed, from_epoch: x.version_from_epoch, votes_pct: counts ? x.votes_pct : missedOf.get(x.vote) == null ? null : Math.round((100 - missedOf.get(x.vote)) * 100) / 100, epochs_below_95_of_last_10: counts ? x.votes_below : undefined, metrics_hours_missed: x.metrics_missed, testnet_epochs_passed_of_last_10: x.testnet_passed, testnet_version: x.testnet_version, testnet_needs: x.testnet_version_needed, testnet_votes: x.testnet_delinquent == null ? undefined : !x.testnet_delinquent, provider_pct: x.provider_pct, datacenter_pct: x.site_pct, href: `/validator/?id=${x.vote}` }));
  const short = rows?.filter(x => x.metrics_missed > LIMIT.metrics_hours && x.state && x.state !== 'None'), sumOf = (list) => list.reduce((a, x) => a + fromFoundation(x), 0), risk = counted?.risk || (rows?.some(x => x.state) ? { lose: short.length, none: short.filter(x => x.metrics_missed >= (sent?.hours ?? Infinity)).length, sol: sumOf(short) } : null);
  // those who hold the stake today and lose it with the next version: not those who have lost it already
  const near = next && rows?.some(x => x.state) ? rows.filter(x => x.version_from_epoch === next.epoch && !(x.fails || []).includes('version') && x.state !== 'None') : null, soon = (p?.versions || []).find(v => v.epoch === next?.epoch)?.at_risk || counted?.soon || (near ? { validators: near.length, sol: sumOf(near) } : null);
  return {
    title: "Does my validator meet the rules of the Foundation's program?", at: s.timestamp, epoch: s.epoch, lead,
    asks: [
      ['What does the program ask for?', [`Agave ${need.agave} or Firedancer ${need.firedancer}, or newer, and no Frankendancer${next ? `; from epoch ${next.epoch} Agave ${next.agave} or Firedancer ${next.firedancer}` : ''}.`, `A commission of ${LIMIT.commission_pct}% or less, and of ${LIMIT.mev_commission_pct}% or less on MEV.`, `A hosting provider with less than ${LIMIT.provider_pct}% of all stake and a datacenter with ${LIMIT.site_pct}% or less.`, `No more than ${old ? `${num(old.sol)} SOL of stake from others now, and ${num(LIMIT.others_new_sol)} by the rules of ${ruled};` : `${num(LIMIT.others_new_sol)} SOL of stake from others,`} a testnet node that meets its own rules in 5 of the last 10 epochs, and an operator who answers the Foundation within 24 hours.`, 'For the part of the stake with which the Foundation matches stake from others, the share of skipped blocks over five epochs must also be no more than 5 points above the average of the cluster.', `${ahead ? `From ${day(Date.parse(LIMIT.votes_from))} also` : 'Also'} votes of at least ${LIMIT.votes_pct}% of the cluster median, and metrics every hour.`], 'rules'],
      stakeAtRisk(s, p, LIMIT, risk, today),
      ['Does the Foundation really take its stake back?', [`Yes. On ${day(Date.parse(LATE.day))} at ${LATE.at} UTC it ${link('deactivated', LATE.proof)} [[${(LATE.sol / 1e6).toFixed(2)}M SOL]] on [[${LATE.validators}]] validators, everything the program had given them, and with epoch ${LATE.gone} that stake was gone.`, `Epoch ${LATE.epoch} was the first to need ${LATE.needed}, and ${LATE.seen_h} hours into it they still ran something older. The typical one lost half of all its stake.`, `A validator that updated ${LATE.kept_h} hours into the epoch kept its stake, one that updated ${LATE.lost_h} hours in did not. By the rules the stake comes back once all of them are met again, within one or two epochs.`, ...takenNow(p?.stake, today), ...testnetQueue(p?.testnet), ...(next ? [`Next is epoch [[${next.epoch}]]${begins ? `, ${about(begins)}` : ''}${soon?.validators && soon.sol > 1e4 ? `: [[${num(soon.validators)}]] ${soon.validators === 1 ? 'validator that holds' : 'validators that hold'} the Foundation's stake now, [[${sol(soon.sol)}]] of it, still ${soon.validators === 1 ? 'has' : 'have'} to update` : ''}.`] : [])], 'late'],
      ['How are votes counted under Alpenglow?', ['A vote lands when the reward certificate of a block counts it.', 'Votes are no longer transactions, so the Foundation estimates their number from the vote rewards of the epoch and compares it with the cluster median.', 'Its announcement of 23 December 2026 says average, which is 0.1% lower.', `SONDA ${link('counts the votes one by one', '/missed-votes/')}.`, `Validators with less than ${num(LIMIT.votes_from_sol)} SOL of stake are not measured.`]],
      ...(mayMiss(s) ? [['How many votes may a validator miss?', [`${100 - LIMIT.votes_pct}% of the votes are about [[${mayMiss(s)}]] minutes offline in an epoch.`, ...(largest ? [`But votes can be lost without being offline: if the largest validator never hears yours, that alone is [[${one(largest)}]] of them.`, `${link('See who does not hear yours', '/who-hears-whom/')}.`] : [])]]] : []),
      ...(updateSays(updates) ? [['How long does an update take a validator offline?', updateSays(updates)]] : []),
      ['What does "metrics every hour" mean?', [`The validator sends its metrics to the server of the Solana project, and no more than ${LIMIT.metrics_hours} hours of an epoch may be missing.`, `In Agave that is the variable ${code('SOLANA_METRICS_CONFIG')}, and its value for each cluster is in the ${link('documentation of Anza', METRICS_DOCS)}; in Firedancer it is the setting ${code('telemetry')}, which is on unless somebody has turned it off.`, ...(sent?.too_few != null ? [`SONDA cannot see whether yours arrive, but the Foundation judges it: in epoch ${judged.epoch}, [[${num(sent.too_few)}]] of the ${num(judged.validators)} sent too few, [[${num(sent.none)}]] of them none at all.`, 'Look up a validator of the program here to see how many hours it missed.'] : [`SONDA cannot see whether yours arrive, but the Foundation can: on ${day(Date.parse(LISTED.as_of))} it posted the keys that were not reporting, [[${LISTED.count.mainnet}]] on mainnet and [[${LISTED.count.testnet}]] on testnet.`, 'Look up a validator of the program here to see whether it was on that list.'])]],
      ['What happens when a rule is broken?', ['The Foundation takes its stake away until the validator meets all the rules again.', 'By its rules the version is read when an epoch begins. On 25 December the check came some hours later, but do not count on it.', 'By its rules the place in the program is gone after ten epochs without that stake.']],
      ['How long can a validator stay in the program?', [`${LIMIT.months} months, counted from the first epoch in which the Foundation could give it stake on mainnet, or until it has more than ${num(LIMIT.others_new_sol)} SOL from others.`, `The Foundation announced this on ${ruled}, together with a limit of ${LIMIT.places} validators at a time: members outside the new rules retire in weekly groups and may apply to stay.`, ...(old ? [`In epoch ${old.epoch} it still counted with the old limit, ${num(old.sol)} SOL.`] : []), ...(grown != null && members ? [`[[${num(grown)}]] of the [[${num(members)}]] members ${grown === 1 ? 'has' : 'have'} more than ${num(LIMIT.others_new_sol)} SOL from others.`] : [])]],
    ],
    table: all ? {
      name: 'Validators of the program that have to update', columns: [C.name, C.stake, ['client', 'Client'], ['version', 'Version'], ['needs_version', 'Needs'], ['from_epoch', 'From epoch', String], ['votes_pct', 'Votes, % of the median', (v) => v.toFixed(2)]],
      rows: all.filter(x => x.from_epoch != null).slice(0, 50), all,
    } : { name: 'What the program asks for', columns: [['rule', 'Rule'], ['limit', 'What it asks for'], ['since', 'Since']], rows: rules.map(([rule, limit, since]) => ({ rule, limit, since })) },
  };
}

// ---------- which page has what ----------
const NOW = 'current/mainnet-beta/', PAST = 'epochs/mainnet-beta/';
/** path of the page -> the name of its files, what it reads, what it says */
// ---------- what a validator earns ----------
const PRESS = { sol: 108000, name: 'CryptoSlate', href: 'https://cryptoslate.com/solana-validators-need-108000-sol-in-stake-just-to-cover-their-voting-fees/' };   // a headline of 21 December 2026
const BAM_SUBSIDY = 'https://forum.jito.network/t/jip-31-introduce-a-bam-early-adopter-subsidy-programme/909';
/** Since analyzer 3.29.0 the figures of the earnings have the subsidy in them. */
const subsidyIn = (s) => { const [a, b] = String(s.analyzer_version || '').split('.').map(Number); return a > 3 || (a === 3 && b >= 29); };
const PRICE_ASK = 'https://github.com/solana-foundation/solana-improvement-documents/discussions/730';
/** How sure one can be to last a year with little stake. */
const lasts = (pct) => (pct < 50 ? 'Often not.' : pct < 70 ? 'Not always.' : 'Mostly.');
/** The ticket and a server for mainnet, a month of both: the prices of servers are whole ones from public price lists. */
function costText(s, m, usd) {
  const lists = SERVER_PRICES.filter(p => p.exact).sort((a, b) => a.usd - b.usd), [low, high] = [lists[0], lists.at(-1)], tickets = (m.ticket_sol * 30.44) / (s.metrics.rewards?.epoch_days || 1.08);
  return [
    `The ticket, ${m.ticket_sol} SOL for every epoch, comes to about [[${num(Math.round(tickets))} SOL]]${usd ? ` or [[${usdText(tickets * usd)}]]` : ''} a month.`,
    `A server for mainnet costs [[$${num(low.usd)}]] to [[$${num(high.usd)}]] a month in the price lists of ${low.provider} and ${high.provider} of ${day(PRICES_READ, true)}.`,
    ...(usd ? [`Together that is about [[${usdText(tickets * usd + low.usd)} to ${usdText(tickets * usd + high.usd)}]] a month, or ${num(Math.round(tickets + low.usd / usd))} to ${num(Math.round(tickets + high.usd / usd))} SOL at the price of now.`] : []),
    'A member of the delegation program of the Solana Foundation also pays for a node on testnet, and stake from The Vault or Marinade has a price of its own.',
  ];
}
function validatorEarnings({ summary: s, survival }) {
  const m = s?.metrics?.earnings, per = m?.per_100k_sol, needs = Object.fromEntries((m?.needed || []).map(x => [x.commission_pct, x.stake_sol])), half = m?.at_other_prices?.find(p => p.ticket_sol === m.ticket_sol / 2), given = m?.foundation, year = lastYear(survival);
  if (!per || !m.by_stake?.length || needs[0] == null || needs[5] == null) return null;
  const usd = priceOf(s)?.value;
  const round = (v) => Math.round(v / 1000) * 1000, sols = (v) => `[[${num(round(v))} SOL]]`, amount = (v) => `${v.toFixed(2)} SOL`, alone = (100000 * m.ticket_sol) / (per.inflation_sol * 0.05), agrees = Math.abs(alone / PRESS.sol - 1) < 0.03, days = Math.round(m.epochs * (s.metrics.rewards?.epoch_days || 1.08));
  const before = year && yearsLater(survival).find(x => x.date.slice(0, 7) === `${year.from.slice(0, 4) - 1}${year.from.slice(4, 7)}`);
  return {
    title: 'How much stake does a Solana validator need?',
    about: `About ${sols(needs[0])} without a commission, about ${sols(needs[5])} with one of 5%.`,
    lead: [`With that much a validator earns the ${m.ticket_sol} SOL that Solana charges it for every epoch.`, `Over the last ${m.epochs} epochs, about ${days} days, [[${num(m.covered)}]] of [[${num(m.validators)}]] validators earned more.`, 'The server comes on top, and only the operator knows what it costs.'],
    asks: [
      ['What does it cost to run a Solana validator?', costText(s, m, usd), 'costs'],
      [`Why do others say ${num(PRESS.sol)} SOL?`, [`${link(PRESS.name, PRESS.href)} counted the stake whose 5% commission alone pays for the ticket, and ${agrees ? 'our figures give the same' : `by our figures that is now about ${num(round(alone))} SOL`}.`, `But validators also earn from the blocks they make. For [[${num(m.covered - m.covered_by_commission_alone)}]] of the ${num(m.covered)} the commission alone would not be enough.`], 'others'],
      ...(year ? [['Is it enough to stay?', [`${lasts(year.small.pct)} Of the validators that had less than ${num(LINE_SOL)} SOL in ${monthYear(year.from)}, [[${year.small.pct}]] in 100 were still voting a year later.`, `Of those with more, [[${year.large.pct}]] in 100.`, ...(before ? [`Of all validators together ${year.all.pct} in 100 stayed, ${year.all.pct > before.pct ? `up from ${before.pct} the year before` : `the year before it was ${before.pct}`}.`] : [])], 'stay']] : []),
      ['What is the ticket?', [`Since Alpenglow a vote account pays [[${m.ticket_sol} SOL]] for every epoch in which its validator votes, however much stake it has.`, ...(usd ? [`At the price of SOL now that is about [[${usdText(m.ticket_sol * usd)}]] an epoch and [[${usdText((m.ticket_sol * usd * 30.44) / (s.metrics.rewards?.epoch_days || 1.08))}]] a month.`] : []), 'It took the place of the fees for votes. An account without that sum when an epoch begins is left out of voting.'], 'ticket'],
      ['What does a validator earn?', [`Its commission, the fees of the transactions in its blocks and its part of the tips of Jito.`, `100,000 SOL of stake bring about [[${amount(per.blocks_sol + per.others_sol)}]] an epoch through blocks alone, and [[${amount(per.inflation_sol / 100)}]] more for every percent of commission.`], 'earns'],
      ...(half ? [['What if the ticket were cheaper?', [`At ${half.ticket_sol} SOL, as ${link('an operator proposed', PRICE_ASK)} in November 2026, [[${num(half.not_covered)}]] validators would not earn it instead of [[${num(m.not_covered.validators)}]].`, `The ${num(m.not_covered.validators - half.not_covered)} in between hold [[${one(m.not_covered.stake_pct - half.not_covered_stake_pct)}]] of the stake.`], 'price']] : []),
      ...(given?.covered_without != null ? [['How many depend on the Solana Foundation?', [`It delegates to [[${num(given.validators)}]] validators, and [[${num(given.covered)}]] of them earn the ticket.`, `Without its stake [[${num(given.covered_without)}]] would.`], 'foundation']] : []),
      ['What is not counted here?', ['In the figures of validators the server and the work are not: only the operator knows what they cost. With the calculator you can count your own.', 'Nor what an operator gives back to its stakers.', ...(Date.parse(s.timestamp) < Date.parse('2027-07-01') ? [`${subsidyIn(s) ? `${link("Jito's subsidy for validators that run BAM", BAM_SUBSIDY)} is counted` : `Nor is ${link("Jito's subsidy for validators that run BAM", BAM_SUBSIDY)}`}: about 350 get it, for the one in the middle it was 0.3 SOL an epoch in December 2026, 12% of its income, and from January 2027 it halves about every three weeks.`] : []), `Blocks are counted by Trillium, over the last ${m.epochs} epochs.`]],
    ],
    table: { name: 'Validators by stake and what an epoch brings them', columns: [['stake', 'Stake'], ['validators', 'Validators', num], ['cover_the_ticket', 'Cover the ticket', num], ['median_income_sol', 'Middle income of an epoch', amount]], rows: m.by_stake.filter(b => b.validators).map(b => ({ stake: b.to_sol == null ? `over ${num(b.from_sol)} SOL` : `${num(b.from_sol)} to ${num(b.to_sol)} SOL`, from_sol: b.from_sol, to_sol: b.to_sol, validators: b.validators, cover_the_ticket: b.covered, median_income_sol: b.median_income_sol })) },
  };
}

// ---------- what followed ----------
/** "in Asia", "in the Netherlands" */
const at = (r) => (r.kind === 'city' ? inPlaceOf(r.name, r.country_code) : r.name);
/** "In Asia blocks bring about 6.5% less than elsewhere on the same software.", and where nothing is clear. */
function blockText(rows, per) {
  const known = rows.filter(r => r.blocks), clear = known.filter(r => r.blocks.clear), none = known.filter(r => !r.blocks.clear && (r.kind === 'continent' || !clear.some(c => c.name === r.name))), out = [], how = (r) => `[[${Math.abs(r.blocks.pct).toFixed(1)}%]] ${r.blocks.pct < 0 ? 'less' : 'more'}`;
  if (clear.length) out.push(`In ${at(clear[0])} blocks bring about ${how(clear[0])} than elsewhere on the same software${clear.slice(1).map(r => `, in ${at(r)} ${how(r)}`).join('')}.`);
  if (per && clear.length) { const v = per.blocks_sol + per.others_sol; out.push(`For 100,000 SOL of stake blocks bring about ${v.toFixed(1)} SOL an epoch, so 10% is ${(v / 10).toFixed(2)} SOL.`); }
  if (none.length) out.push(`For ${list(none.map(at))} there is no clear difference.`);
  return out;
}
const went = (v) => (v === 0 ? 'the same' : `${v > 0 ? 'up' : 'down'} [[${Math.abs(v)}%]]`), against = (v) => (v === 0 ? 'no change' : `${v > 0 ? 'a gain' : 'a loss'} of [[${Math.abs(v)}%]]`);
function moving({ move: a, stake: doc, blocks, survival, summary: s }) {
  if (!a?.shape || !doc?.rows?.length) return null;
  const rows = rowsAfter(doc, 90), of = (key) => rows.find(r => r.key === key), left = a.left_europe, all = a.moved, h = a.had_a_problem, places = placeRows({ move: a, stake: doc, blocks, survival }), last = byPlace(survival);
  const zero = (v) => Math.abs(v) < SAME_VOTES, same = zero(all.median) && zero(left.median), v2 = (v) => `[[${Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2)}]]`, years = a.minutes.by_year, [first, now] = [years[0], years.at(-1)];
  const less = places.some(r => r.kind === 'continent' && r.blocks?.clear && r.blocks.pct < 0);
  const case_ = (r, what) => (r ? [`After [[${num(r.cases)}]] ${what} the stake was ${went(r.own)} three months later, while validators of the same size that did nothing ${r.peers === 0 ? 'stayed the same' : `${r.peers > 0 ? 'gained' : 'lost'} [[${Math.abs(r.peers)}%]]`}.`] : []), then = (r, what) => (r ? [`After [[${num(r.cases)}]] ${what} it was ${went(r.own)} against ${against(r.peers)}.`] : []);
  const [south, asia] = [of('move/SA'), of('move/AS')], [up5, cut, mev, off] = [of('commission/up5'), of('commission/zero'), of('mev/zero'), of('dark/24h')];
  const lands = (last?.rows || []).filter(r => r.kind === 'continent' && r.clear && continentName(r.key)).sort((x, y) => y.by - x.by), more = lands.filter(r => r.by > 0), fewer = lands.filter(r => r.by < 0), per100 = (r) => `[[${Math.round(Math.abs(r.by))}]]`;
  const stay = lands.length ? [`${last.year ? `Of the validators of ${last.year}, compared` : 'Compared'} with others of the same size, ${more.length ? `${list(more.map((r, i) => `${per100(r)} more${i ? '' : ` out of 100 were still there ${last.days === 365 ? 'a year' : 'half a year'} later`} in ${continentName(r.key)}`))}.` : ''}`, ...(fewer.length ? [`${more.length ? '' : 'Out of 100 '}In ${list(fewer.map(r => `${continentName(r.key)} it was ${per100(r)} fewer`))}.`] : [])] : [];
  return {
    title: 'Does it matter where a Solana validator runs?', at: a.meta?.updated, epoch: a.meta?.to_epoch,
    about: `${same ? 'For votes it does not' : 'For votes a little'}, as ${num(all.cases)} moves show.${less ? ' For blocks it does, a little.' : ''}`,
    lead: [`SONDA compared [[${num(all.cases)}]] moves since May 2024, ten epochs before with ten epochs after.`, `The typical change was ${v2(all.median)} points out of 100, and for the [[${num(left.cases)}]] that led out of Europe it was ${v2(left.median)}${left.median.toFixed(2) === all.median.toFixed(2) ? ' too' : ''}.`],
    asks: [
      ['Do blocks bring less outside Europe?', blockText(places, s?.metrics?.earnings?.per_100k_sol), 'blocks'],
      ['What happened to the stake of those who moved?', [...case_(south, 'moves to South America'), ...then(asia, 'moves to Asia'), 'This is what followed, not proof of the reason: some stake pools pay for rare places.'], 'stake'],
      ['Do validators outside Europe last longer?', stay, 'stay'],
      ['What does the move itself cost?', [`In ${first.year} a typical move cost [[${minutesText(first.median)}]] of votes, in ${now.year} ${now.median < 0.95 ? 'about ' : ''}[[${minutesText(now.median)}]].`], 'cost'],
      ['A node votes badly: move it or wait?', [`Of those that moved, [[${Math.round(h.moved.much_better_pct)}]] of 100 voted much better in the next ten epochs, of those that stayed [[${Math.round(h.stayed.much_better_pct)}]].`], 'trouble'],
      ['What happened after a change of commission?', [...case_(cut, 'cuts to 0%'), ...then(up5, 'raises, all of them to 5% or less,'), ...(mev ? [`Cutting the commission on MEV to 0% ${mev.says === 'same' ? 'made no clear difference' : `was followed by ${mev.says === 'more' ? 'a little more' : 'less'} stake than peers had`}.`] : [])], 'fees'],
      ['What does a long outage cost?', off ? [`After [[${num(off.cases)}]] outages of 6 to 24 hours the stake was ${went(off.own)} three months later, against ${against(off.peers)} for validators of the same size.`] : [], 'offline'],
    ].filter(([, x]) => x.length),
    table: {
      name: 'What a place changes', columns: [['place', 'Place'], ['moves_there', 'Moves there', num], ['vote_rewards_change_points', 'Vote rewards, points of 100', (v) => (Math.abs(v) < 0.005 ? '0.00' : `${v > 0 ? '+' : ''}${v.toFixed(2)}`)], ['blocks_say', 'Blocks bring'], ['stake_say', 'Stake after 90 days'], ['stay_say', 'Still there, of 100']],
      rows: places.map(r => ({
        place: r.name, kind: r.kind, country_code: r.country_code, moves_there: r.moves || null, vote_rewards_change_points: r.votes,
        blocks_say: r.blocks ? (r.blocks.clear ? `${signed1(r.blocks.pct)}%` : 'no clear difference') : null, blocks_pct: r.blocks?.pct ?? null, blocks_pct_low: r.blocks?.low ?? null, blocks_pct_high: r.blocks?.high ?? null,
        stake_say: r.stake ? `${change(r.stake.own)}, peers ${change(r.stake.peers)}` : null, stake_after_90d_pct: r.stake?.own ?? null, peers_after_90d_pct: r.stake?.peers ?? null,
        stay_say: r.stay ? (r.stay.clear ? signed1(r.stay.by, 0) : 'no clear difference') : null, still_there_more_of_100: r.stay?.by ?? null, still_there_low: r.stay?.low ?? null, still_there_high: r.stay?.high ?? null,
      })),
    },
  };
}

// ---------- a host is left by many at once ----------
const hm = (t) => new Date(t).toISOString().slice(11, 16), spell = (n) => (n <= 10 ? word(n) : num(n)), TIMES = [null, 'once', 'twice', 'three times', 'four times', 'five times'];
/** "10.2%", but "8.75%": two digits where the share is a part of one that is told next to it. */
const fine = (v) => `[[${v.toFixed(2).replace(/0$/, '')}%]]`;
/** 234 minutes: "almost four hours" */
const roughly = (minutes) => { const h = Math.max(1, Math.round(minutes / 60)); return minutes < 50 ? `${Math.round(minutes)} minutes` : `${minutes < h * 60 - 3 ? 'almost ' : minutes > h * 60 + 3 ? 'more than ' : ''}${h === 1 ? 'an hour' : `${word(h)} hours`}`; };
function departures({ departures: doc }) {
  const all = departuresOf(doc);
  if (!all.length) return null;
  const by = (e) => `${hostName(e.provider)} on ${day(e.start * 1000, false)}`, years = [...new Set(all.map(e => dayOf(e).slice(0, 4)))], old = [...all].reverse(), told = all.find(e => e.told?.advice), asks = [];
  for (const e of all) {
    const t = e.told, w = e.wave, until = dayOf({ start: e.end }) === dayOf(e) ? hm(e.end * 1000) : `${hm(e.end * 1000)} on ${day(e.end * 1000, false)}`, slot = (k) => (t ? `${k}-${e.id}` : undefined), top = [...e.to].sort((a, b) => b.stake_pct - a.stake_pct)[0], most = [...e.to].sort((a, b) => b.validators - a.validators)[0];
    const at = `[[${num(e.before.validators)}]] Solana validators with [[${one(e.before.stake_pct)}]] of all stake stood there${t?.first ? ` ${t.first}` : ''}.`;
    const wave = w && w.stake_pct >= 0.6 * e.left.stake_pct && w.to > w.from ? `Between [[${hm(w.from * 1000)}]] and [[${hm(w.to * 1000)}]] ${spell(w.validators)} of them${w.operators > 0 && w.operators < w.validators ? `, run by ${w.operators === 1 ? 'one operator' : `${word(w.operators)} operators`},` : ''} moved ${fine(w.stake_pct)} of all stake to other providers.` : null;
    const total = `From [[${hm(e.start * 1000)}]] to [[${until}]] UTC [[${num(e.left.validators)}]] of them with [[${one(e.left.stake_pct)}]] of all stake left, run by about ${num(e.left.operators)} operators.`;
    asks.push([`What happened at ${e.provider} on ${day(e.start * 1000)}?`, [at, ...(t?.first ? [] : t?.then || []), wave || total, ...(t?.first ? t.then : [])], slot('what')]);
    if (t?.felt) asks.push([`Did Solana feel it on ${day(e.start * 1000, false)}?`, t.felt, slot('felt')]);
    const away = e.away_a_day_later;
    if (top) asks.push([`Where did the validators of ${e.provider} go?`, [away ? `A day later [[${num(away.validators)}]] validators with [[${one(away.stake_pct)}]] of all stake were gone.` : '', top.provider === most.provider ? `${hostName(top.provider)} got the most: ${many(top.validators, 'validator')} with [[${one(top.stake_pct)}]].` : `${hostName(top.provider)} got the most stake, ${hostName(most.provider)} the most validators.`].filter(Boolean), slot('where')]);
  }
  asks.push(['How will I know next time?', [`The ${link('SONDA channel on Telegram', 'https://t.me/sonda_network_events')} writes within a minute when validators start to leave a provider, when a provider goes dark and when it is back.`, `Tested on seven months of records, the rule fired twice and never for nothing.`, ...(told ? [`On ${day(told.start * 1000, false)} that would have been at [[${hm(told.noticed * 1000)}]], ${roughly((told.told.advice / 1000 - told.noticed) / 60)} before the company's advice.`] : [])], 'next']);
  return {
    title: 'When validators leave a hosting provider all at once', at: doc.meta?.updated, epoch: doc.meta?.epoch ?? null,
    about: `${years.length === 1 ? `${up(TIMES[all.length] || `${num(all.length)} times`)} in ${years[0]}` : `${up(TIMES[all.length] || `${num(all.length)} times`)} since May 2026`}: ${all.length > 4 ? `the last time from ${by(all[0])}` : list(old.map((e, i) => `from ${years.length > 1 && dayOf(e).slice(0, 4) !== dayOf(old[i - 1] || e).slice(0, 4) ? `${hostName(e.provider)} on ${day(e.start * 1000)}` : by(e)}`))}.`,
    lead: ['SONDA now looks for it every minute and says so in its Telegram channel.'],
    asks,
    table: {
      name: 'Hours in which a host was left', columns: [['provider', 'Provider'], ['date', 'Date'], ['first_left', 'First left, UTC'], ['validators_left', 'Validators left', num], ['stake_left_pct', 'Their stake', one], ['operators', 'Operators, about', num], ['stake_before_pct', 'Stake there before', one], ['stake_after_pct', 'Stake there after', one], ['went_to', 'Went to']],
      rows: all.map(e => ({ provider: e.provider, date: dayOf(e), first_left: hm(e.start * 1000), rule_fired: hm(e.noticed * 1000), last_left: new Date(e.end * 1000).toISOString().slice(0, 16).replace('T', ' '), validators_left: e.left.validators, stake_left_pct: two(e.left.stake_pct), operators: e.left.operators, away_a_day_later: e.away_a_day_later?.validators ?? null, validators_before: e.before.validators, stake_before_pct: two(e.before.stake_pct), validators_after: e.after?.validators ?? null, stake_after_pct: two(e.after?.stake_pct ?? null), went_to: e.to.map(x => `${x.provider} ${x.validators}`).join(', '), page: `${SITE}/departures/${e.told ? `#${e.id}` : ''}` })),
    },
  };
}

// ---------- what if one of them fails ----------
const AFTER = { ok: 'blocks would go on becoming final as before', slow: 'blocks would take longer to become final, and the network would not stop', stop: 'new blocks would stop becoming final' };
/** months: src/data/past-months.json; its first_week is the first one of the map (src/data/past-map.json). */
function mapPage({ trends: t, months: m }) {
  const end = t.epochs.length - 1, was = m?.to_epoch === t.epochs[0] - 1 ? m : null, z = was?.first_week, at = Date.parse(t.dates[end]), since = was ? monthYear(was.dates[0]) : null;
  const then = new Date(at - 365 * 86400000).toISOString().slice(0, 10), year = was ? was.dates.findLastIndex(d => d <= then) : -1;
  const rows = (dim) => Object.entries(t.by[dim]).filter(([k]) => known(k)).map(([k, x]) => ({ k, now: x.stake_pct[end] || 0, n: x.validators[end] || 0, year: year >= 0 ? was[dim][k]?.[year] || 0 : null, then: was ? was[dim][k]?.[0] || 0 : null })).filter(x => x.now > 0 || x.then > 0).sort((a, b) => b.now - a.now);
  const city = rows('city'), land = rows('country'), stand = city.filter(x => x.n), km = (v) => `[[${num(Math.round(v / 10) * 10)} km]]`, half = t.lines.half_km?.[end], n = num(t.lines.validators[end]), asks = [];
  const part = (key) => { const out = {}; for (const x of land) { const c = continentOf(x.k); if (c) out[c] = (out[c] || 0) + (x[key] || 0); } return out; }, now = part('now'), old = z?.continents || null;
  asks.push(['Where do Solana validators run?', [`Most stake is in ${cityLink(stand[0].k)}: [[${num(stand[0].n)}]] validators with [[${one(stand[0].now)}]].`, `Then come ${list(stand.slice(1, 6).map(x => `${cityLink(x.k)} with [[${one(x.now)}]]`))}.`], 'cities']);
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
function whatIf({ summary: s, trends: t, early, halts }) {
  const v = s.metrics.validators, by = { provider: shares(v.stake_by_provider), city: shares(v.stake_by_city), country: shares(v.stake_by_country) }, top = by.provider[0], end = t?.epochs?.length - 1, amazon = by.provider.find(([n]) => /^amazon/i.test(n));
  const lines = t?.by?.client ? clientLines(t) : null, agave = lines ? codeShare(lines, 'agave', end) + codeShare(lines, 'both', end) : 0, fire = lines ? codeShare(lines, 'firedancer', end) : 0, need = Object.fromEntries(Object.entries(by).map(([k, x]) => [k, fewestOf(x)])), most = coefficient40(s);
  const few = (k, one_, many_2, name) => { const x = need[k]; return x ? { one: x.list.length === 1, head: x.list.length === 1 ? `one ${one_}` : `${word(x.list.length)} ${many_2}`, who: `${list(x.list.map(([n]) => name(n)))} with [[${one(x.pct)}]]` } : null; };
  const ways = [few('provider', 'hosting provider', 'hosting providers', hostName), few('city', 'city', 'cities', cityLink), few('country', 'country', 'countries', (cc) => inPlaceOf(inSentence(cc), cc))].filter(Boolean), asks = [], alone = ways.find(w => w.one), hosts = need.provider?.list || [], near = closest(halts);
  const lead = [alone ? `${up(alone.head)} has that much: ${alone.who}.` : `No hosting provider, city or country has that much alone: the largest provider, ${hostName(top[0])}, has [[${one(top[1])}]].`, ...(hosts.length === 2 ? [`Two can be enough: ${hostName(hosts[0][0])} and ${hostName(hosts[1][0])} together have [[${one(need.provider.pct)}]].`] : hosts.length > 2 ? [`It takes the ${word(hosts.length)} largest together.`] : [])];
  asks.push(['How many does it take?', [...(ways.length ? [`${up(ways[0].head)} ${ways[0].one ? 'has' : 'have'} 40% or more, ${ways[0].who}.`] : []), ...(ways.length > 1 ? [`So ${ways[1].one ? 'does' : 'do'} ${ways.slice(1).map(w => `${w.head}, ${w.who}`).join(', and ')}.`] : []), ...(most ? [`Of single validators it takes the [[${num(most)}]] largest.`] : [])], 'take']);
  asks.push(['Can one hosting provider stop Solana?', [`${failureOf(top[1]) === 'stop' ? 'Yes.' : 'Not today.'} Without ${hostName(top[0])} ${AFTER[failureOf(top[1])]}: one round of votes needs 80% of the stake, two rounds need 60%.`, ...(early?.amazon ? [`In ${monthYear(early.amazon.most_date)} it was different: Amazon alone had [[${one(early.amazon.most_pct)}]] of the stake, and a third was enough to stop the network then.`] : [])]]);
  const [c1, c2] = by.country, city = by.city.find(([k]) => k.endsWith(`, ${c1?.[0]}`));
  if (c1 && c2) asks.push(['Can one country stop Solana?', [`${failureOf(c1[1]) === 'stop' ? 'Yes' : 'Not alone'}: ${inPlaceOf(inSentence(c1[0]), c1[0])} has [[${one(c1[1])}]] of the stake${city && city[1] / c1[1] > 0.9 ? `, almost all of it in ${townName(city[0].replace(/, [A-Z]{2}$/, ''))}` : ''}.`, `Together with ${inPlaceOf(inSentence(c2[0]), c2[0])} it is [[${one(c1[1] + c2[1])}]].`]]);
  if (near) asks.push(['How close has it come?', closestSays(near), 'close']);
  const hours = MAINNET_STOPS.map(x => Math.round(x.minutes / 30) / 2);
  asks.push(['What happens if Solana stops?', ['No blocks are made and no transaction goes through until enough validators are back and agree on the last block.', `Mainnet ${link(`has stopped ${TIMES[MAINNET_STOPS.length] || `${word(MAINNET_STOPS.length)} times`}`, '/outages/')} since 2020, for between [[${Math.min(...hours)}]] and [[${Math.max(...hours)}]] hours, the last time in ${monthYear(MAINNET_STOPS[0].from)}.`]]);
  if (agave) asks.push(['What if there is a bug in the software?', [`About [[${num(agave)}%]] of the stake runs code that goes back to Agave. A bug that stops all of it ${agave >= STOPS ? 'stops finality, wherever the validators stand' : 'makes finality slower'}.`, ...(fire > 0.05 ? [`${link('Firedancer code', '/clients/')}, written from scratch, runs about [[${num(fire)}%]].`] : [])]]);
  if (amazon) asks.push(['Does Solana run on AWS?', [`${amazon[1] < 15 ? 'Only a small part of it' : 'A part of it'}: ${hostName(amazon[0])} hosts [[${num(v.provider_distribution?.[amazon[0]] || 0)}]] of [[${num(v.total)}]] validators with [[${one(amazon[1])}]] of the stake.`, `If all of Amazon failed, ${AFTER[failureOf(amazon[1])]}.`]]);
  const h = early?.hetzner;
  asks.push(['Has it ever happened?', [...(h ? [`On ${day(Date.parse('2022-11-02'))} Hetzner blocked its Solana servers, and [[${one(h.stake_pct)}]] of the stake was cut off.`] : []), `On ${day(Date.parse('2026-08-12'))} a wrong route took TeraSwitch offline for 31 minutes, with [[28.9%]] of the stake.`, `Solana did not stop ${h ? 'either time' : 'then'}.`], 'happened']);
  asks.push(['What happens to the blocks?', ['Validators take turns to make blocks, and more stake means more turns.', `The turns of those that are off pass empty: without ${top[0]} about [[${num(top[1])}]] of 100 blocks would be missing, and a transaction would wait for the next turn.`]]);
  asks.push(['How is it counted?', ['From the live stake, place, provider and client of every validator.', 'What is switched off is added up and compared with the two limits of Alpenglow: from 20% on finality gets slower, from 40% on it stops.', 'Real failures are seldom complete, so this is the worst case.']]);
  const rows = [['hosting provider', by.provider, (n) => n, v.provider_distribution], ['city', by.city, (n) => n, v.city_distribution], ['country', by.country, countryName, v.country_distribution]].flatMap(([kind, x, name, n]) => x.filter(([, p]) => p >= 0.5).map(([k, p]) => ({ what: name(k), kind, stake_pct: two(p), validators: n?.[k] ?? 0, if_it_fails: { ok: 'nothing changes', slow: 'finality gets slower', stop: 'finality stops' }[failureOf(p)] })));
  return {
    title: 'What would it take to stop Solana?', about: '40% of the stake offline at the same moment. Switch things off and see how close you get.', at: s.timestamp, epoch: s.epoch, asks, lead,
    table: { name: 'What happens if one of them fails', columns: [['what', 'What'], ['kind', 'Kind'], C.share, C.validators, ['if_it_fails', 'If all of it fails']], rows: [...rows].sort((a, b) => b.stake_pct - a.stake_pct).slice(0, 25), all: rows },
  };
}

// ---------- what hosts have announced ----------
const quiet = (t) => String(t ?? '').replace(/[\u0000-\u001f]+|\[\[|\]\]/g, ' ').trim();   // a title is written by others
const spanWords = (n) => { const a = Date.parse(n.from), b = n.to ? Date.parse(n.to) : null, d = (t) => day(t, false); return b == null ? `since ${d(a)}, ${clock(a)}` : d(a) === d(b) ? `on ${d(a)}, ${hm(a)} to ${hm(b)} UTC` : `from ${d(a)}, ${hm(a)}, to ${d(b)}, ${hm(b)} UTC`; };
const spotOf = (n) => ((n.cities || []).length ? ` in ${list(n.cities.map(c => inPlaceOf(townName(c.city), c.country_code)))}` : '');
const PARTS = { site: 'whole site', rack: 'single rack', backbone: 'line between sites', service: 'panel or service' };
function maintenance({ notices: doc, outages: o, before, summary }) {
  if (!doc?.notices) return null;
  const p = planOf(doc), f = foretold(o, before), here = (n) => Number(n.validators?.['mainnet-beta']) || 0, standing = (n) => (here(n) ? `[[${many(here(n), 'mainnet validator')}]] ${here(n) === 1 ? 'stands' : 'stand'} there` : ''), there = (n) => Object.values(n.validators || {}).some(v => v > 0), next = p.ahead.find(there) || p.ahead[0], names = p.pages.map(x => x.name), asks = [];
  const share = summary ? names.reduce((sum, n) => sum + (summary.metrics.validators.stake_by_provider?.[n] || 0), 0) : 0;
  const lead = [share >= 10 ? `The ${word(names.length)} hosts that announce their work hold [[${Math.round(share)}%]] of Solana's stake.` : `${up(word(names.length))} hosting providers announce their work on status pages.`, next ? `${next === p.ahead[0] ? 'Next' : 'Next for validators'}: ${hostName(next.provider)}${spotOf(next)} ${spanWords(next)}${here(next) ? (next === p.ahead[0] ? `, where [[${many(here(next), 'mainnet validator')}]] ${here(next) === 1 ? 'stands' : 'stand'}` : `, where [[${num(here(next))}]] of mainnet ${here(next) === 1 ? 'runs' : 'run'}`) : ''}.` : 'Nothing that can take validators offline is planned now.'];
  if (p.ahead.length > 1) lead.push(next === p.ahead[0] ? `${up(word(p.ahead.length - 1))} more ${p.ahead.length === 2 ? 'follows' : 'follow'} until ${day(Date.parse(p.ahead[p.ahead.length - 1].from), false)}.` : `${up(word(p.ahead.length))} notices about whole sites are known so far, the last one for ${day(Date.parse(p.ahead[p.ahead.length - 1].from), false)}.`);
  if (p.now.length) asks.push(['What is going on now?', p.now.map(n => `${hostName(n.provider)}${spotOf(n)}, since ${day(Date.parse(n.from), false)}: ${n.note ? quiet(n.note) : `"${quiet(plainTitle(n.title))}".${standing(n) ? ` ${standing(n)}.` : ''}`}`), 'now']);
  if (f) {
    const w = f.worst, off = w && (w.cities || []).length === 1 ? ` ${num(w.cities[0].validators)} of ${num(w.cities[0].of)} validators in ${cityName(w.cities[0].city)}` : w ? ` ${many(w.validators, 'validator')}` : '';
    asks.push(['Does planned work take validators down?', [`Sometimes. Since ${monthYear(f.since)} validators of ${list(f.providers.map(hostName))} have gone offline together [[${num(f.all)}]] times, and [[${num(f.planned)}]] of these were work that the provider had announced.`, ...(w && w.stake_pct >= 1 ? [`The largest, at ${hostName(w.provider)} on ${day(typeof w.start === 'number' ? w.start * 1000 : Date.parse(w.announced?.to || w.to || w.from))}, took${off} with [[${one(w.stake_pct)}]] of all stake.`] : []), 'An evening with work ahead is a good one to vote from a spare server.'], 'worth']);
  }
  asks.push(['How do I hear of it in time?', ['Put the calendar of your provider next to yours: Google, Apple and Outlook take it by its address, and it keeps itself up to date.', 'Or follow your validator: its feed warns you when work is announced in its city.'], 'calendar']);
  asks.push(['Which notices are shown here?', ['Work on a whole site, on its network or its power, where a validator can lose votes.', 'Notices about a single rack or about a line between two sites are folded, and those about panels and virtual servers matter to no running server.', 'The words are those of the provider, and SONDA only adds the city and who stands there.']]);
  const through = [...new Map(doc.notices.filter(n => n.by).map(n => [n.provider, n.by]))];   // hosts whose servers stand in the network of another one
  asks.push(['Which providers are read?', [`${list(names.map(hostName))}, once an hour.`, ...through.map(([a, b]) => `The servers of ${a} stand in the network of ${b}, so for them the page of ${b} is read.`), `Allnodes and most small hosts have no public status page that we know of. If yours has one, ${link('tell us', 'https://x.com/SondaNetwork')}.`]]);
  const rows = [...p.now, ...p.ahead, ...p.parts, ...p.over].map(n => { const hit = outageOf(n, o?.events); return { provider: n.provider, state: p.over.includes(n) ? 'over' : p.now.includes(n) ? 'now' : 'ahead', kind: n.kind, part: PARTS[n.part] || n.part, title: quiet(plainTitle(n.title)), from: n.from, to: n.to, cities: (n.cities || []).map(c => `${c.city}, ${c.country_code}`).join('; '), validators_mainnet: here(n), validators_testnet: Number(n.validators?.testnet) || 0, went_offline: hit ? hit.validators : null, status_page: n.url }; });
  const short = (t) => (t ? `${day(Date.parse(t), false)}, ${hm(Date.parse(t))}` : '');
  return {
    title: "What Solana's hosting providers have announced", about: `Planned work and failures of ${word(names.length)} hosts in one list, with a calendar.`, at: doc.meta?.updated, epoch: null, lead, asks,
    table: { name: 'Announced work and incidents', columns: [C.provider, ['title', 'What'], ['cities', 'Where'], ['from', 'From, UTC', short], ['to', 'To, UTC', short], ['validators_mainnet', 'Validators there', num], ['state', 'State']], rows: rows.filter(r => r.part === PARTS.site).slice(0, 40), all: rows },
  };
}

// ---------- side by side ----------
function sideBySide({ summary: s, cards }) {
  const v = s?.metrics?.validators, all = readCards(cards).map(fromCard);
  if (!v || all.length < 20) return null;
  const usual = usualCommission(all), four = usual == null ? null : quarters(all, usual), free = quarters(all, 0), year = (x) => `[[${x.toFixed(2)}%]]`, ends = (q) => [q[0].apy, q[3].apy], same = ([a, b]) => Math.abs(a - b) < 0.015, more = four && ends(four)[0] - ends(four)[1];
  return {
    title: 'Compare Solana validators',
    lead: ['Put up to four validators side by side: what reaches their stakers, how they vote, and how much of all stake one failure would take down together with them.', `On ${day(s.timestamp)} there are [[${num(v.total)}]] to choose from.`],
    asks: [
      ...(four ? [['Does a bigger validator pay more?', [same(ends(four)) ? 'No.' : Math.abs(more) < 0.1 ? 'Hardly.' : more > 0 ? 'A little at the moment.' : 'No, at the moment a smaller one does.',
        `Over the last 30 epochs, validators with a commission of ${pctShort(usual)} paid their stakers ${same(ends(four)) ? `${year(four[0].apy)} a year, the largest quarter of them and the smallest alike.` : `${year(four[0].apy)} a year in the largest quarter of them and ${year(four[3].apy)} in the smallest.`}`,
        ...(free ? [`Without a commission it was ${same(ends(free)) ? `${year(free[0].apy)}, again for large and small` : `${year(free[0].apy)} in the largest quarter and ${year(free[3].apy)} in the smallest`}.`] : [])], 'size']] : []),
      ['What should I compare?', ['First what reaches you: the commission, and whether the validator has raised it before.', 'Then how often it was offline or lost votes.', `And if you care about the network, how much of all stake shares its provider, city or country: its ${link('shared risk', '/methodology/#shared-risk')}.`], 'what'],
      ['What hardly matters?', ['The commission on MEV: in December 2026 all of MEV gave stakers less than 0.1% a year.', 'And the rank in a stake pool, which tells how that pool chooses, not what you get.'], 'little'],
      ['Which one is the best?', ['That depends on what matters to you.', 'SONDA marks the best figure of every row and gives no overall score. When all are equal, no figure has a mark.'], 'best'],
    ],
    table: four && {
      name: `Validators with a commission of ${pctShort(usual)}, in four groups by stake`, columns: [['group', 'By stake'], ['stake_from_sol', 'Stake from, SOL', num], ['stake_to_sol', 'to, SOL', num], ['validators', 'Validators', num], ['paid_a_year_pct', 'Paid a year', (x) => `${x.toFixed(2)}%`], ['online_90d_pct', 'Online, 90 days', (x) => `${x.toFixed(2)}%`], ['missed_votes_pct', 'Missed votes', (x) => pctShort(x, 3)]],
      rows: four.map(q => ({ group: q.name, commission_pct: usual, stake_from_sol: Math.round(q.from), stake_to_sol: Math.round(q.to), validators: q.validators, paid_a_year_pct: q.apy, online_90d_pct: q.online, missed_votes_pct: q.missed })),
    },
  };
}

// ---------- the week ----------
/** "London, GB" as a link to the validators there, by its short name. */
const spot = (key) => { const [, city, cc] = key.match(/^(.*), ([A-Z]{2})$/) || [null, key, '']; return cc ? link(townName(city), `/validators/?cluster=mainnet-beta&city=${encodeURIComponent(city)}`) : key; };
const pts = (v) => `[[${Math.abs(v) < 0.095 ? Math.abs(v).toFixed(2) : Math.abs(v).toFixed(1)}]]`, who = (x) => link(x.name || shortKey(x.identity || x.vote), `/validator/?id=${x.vote}`);
/** The words of a week; id is that of a finished one, null for the last seven days. */
export function weekPage({ week: doc }, id = null) {
  const w = weekOf(doc);
  if (!w || w.validators == null) return null;
  const [upC, downC] = [w.shares.city?.up?.[0], w.shares.city?.down?.[0]], [upP, downP] = [w.shares.provider?.up?.[0], w.shares.provider?.down?.[0]], loud = steep(w), pct_ = (v) => `${Number(v.toFixed(2))}%`;
  const lead = [`In the week from ${w.range}, [[${num(w.came.length)}]] ${w.came.length === 1 ? 'validator' : 'validators'} came to Solana, [[${num(w.left.length)}]] left and [[${num(w.moved.length)}]] moved, and [[${num(w.validators)}]] ${id ? 'ran at its end' : 'run now'}.`];
  if (upC && downC && upC.change >= 0.2 && downC.change <= -0.2) lead.push(`${spot(upC.name)} gained ${pts(upC.change)} points of all stake, ${spot(downC.name)} lost ${pts(downC.change)}.`);
  if (loud.length) lead.push(`${`[[${up(word(loud.length))}]] validator${loud.length === 1 ? '' : 's'}`} raised the commission to ${loud.length > 1 && loud.at(-1).to !== loud[0].to ? `[[${pct_(loud.at(-1).to)}]] or more` : `[[${pct_(loud[0].to)}]]`}.`);
  const asks = [];
  if (w.raised.length) asks.push(['Who raised the commission?', [`${list([...w.raised].sort((a, b) => b.stake_sol - a.stake_sol).slice(0, 8).map(x => `${who(x)} from [[${pct_(x.from)}]] to [[${pct_(x.to)}]]`))}${w.raised.length > 8 ? `, and ${num(w.raised.length - 8)} more` : ''}.`, 'The rewards of an epoch are paid by the commission that stood when the epoch before it began, so stakers have at least one epoch to leave.']]);
  if (upP && downP) asks.push(['Which hosts gained and which lost?', [`${hostName(upP.name)} gained ${pts(upP.change)} points of the stake and has [[${one(upP.stake_pct[1])}]].`, `${hostName(downP.name)} lost ${pts(downP.change)} and has [[${one(downP.stake_pct[1])}]].`]]);
  if (w.outages.length) asks.push(['Did validators fail together?', w.outages.slice(0, 4).map(e => `On ${day(e.start * 1000)}, [[${num(e.validators)}]] validators at ${hostName(e.provider)} went silent together for ${num(e.minutes)} ${e.minutes === 1 ? 'minute' : 'minutes'}, with [[${one(e.stake_pct)}]] of the stake.`)]);
  if (w.opened.length) asks.push(['What is new in the protocol?', [`${w.opened.length === 1 ? 'One new rule' : `${up(word(w.opened.length))} new rules`} went live on mainnet: ${list(w.opened.slice(0, 6).map(g => `${g.title}${g.simds?.length ? ` (SIMD-${g.simds.join(', SIMD-')})` : ''}`))}.`]]);
  const events = weekEvents(w);
  return {
    title: id ? `Solana validators, ${w.range}` : 'Solana validators this week', about: `Who came, who left, who moved and who raised the commission, ${w.range.replace(/ \d{4}$/, '')}.`, at: `${w.meta.to}T00:00:00Z`, epoch: w.meta.to_epoch, lead, asks,
    table: { name: 'Everything that happened', columns: [['date', 'Date'], ['what', 'What'], C.name, ['from', 'From'], ['to', 'To'], C.stake], rows: events.slice(0, 100).map(e => ({ ...e, name: e.name || shortKey(e.vote_account), href: `/validator/?id=${e.vote_account}` })), all: events.map(e => ({ ...e, name: e.name || shortKey(e.vote_account) })) },
  };
}

export const WORDS = {
  '/': { file: 'overview', read: { summary: `${NOW}network_summary` }, say: overview },
  '/datacenters/': { file: 'datacenters', read: { summary: `${NOW}network_summary`, trends: `${PAST}trends`, cards: `${NOW}cards` }, say: datacenters },
  '/validators/': { file: 'validators', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: validators },
  '/where/': { file: 'where', read: { outages: `${PAST}outages`, summary: `${NOW}network_summary` }, say: where },
  '/history/': { file: 'history', read: { trends: `${PAST}trends`, moves: `${PAST}moves` }, say: history },
  '/endpoints/': { file: 'endpoints', read: { infra: `${NOW}infrastructure`, endpoints: `${PAST}endpoints`, summary: `${NOW}network_summary` }, say: endpoints },
  '/jito-stake-pool/': { file: 'jito-stake-pool', read: { jito: `${NOW}jito` }, say: jito },
  ...Object.fromEntries(PLACES.map(cc => [placePath(cc), { file: placePath(cc).slice(1, -1), read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: inPlace(cc) }])),
  '/decentralization/': { file: 'decentralization', read: { summary: `${NOW}network_summary`, trends: `${PAST}trends`, pace: `?${PAST}pace` }, say: decentralization },
  '/clients/': { file: 'clients', read: { trends: `${PAST}trends` }, say: clientsPage },
  '/missed-votes/': { file: 'missed-votes', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards`, sfdp: `${NOW}sfdp` }, say: missedVotes },
  '/who-hears-whom/': { file: 'who-hears-whom', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards`, unheard: `${NOW}unheard` }, say: whoHears },
  '/compare/': { file: 'compare', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: sideBySide },
  '/staking-rewards/': { file: 'staking-rewards', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: stakingRewards },
  '/jagpool/': { file: 'jagpool', read: { jag: `${NOW}jagpool` }, say: jagPool },
  '/upgrades/': { file: 'upgrades', read: { summary: `${NOW}network_summary`, releases: `${PAST}releases`, calendar: '?calendar' }, say: upgradesPage },
  '/sfdp/': { file: 'sfdp', read: { summary: `${NOW}network_summary`, sfdp: `?${NOW}sfdp`, cards: `?${NOW}cards`, updates: `?${PAST}updates` }, say: sfdpPage },
  '/validator-location/': { file: 'validator-location', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards`, pace: `?${PAST}pace` }, say: validatorLocation },
  '/inflation-cut/': { file: 'inflation-cut', read: { summary: `${NOW}network_summary`, releases: `${PAST}releases` }, say: inflationCut },
  '/join/': { file: 'join', read: Object.fromEntries(JOIN.map(([key, cluster]) => [key, joinFile(cluster)])), say: joinPage },
  '/validator-earnings/': { file: 'validator-earnings', read: { summary: `${NOW}network_summary`, survival: `?${PAST}survival` }, say: validatorEarnings },
  '/moving/': { file: 'moving', read: { move: `${PAST}after_move`, stake: `${PAST}what_followed`, blocks: `?${PAST}block_income`, survival: `?${PAST}survival`, summary: `?${NOW}network_summary` }, say: moving },
  '/departures/': { file: 'departures', read: { departures: `${PAST}departures` }, say: departures },
  '/map/': { file: 'map', read: { trends: `${PAST}trends` }, say: mapPage },
  '/what-if/': { file: 'what-if', read: { summary: `${NOW}network_summary`, trends: `?${PAST}trends`, halts: `?${PAST}halts` }, say: whatIf },
  '/maintenance/': { file: 'maintenance', read: { notices: 'notices', outages: `?${PAST}outages`, before: `?${PAST}past_outages`, summary: `?${NOW}network_summary` }, say: maintenance },
  '/week/': { file: 'week', read: { week: `${PAST}week` }, say: (data) => weekPage(data) },
  '/post-quantum/': { file: 'post-quantum', read: { summary: `${NOW}network_summary`, community: 'current/alpenglow-community/network_summary', releases: `${PAST}releases` }, say: postQuantum },
};

/** The words of a page with its address, the time of the data and its epoch; null when there is nothing to say. */
export function wordsOf(path, data) {
  const page = WORDS[path], w = page?.say(data);
  if (!w) return null;
  return { ...w, about: w.about ?? ABOUT[path] ?? null, file: page.file, page: `${SITE}${path}`, at: new Date(w.at ?? data.summary?.timestamp).toISOString(), epoch: w.epoch ?? data.summary?.epoch ?? null };
}
