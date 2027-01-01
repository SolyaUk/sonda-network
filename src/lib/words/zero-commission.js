/** Words of /zero-commission: who takes nothing from its stakers, and how to choose among them. */
import { cardName, pctShort } from '../cards.js';
import { LUCK } from '../../data/luck.js';
import { missedText, notesOf, placeText, rowsHtml, withoutFees } from '../zero-commission.js';
import { C, day, link, NOW, num, one, sol, speaker, stakeOf } from './base.js';

/** How many rows of each table are open before the button is pressed: a card of the page fits the screen of a laptop. */
export const FEW = { steady: 10, others: 7 };

const [once, ten] = LUCK.rounds;

function zeroCommission({ summary: s, cards }) {
  const z = withoutFees(cards);
  if (!z?.list.length) return null;
  const best = s.metrics.rewards?.possible_apy_pct, all = stakeOf(s), low = z.steady[0] || z.list[0];
  const row = (steady) => (r) => ({ name: cardName(r), vote_account: r.vote, where: placeText(r) || null, provider: r.provider, paid_a_year_pct: r.apy_pct, missed_votes_pct: r.missed_votes_pct, stake_sol: Math.round(r.stake_sol), goes_dark_together_pct: r.shared_fate_pct, never_raised_and_no_outage_in_90_days: steady, notes: notesOf(r).join(', ') || null, href: `/validator/?id=${r.vote}` });
  const rows = [...z.steady.map(row(true)), ...z.others.map(row(false))];
  return {
    title: 'Solana validators with 0% commission',
    about: 'They take nothing from their stakers, neither of the rewards nor of MEV.',
    lead: [`On ${day(s.timestamp)}, [[${num(z.list.length)}]] of ${num(z.of)} Solana validators take nothing${all ? `; they hold [[${one((100 * z.stake_sol) / all)}]] of all stake` : ''}.`,
      `[[${num(z.steady.length)}]] of them have never raised a fee and were not offline once in 90 days.`],
    asks: [
      ['How do I pick one of them?', [`By where it stands: if its host or its country fails, all the stake there stops at once. The lists begin with the validators that the least goes dark with, ${low.shared_fate_pct != null ? `[[${one(low.shared_fate_pct)}]]` : 'little'} of all stake for the first one.`,
        ...(best > 0 ? [`Then by what it paid: [[${best.toFixed(2)}%]] a year is what one would pay now that misses no vote; less means missed votes, or a commission until lately.`] : []), `${link('Compare up to four of them', '/compare/')} side by side.`], 'pick'],
      ['Why do other lists show 6% for some of them?', [`Luck. What a validator pays in one epoch depends mostly on how many leader slots the draw gives it, and every epoch has a new draw.`,
        `The ${LUCK.group} that paid the most in one epoch gave [[${one(once.most[0])}]] a year, and [[${one(once.most[1])}]] in the next, like all the others. Over ten epochs it was [[${one(ten.most[0])}]], then [[${one(ten.most[1])}]].`, 'SONDA counts without this luck: what the votes of a validator earned.'], 'luck'],
      ['Will it stay at 0%?', ['Nobody can promise that. A raise is known at least one epoch before it costs you anything, so there is time to leave.', `The ${link('feed of a validator', '/alerts/#validator')} tells you about it.`], 'stay'],
      ['What does a validator live on that takes nothing?', ['On the blocks it makes: the fees in them are its own, and the more stake it has, the more blocks it gets.', `${link('What validators earn', '/validator-earnings/')}.`], 'live'],
    ],
    html: { steady: rowsHtml(z.steady, FEW.steady), others: rowsHtml(z.others, FEW.others), 'steady-count': `${num(z.steady.length)} validators`, 'others-count': `${num(z.others.length)} validators`, ...(best > 0 ? { best: `<b>${best.toFixed(2)}%</b>` } : {}) },
    table: {
      name: 'Validators that take nothing', drawn: true, columns: [C.name, ['where', 'Where'], C.provider, ['paid_a_year_pct', 'Paid its stakers a year', (v) => `${v.toFixed(2)}%`], ['missed_votes_pct', 'Missed votes', missedText], C.stake, ['goes_dark_together_pct', 'Stake that goes dark together with it', one], ['never_raised_and_no_outage_in_90_days', 'Never raised a fee, no outage in 90 days', (v) => (v ? 'yes' : 'no')], ['notes', 'Notes']],
      rows,
    },
  };
}

export const PAGES = {
  '/zero-commission/': { file: 'zero-commission', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: zeroCommission },
};
export const wordsOf = speaker(PAGES);
