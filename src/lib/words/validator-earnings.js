/** Words of /validator-earnings. */
import { PRICES_READ, SERVER_PRICES } from '../../data/server-prices.js';
import { blocksSince, KEEPS, together, WHOLE_FEE } from '../all-earnings.js';
import { readCards } from '../cards.js';
import { priceOf, usdText } from '../earnings.js';
import { lastYear, LINE_SOL, yearsLater } from '../survival.js';
import { day, link, monthYear, NOW, num, one, PAST, speaker } from './base.js';

const BAM_SUBSIDY = 'https://forum.jito.network/t/jip-31-introduce-a-bam-early-adopter-subsidy-programme/909';
/** Since analyzer 3.29.0 the figures of the earnings have the subsidy in them. */
const subsidyIn = (s) => { const [a, b] = String(s.analyzer_version || '').split('.').map(Number); return a > 3 || (a === 3 && b >= 29); };

/** path of the page -> the name of its files, what it reads, what it says */
const PRESS = { sol: 108000, name: 'CryptoSlate', href: 'https://cryptoslate.com/solana-validators-need-108000-sol-in-stake-just-to-cover-their-voting-fees/' };   // a headline of 21 December 2026
const PRICE_ASK = 'https://github.com/solana-foundation/solana-improvement-documents/discussions/730';

/** How sure one can be to last a year with little stake. */
const lasts = (pct) => (pct < 50 ? 'Often not.' : pct < 70 ? 'Not always.' : 'Mostly.');

/** The ticket and a server for mainnet, a month of both: the prices of servers are whole ones from public price lists. */
function costText(s, m, usd) {
  const lists = [...SERVER_PRICES].sort((a, b) => a.usd - b.usd), [low, high] = [lists[0], lists.at(-1)], tickets = (m.ticket_sol * 30.44) / (s.metrics.rewards?.epoch_days || 1.08);
  return [
    `The ticket, ${m.ticket_sol} SOL for every epoch, comes to about [[${num(Math.round(tickets))} SOL]]${usd ? ` or [[${usdText(tickets * usd)}]]` : ''} a month.`,
    `A server for mainnet costs [[$${num(low.usd)}]] to [[$${num(high.usd)}]] a month in the price lists of ${low.provider} and ${high.provider} of ${day(PRICES_READ, true)}.`,
    ...(usd ? [`Together that is about [[${usdText(tickets * usd + low.usd)} to ${usdText(tickets * usd + high.usd)}]] a month, or ${num(Math.round(tickets + low.usd / usd))} to ${num(Math.round(tickets + high.usd / usd))} SOL at the price of now.`] : []),
    'A member of the delegation program of the Solana Foundation also pays for a node on testnet, and stake from The Vault or Marinade has a price of its own.',
  ];
}
/** Everything that all of them earn, and what is left of it for those who are open to stakers. */
function allText(income, cards, usd) {
  const t = together(income, readCards(cards)), about = (v) => num(v >= 1000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10);
  if (!t) return [];
  return [[
    `About [[${about(t.sol)} SOL]] in an epoch${usd ? `, or [[$${((t.sol * usd) / 1e6).toFixed(1)}M]] at the price of now` : ''}, on average over the last ${t.epochs}.`,
    ...(t.keep.validators ? [`[[${about(t.keep.commission)}]] of it is the commission of [[${num(t.keep.validators)}]] validators that charge ${KEEPS}% or more.`] : []),
    `For the other [[${num(t.open.validators)}]] the blocks bring ${t.open.blocks > t.open.commission ? 'more than' : 'less than'} the commission: [[${about(t.open.blocks)}]] and [[${about(t.open.commission)}]] SOL.`,
  ]];
}
/** What the blocks brought when, all validators together. */
function blocksText(income, axis) {
  const b = blocksSince(income, axis), about = (v) => num(Math.round(v / 100) * 100);
  if (!b || !b.before.length) return [];
  return [[
    `The fees in the blocks now bring all validators together [[${about(b.now)} SOL]] a day.`,
    `It was ${b.before.map(x => `[[${about(x.sol)}]] in ${monthYear(x.month)}`).join(' and ')}, ${b.before.at(-1).month < '2025-02' ? `although until ${day(WHOLE_FEE.at)} validators got only ${link('half of the priority fees', WHOLE_FEE.href)}` : 'on average'}.`,
    ...(b.top.sol > 2 * b.now ? [`The most that we have counted was [[${about(b.top.sol)}]] a day, on ${day(b.top.at)}.`] : []),
    'An epoch took two days until August 2026 and takes one now, so this is counted by the day.',
  ]];
}
function validatorEarnings({ summary: s, survival, income, axis, cards }) {
  const m = s?.metrics?.earnings, per = m?.per_100k_sol, needs = Object.fromEntries((m?.needed || []).map(x => [x.commission_pct, x.stake_sol])), half = m?.at_other_prices?.find(p => p.ticket_sol === m.ticket_sol / 2), given = m?.foundation, year = lastYear(survival);
  if (!per || !m.by_stake?.length || needs[0] == null || needs[5] == null) return null;
  const usd = priceOf(s)?.value;
  const round = (v) => Math.round(v / 1000) * 1000, sols = (v) => `[[${num(round(v))} SOL]]`, amount = (v) => `${v.toFixed(2)} SOL`, alone = (100000 * m.ticket_sol) / (per.inflation_sol * 0.05), agrees = Math.abs(alone / PRESS.sol - 1) < 0.03, days = Math.round(m.epochs * (s.metrics.rewards?.epoch_days || 1.08));
  const before = year && yearsLater(survival).find(x => x.date.slice(0, 7) === `${year.from.slice(0, 4) - 1}${year.from.slice(4, 7)}`);
  return {
    title: 'How much stake does a Solana validator need?',
    about: `About ${sols(needs[0])} without a commission, about ${sols(needs[5])} with one of 5%.`,
    lead: [`With that much a validator earns the ${m.ticket_sol} SOL that Solana charges it for every epoch.`, `Over the last ${m.epochs} epochs, about ${days} days, [[${num(m.covered)}]] of [[${num(m.validators)}]] validators earned more.`, 'The server comes on top, and only the operator knows what it costs.'],
    asks: [
      ['What does it cost to run a Solana validator?', costText(s, m, usd), 'costs'],
      ...allText(income, cards, usd).map(t => ['What do all validators earn together?', t, 'all']),
      ...blocksText(income, axis).map(t => ['How much have blocks brought since January 2024?', t, 'blocks']),
      [`Why do others say ${num(PRESS.sol)} SOL?`, [`${link(PRESS.name, PRESS.href)} counted the stake whose 5% commission alone pays for the ticket, and ${agrees ? 'our figures give the same' : `by our figures that is now about ${num(round(alone))} SOL`}.`, `But validators also earn from the blocks they make. For [[${num(m.covered - m.covered_by_commission_alone)}]] of the ${num(m.covered)} the commission alone would not be enough.`], 'others'],
      ...(year ? [['Is it enough to stay?', [`${lasts(year.small.pct)} Of the validators that had less than ${num(LINE_SOL)} SOL in ${monthYear(year.from)}, [[${year.small.pct}]] in 100 were still voting a year later.`, `Of those with more, [[${year.large.pct}]] in 100.`, ...(before ? [`Of all validators together ${year.all.pct} in 100 stayed, ${year.all.pct > before.pct ? `up from ${before.pct} the year before` : `the year before it was ${before.pct}`}.`] : [])], 'stay']] : []),
      ['What is the ticket?', [`Since Alpenglow a vote account pays [[${m.ticket_sol} SOL]] for every epoch in which its validator votes, however much stake it has.`, ...(usd ? [`At the price of SOL now that is about [[${usdText(m.ticket_sol * usd)}]] an epoch and [[${usdText((m.ticket_sol * usd * 30.44) / (s.metrics.rewards?.epoch_days || 1.08))}]] a month.`] : []), 'It took the place of the fees for votes. An account without that sum when an epoch begins is left out of voting.'], 'ticket'],
      ['Is running a Solana node profitable?', [`As a validator, with enough stake: over the last ${m.epochs} epochs [[${num(m.covered)}]] of [[${num(m.validators)}]] earned more than the ticket costs. The server has to be paid from what is left.`, `${link('The calculator', '/validator-earnings/#calculator')} counts it for your stake, your commission and the price of your server.`, 'A node without stake, one for RPC for example, earns nothing from the network itself.']],
      ['What does a validator earn?', [`Its commission, the fees of the transactions in its blocks and its part of the tips of Jito.`, `100,000 SOL of stake bring about [[${amount(per.blocks_sol + per.others_sol)}]] an epoch through blocks alone, and [[${amount(per.inflation_sol / 100)}]] more for every percent of commission.`], 'earns'],
      ...(half ? [['What if the ticket were cheaper?', [`At ${half.ticket_sol} SOL, as ${link('an operator proposed', PRICE_ASK)} in November 2026, [[${num(half.not_covered)}]] validators would not earn it instead of [[${num(m.not_covered.validators)}]].`, `The ${num(m.not_covered.validators - half.not_covered)} in between hold [[${one(m.not_covered.stake_pct - half.not_covered_stake_pct)}]] of the stake.`], 'price']] : []),
      ...(given?.covered_without != null ? [['How many depend on the Solana Foundation?', [`It delegates to [[${num(given.validators)}]] validators, and [[${num(given.covered)}]] of them earn the ticket.`, `Without its stake [[${num(given.covered_without)}]] would.`], 'foundation']] : []),
      ['What is not counted here?', ['In the figures of validators the server and the work are not: only the operator knows what they cost. With the calculator you can count your own.', 'Nor what an operator gives back to its stakers.', ...(Date.parse(s.timestamp) < Date.parse('2027-07-01') ? [`${subsidyIn(s) ? `${link("Jito's subsidy for validators that run BAM", BAM_SUBSIDY)} is counted` : `Nor is ${link("Jito's subsidy for validators that run BAM", BAM_SUBSIDY)}`}: about 350 get it, for the one in the middle it was 0.3 SOL an epoch in December 2026, 12% of its income, and from January 2027 it halves about every three weeks.`] : []), `Blocks are counted by Trillium, over the last ${m.epochs} epochs.`]],
    ],
    table: { name: 'Validators by stake and what an epoch brings them', columns: [['stake', 'Stake'], ['validators', 'Validators', num], ['cover_the_ticket', 'Cover the ticket', num], ['median_income_sol', 'Middle income of an epoch', amount]], rows: m.by_stake.filter(b => b.validators).map(b => ({ stake: b.to_sol == null ? `over ${num(b.from_sol)} SOL` : `${num(b.from_sol)} to ${num(b.to_sol)} SOL`, from_sol: b.from_sol, to_sol: b.to_sol, validators: b.validators, cover_the_ticket: b.covered, median_income_sol: b.median_income_sol })) },
  };
}

export const PAGES = {
  '/validator-earnings/': { file: 'validator-earnings', read: { summary: `${NOW}network_summary`, survival: `?${PAST}survival`, income: `?${PAST}income`, axis: `?${PAST}series/axis`, cards: `?${NOW}cards` }, say: validatorEarnings },
};
export const wordsOf = speaker(PAGES);
