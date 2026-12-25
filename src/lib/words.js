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
import { cardName, pctShort, readCards, shortKey, townOf } from './cards.js';
import { countryName, inSentence } from './countries.js';
import { endpointName, endpointRows } from './endpoint-rows.js';
import { changeText, pct as jitoPct, verdictOf } from './jito.js';
import { sharesThen, timesOf } from './history.js';
import { ENOUGH, STEADY } from './place-limits.js';
import { spanText } from './status.js';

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

const stakeOf = (s) => { const v = s.metrics.cluster_health?.total_active_stake; return v ? Number(v) / 1e9 : null; };
const coefficient = (s, what) => s.metrics.validators.decentralization?.current?.[`nakamoto_${what}`]?.value ?? null;

// Columns of tables: [key, heading, how a value reads]; a value without a reader is a word
const C = {
  provider: ['provider', 'Provider'], city: ['city', 'City'], country: ['country', 'Country'], name: ['name', 'Validator'],
  share: ['stake_pct', 'Share of stake', one], stake: ['stake_sol', 'Stake', sol], validators: ['validators', 'Validators', num], cities: ['cities', 'Cities', num],
  change: ['change_30d_points', 'Change in 30 days, points', points],
};

// ---------- overview ----------
function overview({ summary: s }) {
  const v = s.metrics.validators, countries = shares(v.stake_by_country), city = shares(v.stake_by_city)[0], provider = shares(v.stake_by_provider)[0], stake = stakeOf(s);
  const where = Object.keys(v.country_distribution || {}).filter(known).length;
  if (countries.length < 4 || !city || !provider || !stake) return null;
  const lead = [`On ${day(s.timestamp)}, [[${num(v.total)}]] validators in [[${where}]] countries keep Solana running with [[${sol(stake)}]] of stake.`,
    `${up(inSentence(countries[0][0]))} holds [[${one(countries[0][1])}]] of it, ${list(countries.slice(1, 4).map(([c, p]) => `${inSentence(c)} [[${one(p)}]]`))}.`,
    `One city, ${cityName(city[0])}, has [[${one(city[1])}]], and one hosting provider, ${provider[0]}, has [[${one(provider[1])}]].`];
  const n = coefficient(s, 'validator'), p = coefficient(s, 'provider'), c = coefficient(s, 'city');
  return {
    title: 'Solana validators by country', lead,
    asks: n && p && c ? [['How decentralized is Solana?', [`[[${num(n)}]] validators together hold a third of the stake.`, `So ${p === 1 ? `does one hosting provider, ${provider[0]}` : `do [[${word(p)}]] hosting providers`}, and so ${c === 1 ? `does [[one]] city, ${cityName(city[0])}` : `do [[${word(c)}]] cities`}.`]]] : [],
    table: { name: 'Validators and stake by country', columns: [C.country, C.share, C.stake, C.validators], rows: countries.filter(([cc]) => v.country_distribution?.[cc]).map(([cc, pct]) => ({ country: countryName(cc), country_code: cc, stake_pct: two(pct), stake_sol: Math.round((stake * pct) / 100), validators: v.country_distribution[cc], href: `/validators/?country=${cc}` })) },
  };
}

// ---------- datacenters ----------
function datacenters({ summary: s, trends, cards }) {
  const v = s.metrics.validators, all = shares(v.stake_by_provider), stake = stakeOf(s), then = sharesThen(trends, 'provider');
  if (all.length < 6 || !stake) return null;
  const five = all.slice(0, 5), hosts = Object.keys(v.provider_distribution || {}).filter(known).length, rows = readCards(cards);
  const lead = [`On ${day(s.timestamp)}, Solana validators run at [[${num(hosts)}]] hosting providers.`,
    `Five of them hold [[${one(five.reduce((a, [, p]) => a + p, 0))}]] of the stake: ${list(five.map(([n, p]) => `${n} [[${one(p)}]]`))}.`];
  // a change is told with the shares as they are shown, one digit after the point
  const moved = then ? [...new Set([...all.map(([n]) => n), ...Object.keys(trends.by.provider).filter(known)])].map(n => [n, (v.stake_by_provider[n] || 0) - then.of(n)]).sort((a, b) => b[1] - a[1]) : [];
  if (moved.length && moved[0][1] >= 0.05 && moved[moved.length - 1][1] <= -0.05) lead.push(`In the last 30 days ${moved[0][0]} gained the most ([[${points(moved[0][1])}]] points) and ${moved[moved.length - 1][0]} lost the most ([[${points(moved[moved.length - 1][1])}]]).`);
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
  const v = s.metrics.validators, rows = readCards(cards), voting = rows.filter(r => !r.delinquent), off = v.total_all - v.total;
  if (rows.length < 10) return null;
  const middle = median(voting.map(r => r.commission_pct)), free = voting.filter(r => r.commission_pct === 0).length, k = v.checks;
  const lead = [`On ${day(s.timestamp)}, [[${num(v.total)}]] validators are online on Solana${off > 0 ? ` and [[${num(off)}]] more are registered but offline` : ''}.`,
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
  const lead = [`${name} is a ${main ? 'Solana validator' : `validator ${KIND[cluster]}`}${city ? ` in ${city}` : ''}${r.provider ? `, hosted by ${r.provider}` : ''}.`];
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
  for (const r of mine) { const c = townName(townOf(r)); if (c) by.set(c, (by.get(c) || 0) + (r.stake_sol || 0)); }
  const cities = [...by].sort((a, b) => b[1] - a[1]), part = (v) => one((100 * v) / (stake || 1));
  const lead = [`${name} hosts [[${num(mine.length)}]] ${main ? 'Solana ' : ''}validator${mine.length === 1 ? '' : 's'}${main ? '' : ` ${KIND[cluster]}`} with [[${sol(stake)}]], [[${one(pct)}]] of all stake${cities.length > 1 ? `, in ${num(cities.length)} cities` : cities.length ? `, in ${cities[0][0]}` : ''}.`];
  if (cities.length > 1 && stake) lead.push(`Most of it is in ${list(cities.slice(0, 3).map(([c, v]) => `${c} (${part(v)})`))}.`);
  const seen = outages?.events?.filter(e => e.provider === name || e.chain?.networks?.some(n => n.provider === name)), since = outages?.since ? day(Date.parse(outages.since)) : '';
  if (seen && since) {
    if (seen.length) lead.push(`Since ${since} several of its validators went offline together ${seen.length === 1 ? 'once' : seen.length === 2 ? 'twice' : many(seen.length, 'time')}, for ${seen.length === 1 ? '' : 'up to '}${many(Math.max(...seen.map(e => e.chain?.minutes ?? e.minutes)), 'minute')}.`);
    else if (mine.length > 2) lead.push(`Since ${since} SONDA has not seen several of its validators go offline together.`);
  }
  const tail = main ? '' : `&cluster=${cluster}`;
  return { title: `Validators at ${name}`, lead, asks: [], page: `${SITE}/datacenter/?provider=${slug(name)}${tail}`, at: meta.timestamp, table: { name: `Validators at ${name}`, columns: VALIDATOR_COLUMNS.filter(c => c[0] !== 'provider' && (main || !/commission/.test(c[0]))), rows: mine.map(r => { const x = validatorRow(r); return { ...x, href: `${x.href}${tail}` }; }) } };
}

// ---------- where to run ----------
/** The first lines of /where/: how different places are, how many there are and how many are good at everything. average: shared risk of the network. */
export function placesLead(places, average) {
  const enough = places.filter(p => p.watched >= ENOUGH), told = enough.filter(p => p.shared_fate_pct != null && p.validators >= ENOUGH && known(p.provider) && p.city).sort((a, b) => a.shared_fate_pct - b.shared_fate_pct);
  const best = enough.filter(p => p.shared_fate_pct != null && average != null && p.shared_fate_pct < average && p.offline_90d_min != null && p.offline_90d_min <= STEADY && p.events === 0), out = [];
  const at = (p) => `${p.provider} in ${cityName(p.city)}`, few = [];
  for (const p of told) if (few.length < 2 && !few.some(q => q.city === p.city)) few.push(p);
  if (told.length > 5) {
    const most = told[told.length - 1];
    out.push(`A validator at ${at(most)} shares its provider or its country with [[${one(most.shared_fate_pct)}]] of all Solana stake.`, `At ${list(few.map((p, i) => `${i ? 'at ' : ''}${at(p)}${i ? '' : ' it is'} [[${one(p.shared_fate_pct)}]]`))}.`);
  }
  out.push(`Of [[${num(enough.length)}]] places with enough validators to compare, [[${num(best.length)}]] pass every check: the shared risk is below the average, nodes are rarely offline and never went down together.`);
  return out;
}
function where({ outages, summary }) {
  const all = outages?.places || [], enough = all.filter(p => p.shared_fate_pct != null && p.validators >= ENOUGH && known(p.provider) && p.city).sort((a, b) => a.shared_fate_pct - b.shared_fate_pct);
  if (enough.length < 8) return null;
  return {
    title: 'Places for a Solana node compared', at: outages.meta?.updated, epoch: outages.meta?.to_epoch,
    lead: placesLead(all, summary?.metrics?.validators?.decentralization?.shared_fate?.pct ?? null),
    asks: [['What is shared risk?', ['It is the part of all stake that stands at the same provider or in the same country. If that provider fails or that country cuts the network off, all of it goes offline together. The smaller it is, the more a new node adds to the network.']]],
    table: {
      name: 'Places with three validators or more, the lowest shared risk first',
      columns: [C.provider, C.city, C.country, ['shared_risk_pct', 'Shared risk', one], ['offline_90d_min', 'Offline in 90 days, median node', (v) => spanText(v)], ['outages_together', 'Outages of several nodes since May 2026', num], C.validators],
      rows: enough.map(p => ({ provider: p.provider, city: p.city, country: countryName(p.country_code), country_code: p.country_code, shared_risk_pct: p.shared_fate_pct, offline_90d_min: p.offline_90d_min, outages_together: p.events, validators: p.validators, href: `${providerLink(p.provider)}&city=${encodeURIComponent(p.city)}` })),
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
  lead.push(`Between ${day(a, !sameYear)} and ${day(b)} ${whose(inSentence(up1.k))} share of Solana stake ${went(up1)} from [[${one(up1.was)}]] to [[${one(up1.now)}]], and ${whose(inSentence(down1.k))} ${went(down1)} from [[${one(down1.was)}]] to [[${one(down1.now)}]].`);
  lead.push(`Among hosting providers ${up2.k} gained the most ([[${points(up2.d)}]] points) and ${down2.k} lost the most ([[${points(down2.d)}]]).`);
  const fresh = (moves?.moves || []).filter(x => !x.returns), movers = new Set(fresh.map(x => x.vote)).size;
  if (fresh.length) lead.push(`[[${num(movers)}]] validators have moved to a new place since ${day(own[0], new Date(own[0]).getUTCFullYear() !== new Date(b).getUTCFullYear() || !sameYear)}, ${num(fresh.length)} moves in all.`);
  const big = (x) => [...x].sort((p, q) => q.now - p.now), place = big(city)[0], host = big(provider)[0], count = [...(old?.validators || []), ...(t.lines?.validators || [])], since = `${MONTHS[new Date(a).getUTCMonth()]}${sameYear ? '' : ` ${new Date(a).getUTCFullYear()}`}`;
  const says = [`By place ${place.d > 1 ? 'it is getting more crowded' : place.d < -1 ? 'it is getting less crowded' : 'little has changed'}: ${cityName(place.k)} had [[${one(place.was)}]] of the stake in ${since} and has [[${one(place.now)}]] now.`,
    `The largest hosting provider, ${host.k}, went from [[${one(host.was)}]] to [[${one(host.now)}]].`];
  // the two largest hosts of every epoch together: where they are now and when they had the most
  const two = times.map((_, i) => { const v = provider.map(x => x.all[i] || 0).sort((p, q) => q - p); return v[0] + v[1]; }), most = Math.max(...two), when = new Date(times[two.indexOf(most)]);
  if (old && most - two[n] >= 2) says.push(`The two largest together had [[${one(most)}]] in ${MONTHS[when.getUTCMonth()]} ${when.getUTCFullYear()} and have [[${one(two[n])}]] now.`);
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
      rows: rows.sort((x, y) => x.group.localeCompare(y.group) || x.region.localeCompare(y.region)).map(r => ({ service: endpointName(r), region: r.city || r.label || r.region, country_code: r.cc || null, provider: r.host || null, state: r.up == null ? 'not checked' : r.up ? 'answers' : 'does not answer', up_30d_pct: r.past?.up_30d_pct ?? null, up_90d_pct: r.past?.up_90d_pct ?? null, down_90d_min: r.past?.down_90d_min ?? null })),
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
};

/** The words of a page with its address, the time of the data and its epoch; null when there is nothing to say. */
export function wordsOf(path, data) {
  const page = WORDS[path], w = page?.say(data);
  if (!w) return null;
  return { ...w, file: page.file, page: `${SITE}${path}`, at: new Date(w.at ?? data.summary?.timestamp).toISOString(), epoch: w.epoch ?? data.summary?.epoch ?? null };
}
