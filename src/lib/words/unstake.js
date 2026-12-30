/** Words of /unstake: when staked SOL is free again, and how long an epoch takes. */
import { beginOf, epochNow } from '../epochs.js';
import { flowOf, flowOfDays, mostLeft, overLimit } from '../stake-flow.js';
import { clock, day, link, many, monthYear, NOW, num, one, PAST, sol, speaker } from './base.js';

/** The share of all active stake that may leave at the end of one epoch: a constant of the stake program, read on 29 December 2026. */
const LIMIT = 9, CODE = 'https://github.com/solana-program/stake';
const five = (t) => Math.round(t / 300000) * 300000;

/** Has it ever taken longer? What the record of the chain says, in one or two sentences. */
function everLonger(flow) {
  if (!flow) return [];
  const over = overLimit(flow), since = monthYear(flow.list[0].date), top = mostLeft(flow);
  return over.length ? [`Since ${since} that happened at the end of ${many(over.length, 'epoch')}, the last time in epoch ${over.at(-1).epoch}, on ${day(over.at(-1).t)}.`]
    : [`That has not happened since ${since}: the most that left at once was [[${one(top.out)}]], in ${monthYear(top.date)}.`];
}
function unstake({ summary: s, flow: doc }) {
  const e = epochNow(s);
  if (!e) return null;
  const flow = flowOf(doc), days = flow && flowOfDays(flow, 90), rest = days ? days.coming - days.leaving : 0;
  const hours = Math.round(e.hours), end = five(e.end), reward = five(beginOf(e, e.epoch + 2)), apy = s.metrics.rewards?.median_apy_pct, a_year = 365.25 * 24 / e.hours, at = Date.parse(s.timestamp);
  return {
    title: 'How long does it take to unstake SOL?',
    about: `Until the epoch ends: ${hours} hours at most now, and ${Math.round(e.hours / 2)} on average.`,
    lead: [`If you unstake now, your SOL is free about [[${clock(end)}]] on [[${day(end)}]], when epoch ${e.epoch} ends.`, `An epoch takes about [[${hours} hours]] now. Until August 2026 it took two days.`],
    asks: [
      ['What do I have to do?', ['Send two transactions, each for a fraction of a cent.', 'The first one stops the stake: wallets call it Unstake or Deactivate, and it can go out at any moment.', 'After the end of the epoch the second one, Withdraw, brings the SOL back to your wallet.'], 'steps'],
      ['Can it take longer than one epoch?', [`Only if more than [[${doc?.meta?.limit_pct ?? LIMIT}%]] of all staked SOL wants to leave in the same epoch: what is over it waits for the end of the next one.`, ...everLonger(flow)], 'longer'],
      ['I changed my mind. Can I take it back?', ['Yes, until the epoch ends: delegate the same stake to the same validator again, and it goes on earning as if nothing had happened.'], 'back'],
      ...(days ? [['How much stake moves in and out?', [`In the last 90 days [[${sol(days.leaving)}]] moved out and [[${sol(days.coming)}]] moved in, [[${sol(Math.abs(rest))}]] more ${rest < 0 ? 'out than in' : 'in than out'}.`, 'Stake that changes its validator is in both, so what counts is the difference. The chain keeps this record, not whose stake it was.'], 'flow']] : []),
      ['How long is a Solana epoch?', [`432,000 slots, about [[${hours} hours]] now.`, 'Until August 2026 it was two days, and many guides still say that unstaking takes two to three days.'], 'epoch'],
      ['When does stake start to earn?', [`When the epoch ends in which you staked it. Staked now, it works from about ${clock(end)} on ${day(end)}, and its first reward comes one epoch later, about ${clock(reward)} on ${day(reward)}.`]],
      ...(apy > 0 ? [['What does it cost to change the validator?', [`One epoch without a reward, about [[${(apy / a_year).toFixed(3)} SOL]] of every 100.`, 'Unstake, wait for the end of the epoch, and stake it again: it works with the new validator from the epoch after that.']]] : []),
      ['Why does my exchange say something else?', ['An exchange or a wallet may add days of its own.', 'This page shows the time of the network.']],
      ['How often are staking rewards paid?', [`At the end of every epoch, so about every ${hours} hours now, ${num(a_year)} times a year.`, `What they came to with each validator: ${link('Solana staking calculator', '/staking-rewards/')}.`]],
      ['Why did epochs get shorter?', ['An epoch always has 432,000 slots. A slot took 0.4 seconds until August 2026, and it takes about 0.2 now.']],
      ['What else happens when an epoch ends?', ['The stake that came or left starts to count, the plan of who builds which block changes, and new features of the protocol switch on.', `While the rewards of the last epoch are being handed out, in the first minutes, ${link('the stake program', CODE)} does not let any stake move.`]],
    ],
    table: {
      name: 'The next ten epochs', columns: [['epoch', 'Epoch', String], ['begins_at', 'Begins, about', (v) => `${day(Date.parse(v))}, ${clock(Date.parse(v))}`], ['in_hours', 'In hours', (v) => v.toFixed(1)]],
      rows: Array.from({ length: 10 }, (_, i) => { const t = five(beginOf(e, e.epoch + 1 + i)); return { epoch: e.epoch + 1 + i, begins_at: new Date(t).toISOString(), in_hours: Math.round(((t - at) / 3600000) * 10) / 10 }; }),
    },
  };
}

export const PAGES = {
  '/unstake/': { file: 'unstake', read: { summary: `${NOW}network_summary`, flow: `?${PAST}stake_flow` }, say: unstake },
};
export const wordsOf = speaker(PAGES);
