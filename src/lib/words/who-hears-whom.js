/** Words of /who-hears-whom. */
import { DOCS, ENDS, RESTART } from '../../data/lost-votes.js';
import { cardName, pctShort, readCards, townOf } from '../cards.js';
import { couples, pairsOf, partnersOf, partOfLost, withHub } from '../pairs.js';
import { link, NOW, num, speaker } from './base.js';

function whoHears({ summary: s, cards, unheard }) {
  const e = pairsOf(unheard), rows = readCards(cards), card = new Map(rows.map(r => [r.vote, r]));
  if (!e || !rows.length) return null;
  const list2 = couples(e.pairs), share = new Map(), at = (v) => card.get(v), town = (v) => (at(v) ? `${townOf(at(v))}|${at(v).country_code}` : ''), when = `${e.full ? 'In epoch' : 'So far in epoch'} [[${e.epoch}]],`;
  for (const p of e.pairs) share.set(p.validator, (share.get(p.validator) || 0) + ((at(p.leader)?.stake_pct || 0) * p.lost) / (p.of || 1));
  const losses = [...share.values()].filter(Boolean).sort((a, b) => a - b), middle = losses[Math.floor(losses.length / 2)], near = list2.filter(x => town(x.a) && town(x.a) === town(x.b)).length, far = list2.filter(x => at(x.a) && at(x.b) && at(x.a).country_code !== at(x.b).country_code).length;
  const hub = withHub(list2, partnersOf(e.pairs)), got = e.left_out_pct == null ? null : 100 - e.left_out_pct, cost = e.cost_sol >= 0.5 ? num(e.cost_sol) : null, part = partOfLost(e, (v) => at(v)?.stake_pct), dear = list2[0]?.cost_sol, small = (v) => pctShort(v, v < 0.95 ? 2 : 1);
  const lead = list2.length ? [`${when} [[${num(list2.length)}]] ${list2.length === 1 ? 'pair' : 'pairs'} of Solana validators did not hear each other: when one of the two was the leader, the votes of the other were missing in its blocks, and nobody is paid for such a vote.`, 'Operators call it a vote blackhole.', ...(cost ? [`Together they lose about [[${cost} SOL]] in every epoch that way.`] : [])]
    : [`${when} every leader had the votes of all validators in its blocks.`];
  const side = (v) => ({ name: at(v) ? cardName(at(v)) : null, vote_account: v, city: at(v) ? townOf(at(v)) || null : null, provider: at(v)?.provider || null });
  const row = (p) => { const l = side(p.leader), v = side(p.validator); return { leader: l.name || p.leader, leader_vote_account: p.leader, leader_place: [l.city, l.provider].filter(Boolean).join(', ') || null, validator: v.name || p.validator, validator_vote_account: p.validator, validator_place: [v.city, v.provider].filter(Boolean).join(', ') || null, votes_lost: p.lost, votes_of: p.of, ...(p.since_epoch != null ? { since_epoch: p.since_epoch, since_is_exact: p.since_exact !== false } : {}), ...(p.cost_sol != null ? { cost_sol: p.cost_sol } : {}), href: `/validator/?id=${p.validator}` }; };
  return {
    title: 'Solana validators that do not hear each other', lead,
    asks: [
      ['Why does a validator that is online lose votes?', ['A vote counts only if one leader, the one eight slots later, puts it into its block, and votes travel straight from server to server.', 'When that leader never hears from a validator, its votes are missing in all of its blocks, even if everybody else has them.', ...(part && part >= 0.5 ? [part >= 0.96 ? `Nearly all votes that were lost on the way in epoch ${e.epoch} were lost between these pairs.` : `Of all votes that were lost on the way in epoch ${e.epoch}, [[${Math.round(100 * part)}]] in 100 were lost between these pairs.`] : [])]],
      ...(list2.length ? [['What does it cost?', ['Both sides lose, because a vote is paid twice: to the validator that sends it and to the leader that puts it into its block.', ...(middle ? [`In the middle a validator on this page loses [[${small(middle)}]] of its votes: little money, but enough to slip down in the ranks of stake pools.`] : []), ...(dear >= 1 ? [`The most expensive pair loses about [[${num(dear)} SOL]] in every epoch.`] : [])]]] : []),
      ...(list2.length > 4 ? [['Is it the distance?', [`Hardly. [[${num(near)}]] of the ${num(list2.length)} pairs stand in the same city${far ? `, [[${num(far)}]] in two countries` : ''}.`, 'A server that is far away is heard a little later, and on an ordinary day that is early enough. Those on this page are not heard at all.']]] : []),
      ['How does SONDA know who does not hear whom?', ['From the chain alone. A leader is paid as much for every vote in its block as the validator that sent it, and the vote of each validator has a price of its own.', 'So the income of a leader tells which votes its blocks did not have, to the lamport.', ...(e.complete_pct != null && got ? [`[[${pctShort(e.complete_pct)}]] of the leader turns had every single vote; of all votes, counted by stake, [[${got.toFixed(2)}%]] got into a block.`] : []), `The signatures in the blocks say the same: all 53 cases that SONDA had found in the first 95 minutes of epoch 1125 were in the records of ${link('vx.tools', 'https://vx.tools')} too.`]],
      ['Which of the two has to change something?', [hub >= list2.length / 2 && list2.length > 4 ? `The chain does not say, but the list often does. In [[${num(hub)}]] of the ${num(list2.length)} pairs one of the two has the same trouble with two more servers at least, so that one should look first.` : 'The chain does not say.', 'Usually something between the two addresses is closed, and only for this pair: a rule of a firewall, a datacenter that does not pass traffic between its own servers, a route, or an old address after a move.', `Both operators should look, first of all at ${link('the ports a validator needs', DOCS)}.`]],
      [RESTART[0], [RESTART[1].replace(/(\d+) (times|of)/g, '[[$1]] $2')]],
      ['Where do these pairs come from?', [`Mostly from nothing that can be seen from outside. In [[${ENDS.began.nothing_seen}]] of ${ENDS.began.all} cases neither of the two had moved, restarted or been offline when it began.`, 'That leaves a firewall, a route or something inside one of the two nodes.'], 'began'],
      ['Does it go away by itself?', [`Sometimes. Of ${ENDS.ended.all} cases that ended, [[${ENDS.ended.nothing_seen}]] ended while nothing could be seen from outside.`, 'It can take weeks, though. When Alpenglow started, on 21 October 2026, Solya, a validator in Hong Kong, and seven others did not hear each other. Two days later one of the seven was left. That lasted for three weeks and cost Solya more than 7,000 votes. On 12 November it ended within minutes for all five validators that the other one had not heard, so the reason was on that side.'], 'ends'],
      ['How many votes does each validator miss in all?', [`That is on another page: ${link('missed votes', '/missed-votes/')}, for whatever reason.`]],
    ],
    table: list2.length ? { name: 'Leaders and the validators that they do not hear', columns: [['leader', 'Leader'], ['leader_place', 'Where'], ['validator', 'Does not hear'], ['validator_place', 'Where'], ['votes_lost', 'Votes lost', num], ['votes_of', 'Of', num], ...(e.pairs[0]?.since_epoch != null ? [['since_epoch', 'Since epoch', String]] : []), ...(e.pairs[0]?.cost_sol != null ? [['cost_sol', 'SOL an epoch', (v) => v.toFixed(2)]] : [])], rows: e.pairs.slice(0, 100).map(row), all: e.pairs.map(row) } : null,
  };
}

export const PAGES = {
  '/who-hears-whom/': { file: 'who-hears-whom', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards`, unheard: `${NOW}unheard` }, say: whoHears },
};
export const wordsOf = speaker(PAGES);
