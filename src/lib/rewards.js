/**
 * What staking really paid: how much of the possible reward of the last 30 epochs a validator
 * passed on to its stakers. From metrics.rewards of network_summary.json and from kept_pct and
 * apy_pct in the rows of cards.json. Only strings and numbers, a function of Cloudflare uses it too.
 */
/** Groups of validators by how much of every 100 SOL of possible reward reached the stakers. */
export const BANDS = [
  { key: 'all', from: 99, name: '99 SOL or more' }, { key: 'most', from: 95, name: '95 to 99' }, { key: 'usual', from: 90, name: '90 to 95' },
  { key: 'part', from: 50, name: '50 to 90' }, { key: 'less', from: 0.05, name: 'less than 50' }, { key: 'none', from: -1, name: 'nothing' },
];
const bandOf = (kept) => BANDS.find(b => kept >= b.from) || BANDS[BANDS.length - 1];
/**
 * [{ ...band, validators, stake_pct }], stake_pct of the stake of those that have a figure. A few accounts with less than 10 SOL are left out, nobody stakes with them.
 * Who keeps everything is counted by the analyzer, keep_everything of metrics.rewards: the rows do not tell it from a validator that was down and earned nothing.
 */
export function bandsOf(rows, { keep_everything: keep } = {}) {
  const known = rows.filter(r => r.kept_pct != null && r.stake_sol >= 10), all = known.reduce((a, r) => a + (r.stake_sol || 0), 0) || 1, by = new Map(BANDS.map(b => [b.key, { ...b, validators: 0, stake_pct: 0 }]));
  for (const r of known) { const b = by.get(bandOf(r.kept_pct).key); b.validators++; b.stake_pct += (100 * (r.stake_sol || 0)) / all; }
  if (keep) Object.assign(by.get('none'), keep);
  return [...by.values()];
}
/** SOL that an amount brings in a year at that pace, with the rewards left to work. */
export const yearly = (sol, apy) => (sol * apy) / 100;
/** "4.86", "0.049", "1,215": three digits that say something. */
export function solAmount(v) {
  if (v >= 1000) return Math.round(v).toString().replace(/\B(?=(\d{3})+$)/g, ',');
  return v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v > 0 ? String(+v.toPrecision(2)) : '0';
}
/**
 * Where the possible reward of one validator went in the epochs of metrics.rewards, from its own
 * file (series/<vote>.json): { kept, fee, missed } in percent, null when the file does not cover them.
 * out = the epochs in which it had stake and did not vote once: nobody was paid for them, so they count as nothing.
 * Before the first epoch with a figure it is different: the first epoch of a newcomer is paid, only its votes have nothing
 * to be compared with, so that one is left out.
 */
export function wentOf(series, rewards) {
  const a = rewards.from_epoch - series.from_epoch, b = rewards.to_epoch - series.from_epoch;
  const first = (series.performance_pct || []).findIndex(p => p != null);
  let n = 0, earned = 0, kept = 0, out = 0;
  for (let i = Math.max(0, a, first < 0 ? Infinity : first); i <= b; i++) {
    const p = series.performance_pct?.[i], c = series.commission_pct?.[i];
    if (p == null && series.stake_sol?.[i] > 0) { n++; out++; continue; }
    if (p == null || c == null) continue;
    n++; earned += p; kept += (p * (100 - c)) / 100;
  }
  return n < 3 ? null : { kept: kept / n, fee: (earned - kept) / n, missed: 100 - earned / n, epochs: n, out };
}
