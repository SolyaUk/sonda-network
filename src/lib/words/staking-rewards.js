/** Words of /staking-rewards. */
import { cardName, pctShort, readCards } from '../cards.js';
import { LUCK } from '../../data/luck.js';
import { findFeature, INFLATION } from '../upgrades.js';
import { mevYear } from '../earnings.js';
import { C, day, link, monthYear, NOW, num, one, speaker } from './base.js';

/** What people type, as the first heading of the page. The title names the month of the data, as they do. */
export const APY = "What is Solana's staking APY now?";
export const apyTitle = (month) => `Solana staking calculator and APY, ${month} | SONDA`;

function stakingRewards({ summary: s, cards }) {
  const w = s?.metrics?.rewards, rows = w ? readCards(cards).filter(r => r.stake_sol > 0).sort((a, b) => b.stake_sol - a.stake_sol) : [];
  if (w?.median_apy_pct == null || !rows.some(r => r.kept_pct != null)) return null;
  const pct2 = (v) => `${v.toFixed(2)}%`, on = findFeature(s.metrics.upgrades, INFLATION.simd)?.state === 'on', none = w.keep_everything, ahead = s.metrics.commission_ahead, mev = mevYear(s), next = ahead && rows[0].commission_next_pct !== undefined;
  const row = (r) => ({ name: cardName(r), vote_account: r.vote, stake_sol: Math.round(r.stake_sol), commission_pct: r.commission_pct, reached_stakers_pct: r.kept_pct, a_year_pct: r.apy_pct, ...(next ? { commission_next_pct: r.commission_next_pct, commission_next_from_epoch: r.commission_from_epoch } : {}), href: `/validator/?id=${r.vote}` });
  return {
    title: 'What do Solana stakers really get?', head: apyTitle(monthYear(s.timestamp)),
    about: `${pct2(w.median_apy_pct)} a year at the validator in the middle, ${pct2(w.possible_apy_pct)} at most, over the last ${w.epochs} epochs.`,
    lead: [`With the one in the middle, [[${w.median_kept_pct.toFixed(1)}]] of every 100 SOL its stake could earn reached the stakers.`],
    asks: [
      [APY, [`[[${pct2(w.median_apy_pct)}]] a year with the validator in the middle, [[${pct2(w.possible_apy_pct)}]] with one that takes no commission.`, `Measured over the last ${w.epochs} epochs, ${day(Date.parse(s.timestamp))}.`], 'apy'],
      ...(w.epoch_days > 0 ? [['How often are staking rewards paid?', [`At the end of every epoch, so about every [[${num(24 * w.epoch_days)}]] hours now, [[${num(365.25 / w.epoch_days)}]] times a year. Until August 2026 an epoch took two days.`, 'They are added to your stake by themselves and earn from the next epoch on.'], 'often']] : []),
      ['How much does 100 SOL earn in a year?', [`About [[${w.median_apy_pct.toFixed(2)} SOL]] with the validator in the middle, and at most [[${w.possible_apy_pct.toFixed(2)}]], if a year went like the last ${w.epochs} epochs.`, 'The rate of new SOL falls every year, so this is the past and not a promise.'], 'hundred'],
      ['How much does MEV add?', [mev ? `Very little: about [[${mev.toFixed(2)}%]] a year on top.` : 'Very little, about a tenth of a percent a year.', 'The commission on MEV hardly changes what a staker gets, the commission on rewards does.'], 'mev'],
      ['Why do other lists show 6% for some validators?', ['Luck. What a validator pays in one epoch depends mostly on how many leader slots the draw gives it, and every epoch has a new draw.', `The ${LUCK.group} that paid the most in one epoch gave [[${one(LUCK.rounds[0].most[0])}]] a year, and [[${one(LUCK.rounds[0].most[1])}]] in the next, like all the others. ${link('How it was counted', '/zero-commission/#luck')}.`], 'luck'],
      ...(none?.validators ? [['Why do some validators pay nothing?', [`[[${num(none.validators)}]] validators with [[${one(none.stake_pct)}]] of the stake keep everything.`, 'Most are exchanges and private nodes: they stake their own SOL or pay their clients in another way.'], 'nothing']] : []),
      ...(ahead ? [['What if my validator raises its commission?', [`You have time. The rewards of an epoch are paid by the commission that stood when the epoch before it began, so a raise costs you nothing for at least one full epoch${w.epoch_days >= 1 ? ', more than a day' : ''}.`, 'SONDA shows a raise within a minute and says which epoch pays it first.', ahead.raises?.validators ? `[[${num(ahead.raises.validators)}]] ${ahead.raises.validators === 1 ? 'raise is' : 'raises are'} on the way now, with [[${one(ahead.raises.stake_pct)}]] of the stake.` : 'No raise is waiting right now.'], 'raise']] : []),
      ['Will it stay like this?', [on ? `No. The rewards come from new SOL, and its rate falls by ${INFLATION.next}% a year now.` : `No. The rewards come from new SOL, and its rate falls by ${INFLATION.was}% a year now and by ${INFLATION.next}% once ${link('the faster inflation cut', '/inflation-cut/')} is on.`, `Where stakers get ${pct2(w.possible_apy_pct)} at most today, a year later it would be about [[${pct2(w.possible_apy_pct * (1 - (on ? INFLATION.next : INFLATION.was) / 100))}]].`, 'These figures are the past and not a promise.'], 'later'],
    ],
    table: { name: 'The 100 validators with the most stake', columns: [C.name, C.stake, ['commission_pct', 'Commission now', pctShort], ['reached_stakers_pct', 'Of the possible reward reached the stakers', (v) => `${v.toFixed(1)}%`], ['a_year_pct', 'A year', pct2]], rows: rows.slice(0, 100).map(row), all: rows.map(row) },
  };
}

export const PAGES = {
  '/staking-rewards/': { file: 'staking-rewards', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: stakingRewards },
};
export const wordsOf = speaker(PAGES);
