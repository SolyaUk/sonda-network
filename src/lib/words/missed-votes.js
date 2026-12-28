/** Words of /missed-votes. */
import { cardName, pctShort, readCards, townOf } from '../cards.js';
import { countedByVotes, limitsOf, mayMiss, votesShare } from '../sfdp.js';
import { C, day, link, NOW, num, speaker } from './base.js';

/** What the Foundation's program asks of the votes from January on, and how many of its validators had them, in sentences. */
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

export const PAGES = {
  '/missed-votes/': { file: 'missed-votes', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards`, sfdp: `${NOW}sfdp` }, say: missedVotes },
};
export const wordsOf = speaker(PAGES);
