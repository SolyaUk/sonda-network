/** Words of /maintenance. */
import { plainTitle } from '../notices.js';
import { townName } from '../countries.js';
import { foretold, outageOf, planOf } from '../maintenance.js';
import { C, cityName, clock, day, hm, hostName, inPlaceOf, link, list, many, monthYear, NOW, num, one, PAST, speaker, up, word } from './base.js';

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

export const PAGES = {
  '/maintenance/': { file: 'maintenance', read: { notices: 'notices', outages: `?${PAST}outages`, before: `?${PAST}past_outages`, summary: `?${NOW}network_summary` }, say: maintenance },
};
export const wordsOf = speaker(PAGES);
