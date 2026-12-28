/** Words of the homepage. */
import { STOPS as MAINNET_STOPS } from '../../data/mainnet-outages.js';
import { countryName, inSentence, placePath } from '../countries.js';
import { failureOf } from '../decentralization.js';
import { findFeature, INFLATION, USUAL } from '../upgrades.js';
import { C, cityLink, cityName, coefficient, day, hostName, inPlaceOf, known, link, monthYear, NOW, num, one, PQ_PLAN, shares, sol, speaker, stakeOf, two, up, word } from './base.js';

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

export const PAGES = {
  '/': { file: 'overview', read: { summary: `${NOW}network_summary` }, say: overview },
};
export const wordsOf = speaker(PAGES);
