/** Words of /in/<country or city>. */
import { PLACES } from '../../data/places.js';
import { readCards, townOf } from '../cards.js';
import { countryName, inSentence, placePath, townName } from '../countries.js';
import { day, hostName, list, monthYear, NOW, num, one, shares, sol, speaker, stakeOf, up, VALIDATOR_COLUMNS, validatorRow, word } from './base.js';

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

export const PAGES = {
  ...Object.fromEntries(PLACES.map(cc => [placePath(cc), { file: placePath(cc).slice(1, -1), read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: inPlace(cc) }])),
};
export const wordsOf = speaker(PAGES);
