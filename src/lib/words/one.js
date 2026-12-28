/** A few sentences about one validator or one hosting provider, for the previews of links. */
import { cardName, pctShort, townOf } from '../cards.js';
import { townName } from '../countries.js';
import { day, inPlaceOf, link, list, many, num, one, providerLink, SITE, slug, sol, VALIDATOR_COLUMNS, validatorRow } from './base.js';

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
