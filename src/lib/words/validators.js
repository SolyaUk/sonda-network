/** Words of /validators. */
import { pctShort, readCards } from '../cards.js';
import { day, NOW, num, one, speaker, VALIDATOR_COLUMNS, validatorRow } from './base.js';

const median = (a) => { const v = a.filter(x => x != null).sort((x, y) => x - y), m = v.length >> 1; return !v.length ? null : v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };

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

export const PAGES = {
  '/validators/': { file: 'validators', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: validators },
};
export const wordsOf = speaker(PAGES);
