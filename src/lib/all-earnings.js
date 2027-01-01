/**
 * What all validators of mainnet earn together, and who gets it: the page about their earnings and its words.
 * epochs/mainnet-beta/income.json has the sums of every epoch (contract R17.1), cards.json who holds how much stake
 * with which commission. Only numbers and strings here.
 */
import { startsOf } from './history.js';

const LAST = 10;   // epochs that make an average
const FIRST = Date.UTC(2024, 0, 1);
/** With a commission from here on a validator keeps the rewards of its stake, or pays them out in a way of its own. */
export const KEEPS = 50;
const mean = (a) => { const v = a.filter(x => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0; };
const OTHER = ['tips_sol', 'gravity_sol', 'rakurai_sol', 'landx_sol', 'preconf_sol'];

/**
 * { validators, sol, commission, blocks, other, subsidy, tickets, keep: { validators, stake_pct, commission, blocks }, open: { the same } },
 * all of an average epoch of the last ten; null without one of the files.
 */
export function together(income, rows) {
  const a = income?.all, live = (rows || []).filter(x => !x.delinquent && x.stake_sol > 0 && x.commission_pct != null);
  if (!a?.fees_sol?.length || !a.commission_sol?.length || !live.length) return null;
  const last = (key) => mean((a[key] || []).slice(-LAST)), commission = last('commission_sol'), blocks = last('fees_sol'), other = OTHER.reduce((s, k) => s + last(k), 0), subsidy = last('bam_sol');
  const stake = live.reduce((s, x) => s + x.stake_sol, 0), taken = live.reduce((s, x) => s + x.stake_sol * x.commission_pct, 0) || 1;
  // the commission goes by stake and percent, the blocks by stake alone
  const group = (list) => { const own = list.reduce((s, x) => s + x.stake_sol, 0); return { validators: list.length, stake_pct: (100 * own) / stake, commission: (commission * list.reduce((s, x) => s + x.stake_sol * x.commission_pct, 0)) / taken, blocks: (blocks * own) / stake }; };
  return { validators: live.length, epochs: Math.min(LAST, a.fees_sol.length), sol: commission + blocks + other + subsidy, commission, blocks, other, subsidy, tickets: last('cost_sol'), keep: group(live.filter(x => x.commission_pct >= KEEPS)), open: group(live.filter(x => x.commission_pct < KEEPS)) };
}

/**
 * The fees in the blocks of all validators, by the day: an epoch took two days until August 2026 and takes one now,
 * so epochs of different years do not compare. axis: series/axis.json with the start of every epoch.
 * income.blocks has every epoch and its start since the last days of 2023 (contract R17.50), the sums of all sources only
 * every fourth one until October 2026. The first epoch counted is the first one that began in 2024.
 */
export function daily(income, axis) {
  const b = income?.blocks, own = b?.starts?.length ? startsOf(b.starts) : null, at = startsOf(axis?.starts || []), start = (e) => own?.[e - b.from_epoch] ?? at[e - axis?.from_epoch] ?? null, DAY = 86400000;
  const fees = b?.fees_sol?.length ? b.fees_sol.map((sol, k) => [b.from_epoch + k, sol]) : (income?.all?.fees_sol || []).map((sol, k) => [income.epochs[k], sol]);
  // the epoch that ended last is as long as the one before it, while the start of the next one is not in the files
  return fees.map(([epoch, sol]) => { const t = start(epoch), next = start(epoch + 1), before = start(epoch - 1); return { epoch, t, sol, days: t == null ? 0 : next != null ? (next - t) / DAY : before != null ? (t - before) / DAY : 0 }; }).filter(x => x.sol != null && x.days > 0 && x.t >= FIRST);
}
export const aDay = (list) => list.reduce((s, x) => s + x.sol, 0) / (list.reduce((s, x) => s + x.days, 0) || 1);
/** { '2024-05': SOL a day, ... } */
export function blocksByMonth(income, axis) {
  const by = {};
  for (const x of daily(income, axis)) (by[new Date(x.t).toISOString().slice(0, 7)] ||= []).push(x);
  return Object.fromEntries(Object.entries(by).map(([month, list]) => [month, aDay(list)]));
}
/** { times, values, now, before: [{ month, sol }] of the same month in the years before, top: { at, sol } }, all of it SOL a day; null without one of the files. */
export function blocksSince(income, axis) {
  const list = daily(income, axis), by = blocksByMonth(income, axis);
  if (!list.length) return null;
  const values = list.map(x => x.sol / x.days), times = list.map(x => x.t), end = new Date(times[times.length - 1]), top = values.reduce((k, x, i) => (x > values[k] ? i : k), 0);
  const before = [1, 2].map(n => `${end.getUTCFullYear() - n}-${String(end.getUTCMonth() + 1).padStart(2, '0')}`).filter(month => by[month]).map(month => ({ month, sol: by[month] }));
  return { times, values, now: aDay(list.slice(-LAST)), before, top: { at: times[top], sol: values[top] } };
}
/** Since this day a validator gets the whole priority fee of a transaction and not half of it (SIMD-0096). */
export const WHOLE_FEE = { at: Date.parse('2025-02-12T00:00:00Z'), href: 'https://thedefiant.io/solana-proposal-to-pay-full-priority-fees-to-validators-goes-live' };
