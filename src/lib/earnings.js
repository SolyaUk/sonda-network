/**
 * What a validator earns in an epoch next to its ticket (analyzer 3.27.0, mainnet). Under Alpenglow
 * every epoch in which a validator votes costs it 0.8 SOL, however little stake it has.
 *
 * record.earnings = { epochs, slots, commission_sol, blocks_sol, others_sol, tips_sol, net_sol, bam_sol }: SOL
 * in an average epoch of the last ten, or null with fewer than three epochs. metrics.earnings: how
 * many cover the ticket, what 100,000 SOL of stake bring, how much stake is needed. The server is
 * not in it: nobody knows what it costs. Blocks are counted by Trillium. bam_sol, what Jito adds for
 * running BAM, is counted since analyzer 3.29.0.
 */
import { fmt } from './formatters.js';

/** "1.92", "0.05", "14.8", "120" */
export const solText = (v) => (Math.abs(v) >= 100 ? fmt(Math.round(v)) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2));
export const PARTS = [['commission_sol', 'commission on staking rewards'], ['blocks_sol', 'fees of the transactions in its blocks'], ['tips_sol', 'its part of the tips of Jito'], ['others_sol', 'payments past the blocks: Gravity, Rakurai, BAM'], ['bam_sol', 'the subsidy of Jito for running BAM']];

/** { income, ticket, net, parts: [[name, SOL], ...], epochs }, null while nothing is known. */
export function earningsOf(r, summary) {
  const e = r?.earnings, ticket = summary?.metrics?.earnings?.ticket_sol ?? summary?.metrics?.tickets?.price_sol ?? 0.8;
  if (!e || e.net_sol == null) return null;
  const parts = PARTS.map(([key, name]) => [name, e[key] || 0]).filter(([, v]) => v >= 0.005), income = PARTS.reduce((a, [key]) => a + (e[key] || 0), 0);
  return { income, ticket, net: income - ticket, parts, epochs: e.epochs };
}

/** What a validator with this much stake and this commission (0 to 100) earns in an epoch; per = metrics.earnings.per_100k_sol. */
export const incomeAt = (per, stake, commission) => (stake / 100000) * ((per.blocks_sol || 0) + (per.others_sol || 0) + ((per.inflation_sol || 0) * commission) / 100);
/** The price of SOL that the collector reads from the account of Pyth on chain, or null: { value, at, source }. */
export const priceOf = (summary) => (summary?.metrics?.sol_usd?.value > 0 ? summary.metrics.sol_usd : null);
/** "$48", "$1,850", "-$4.2": as exact as a price that moves every minute allows. */
export function usdText(v) {
  const a = Math.abs(v), n = a >= 1000 ? Math.round(a / 10) * 10 : a >= 10 ? Math.round(a) : Number(a.toFixed(1));
  return `${v < 0 && n ? '-' : ''}$${fmt(n)}`;
}
/** What the tips of Jito add to a year of staking, in percent and before any commission on them; null where they are not counted. */
export function mevYear(summary) {
  const tips = summary?.metrics?.earnings?.per_100k_sol?.tips_sol, days = summary?.metrics?.rewards?.epoch_days;
  return tips > 0 && days > 0 ? (tips / 1000) * (365.25 / days) : null;
}
/** How much stake covers the ticket with this commission. */
export const stakeNeeded = (per, ticket, commission) => (100000 * ticket) / ((per.blocks_sol || 0) + (per.others_sol || 0) + ((per.inflation_sol || 0) * commission) / 100);
