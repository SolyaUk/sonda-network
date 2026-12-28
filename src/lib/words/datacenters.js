/** Words of /datacenters: hosting providers. */
import { readCards } from '../cards.js';
import { sharesThen } from '../history.js';
import { C, day, hostName, known, list, NOW, num, one, PAST, providerLink, shares, speaker, stakeOf, two } from './base.js';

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

export const PAGES = {
  '/datacenters/': { file: 'datacenters', read: { summary: `${NOW}network_summary`, trends: `${PAST}trends`, cards: `${NOW}cards` }, say: datacenters },
};
export const wordsOf = speaker(PAGES);
