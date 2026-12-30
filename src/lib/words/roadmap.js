/** Words of /roadmap: what is planned for Solana in 2027 and how far each change is. */
import { GROUPS, SOURCES, STATIONS } from '../../data/roadmap.js';
import { roadmapOf } from '../roadmap.js';
import { proposalLink } from '../upgrades.js';
import { day, link, list, NOW, num, one, PAST, speaker, two, up, word } from './base.js';
import { releaseDates } from './upgrades.js';

/** Where a change is, as the end of a sentence. */
export function stateText(x) {
  if (x.at === 4) return x.steps ? `[[${x.steps.on} of ${x.steps.of}]] steps are live${x.since ? `, the last since ${day(x.since)}` : ''}` : `${x.part ? 'the first part is ' : ''}live${x.since ? ` since [[${day(x.since)}]]` : ''}`;
  if (x.at === 3) return `next in line, [[${one(x.ready)}]] of the stake is ready`;
  if (x.at === 2) return `in the software of validators with [[${one(x.ready)}]] of the stake`;
  return x.at === 1 ? `${x.simds.length > 1 ? `${x.simds.length} proposals` : 'a proposal'} since ${day(x.proposed)}` : 'announced, no proposal with a number yet';
}
const are = (n, rest) => `[[${word(n)}]] ${n === 1 ? 'is' : 'are'} ${rest}`;

function roadmap({ summary: s, releases, calendar }) {
  const r = roadmapOf(s, releases);
  if (!r) return null;
  const [announced, proposal, software, next, live] = r.stations.map(x => x.length), partly = r.stations[4].filter(x => x.part).length, soon = releaseDates(calendar, s.metrics.upgrades, Date.parse(s.timestamp)), a = r.ages, group = new Map(GROUPS);
  const parts = [
    live && are(live, partly === live ? 'live in part' : partly ? `live, ${word(partly)} of them in part` : 'live'), next && are(next, 'next in line'), software && are(software, 'in the software of validators already'),
    proposal && are(proposal, `proposal${proposal === 1 ? '' : 's'}`.replace(/^proposal$/, 'a proposal')), announced && `[[${word(announced)}]] ${announced === 1 ? 'has' : 'have'} only been announced`,
  ].filter(Boolean);
  return {
    title: "Solana's roadmap for 2027", about: 'What is planned and how far each change is, by the chain and the releases.',
    lead: [`Of [[${num(r.items.length)}]] big changes ahead of Solana, ${list(parts)}.`, `Their authors plan [[${num(r.planned)}]] of them for 2027.`],
    asks: [
      ["What is on Solana's roadmap for 2027?", ['Anza, which writes the software that most validators run, named four goals in November 2026: twice the capacity, more for programs, faster blocks with clearer rules for the order of transactions, and a simpler protocol.', 'In December the Solana Foundation added quantum-resistant signatures, planned for February.'], 'what'],
      ...(soon.length ? [['When is the next Solana upgrade?', [...soon, `Every date, and a calendar to take along: ${link('what comes next', '/upgrades/')}.`]]] : []),
      ...(a ? [['How long does a change take, from the proposal to mainnet?', [`About [[${word(Math.round(a.half / 30.44))} months]].`, `Of the [[${num(a.days.length)}]] proposals that went live since May 2024, half took longer than [[${num(a.half)} days]]. The fastest needed ${num(a.fastest.days)} days, the slowest ${num(a.slowest.days)}.`, 'Only those that went live are counted here, not those that still wait or were refused.'], 'long']] : []),
      ['What will validators have to do?', [`Two of these changes need the withdrawer key of the vote account. One ${link('writes the location of the validator', '/validator-location/')} into that account, the other ${link('registers a second key', proposalLink('0772'))}, for finality that a quantum computer cannot forge.`, 'By both proposals there is no vote without it in the end.', 'Check today that you know where that key is.'], 'validators'],
      ['What do the five steps mean?', STATIONS.map(([, name, means]) => `${name}: ${means.replace(/^./, c => c.toLowerCase())}`), 'steps'],
      ['Whose dates are these?', ['Of the authors of each change. Where nobody has named a date, there is none.', 'How far a change is, SONDA counts from the chain and from the versions that validators run.']],
    ],
    table: {
      name: 'Every change and where it is now', columns: [['change', 'What changes'], ['proposal', 'Proposal'], ['planned_for', 'Planned for'], ['where_it_is', 'Where it is now']],
      rows: r.items.map(x => ({
        change: x.what, meaning: x.more, for: group.get(x.group), proposal: x.simds.map(n => `SIMD-${n}`).join(', ') || null, planned_for: x.promised, where_it_is: up(stateText(x).replace(/\[\[(.+?)\]\]/g, '$1')),
        ready_stake_pct: two(x.ready), steps_live: x.steps?.on ?? null, steps_of: x.steps?.of ?? null, live_since: x.at === 4 ? x.since : null, proposed: x.proposed, source: SOURCES[x.source]?.[1] ?? (x.simds[0] ? proposalLink(x.simds[0]) : null),
      })),
    },
  };
}

export const PAGES = {
  '/roadmap/': { file: 'roadmap', read: { summary: `${NOW}network_summary`, releases: `${PAST}releases`, calendar: '?calendar' }, say: roadmap },
};
export const wordsOf = speaker(PAGES);
