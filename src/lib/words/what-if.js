/** Words of /what-if. */
import { STOPS as MAINNET_STOPS } from '../../data/mainnet-outages.js';
import { codeShare } from '../clients.js';
import { closest, closestSays } from '../closest.js';
import { countryName, inSentence, townName } from '../countries.js';
import { failureOf, STOPS } from '../decentralization.js';
import { clientLines } from '../past-lines.js';
import { fewestOf } from '../what-if.js';
import { C, cityLink, day, hostName, inPlaceOf, link, list, monthYear, NOW, num, one, PAST, shares, speaker, TIMES, two, up, word } from './base.js';

const coefficient40 = (s) => s.metrics.validators.decentralization?.current?.superminority_validator_40?.value ?? null;
const AFTER = { ok: 'blocks would go on becoming final as before', slow: 'blocks would take longer to become final, and the network would not stop', stop: 'new blocks would stop becoming final' };

function whatIf({ summary: s, trends: t, early, halts }) {
  const v = s.metrics.validators, by = { provider: shares(v.stake_by_provider), city: shares(v.stake_by_city), country: shares(v.stake_by_country) }, top = by.provider[0], second = s.metrics.second_servers?.if_it_goes_dark?.providers?.find(x => x.provider === top[0] && x.elsewhere_pct > 0.05), end = t?.epochs?.length - 1, amazon = by.provider.find(([n]) => /^amazon/i.test(n));
  const lines = t?.by?.client ? clientLines(t) : null, agave = lines ? codeShare(lines, 'agave', end) + codeShare(lines, 'both', end) : 0, fire = lines ? codeShare(lines, 'firedancer', end) : 0, need = Object.fromEntries(Object.entries(by).map(([k, x]) => [k, fewestOf(x)])), most = coefficient40(s);
  const few = (k, one_, many_2, name) => { const x = need[k]; return x ? { one: x.list.length === 1, head: x.list.length === 1 ? `one ${one_}` : `${word(x.list.length)} ${many_2}`, who: `${list(x.list.map(([n]) => name(n)))} with [[${one(x.pct)}]]` } : null; };
  const ways = [few('provider', 'hosting provider', 'hosting providers', hostName), few('city', 'city', 'cities', cityLink), few('country', 'country', 'countries', (cc) => inPlaceOf(inSentence(cc), cc))].filter(Boolean), asks = [], alone = ways.find(w => w.one), hosts = need.provider?.list || [], near = closest(halts);
  const lead = [alone ? `${up(alone.head)} has that much: ${alone.who}.` : `No hosting provider, city or country has that much alone: the largest provider, ${hostName(top[0])}, has [[${one(top[1])}]].`, ...(hosts.length === 2 ? [`Two can be enough: ${hostName(hosts[0][0])} and ${hostName(hosts[1][0])} together have [[${one(need.provider.pct)}]].`] : hosts.length > 2 ? [`It takes the ${word(hosts.length)} largest together.`] : [])];
  asks.push(['How many does it take?', [...(ways.length ? [`${up(ways[0].head)} ${ways[0].one ? 'has' : 'have'} 40% or more, ${ways[0].who}.`] : []), ...(ways.length > 1 ? [`So ${ways[1].one ? 'does' : 'do'} ${ways.slice(1).map(w => `${w.head}, ${w.who}`).join(', and ')}.`] : []), ...(most ? [`Of single validators it takes the [[${num(most)}]] largest.`] : [])], 'take']);
  asks.push(['Can one hosting provider stop Solana?', [`${failureOf(top[1]) === 'stop' ? 'Yes.' : 'Not today.'} Without ${hostName(top[0])} ${AFTER[failureOf(top[1])]}: one round of votes needs 80% of the stake, two rounds need 60%.`, ...(second ? [`For [[${second.elsewhere_pct.toFixed(1)}]] of its ${one(second.stake_pct)} a node waits at another host right now, but ${link('it does not take over by itself', '/spare-server/#self')}.`] : []), ...(early?.amazon ? [`In ${monthYear(early.amazon.most_date)} it was different: Amazon alone had [[${one(early.amazon.most_pct)}]] of the stake, and a third was enough to stop the network then.`] : [])]]);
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
  asks.push(['How is it counted?', ['From the live stake, place, provider and client of every validator.', 'What is switched off is added up and compared with the two limits of Alpenglow: from 20% on finality gets slower, from 40% on it stops.', 'Real failures are seldom complete, so this is the worst case. A node that waits on a server elsewhere is counted apart, because somebody has to switch it.']]);
  const rows = [['hosting provider', by.provider, (n) => n, v.provider_distribution], ['city', by.city, (n) => n, v.city_distribution], ['country', by.country, countryName, v.country_distribution]].flatMap(([kind, x, name, n]) => x.filter(([, p]) => p >= 0.5).map(([k, p]) => ({ what: name(k), kind, stake_pct: two(p), validators: n?.[k] ?? 0, if_it_fails: { ok: 'nothing changes', slow: 'finality gets slower', stop: 'finality stops' }[failureOf(p)] })));
  return {
    title: 'What would it take to stop Solana?', about: '40% of the stake offline at the same moment. Switch things off and see how close you get.', at: s.timestamp, epoch: s.epoch, asks, lead,
    table: { name: 'What happens if one of them fails', columns: [['what', 'What'], ['kind', 'Kind'], C.share, C.validators, ['if_it_fails', 'If all of it fails']], rows: [...rows].sort((a, b) => b.stake_pct - a.stake_pct).slice(0, 25), all: rows },
  };
}

export const PAGES = {
  '/what-if/': { file: 'what-if', read: { summary: `${NOW}network_summary`, trends: `?${PAST}trends`, halts: `?${PAST}halts` }, say: whatIf },
};
export const wordsOf = speaker(PAGES);
