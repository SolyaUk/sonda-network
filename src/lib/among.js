/**
 * Validator page, the row of main figures: each stands over a small chart of all validators of
 * the cluster, and the bright bar is the one that holds this validator. So 5% says at once
 * whether it is much or little here.
 */
import { esc } from './ui.js';
import { icon } from './icons.js';
import { fmt, fmtCompact } from './formatters.js';
import { fmtStakeShort, isValidatorRecord } from './data.js';
import { ageInfo, computePerfBands, creditsFollowStake, perfBandClass } from './validator-table.js';
import { fmtMissed, missedTip, votesOf } from './votes.js';
import { clusterInText } from './clusters.js';
import { saidName } from './share.js';

// a bar holds the values up to its number, the number included
const FEES = [[0, '0%'], [4.999, 'up to 5%'], [5, '5%'], [9.999, '5 to 10%'], [10, '10%'], [99.98, 'above 10%'], [100, '100%']];
const SKIPS = [[0, 'none'], [1, 'up to 1%'], [5, '1 to 5%'], [20, '5 to 20%'], [100, 'above 20%']];
const MISSES = [[0, 'none'], [0.01, 'up to 0.01%'], [0.1, '0.01 to 0.1%'], [0.5, '0.1 to 0.5%'], [1, '0.5 to 1%'], [5, '1 to 5%'], [100, 'above 5%']];
const STAKES = [[1e3, 'up to 1k SOL'], [1e4, '1k to 10k SOL'], [5e4, '10k to 50k SOL'], [1e5, '50k to 100k SOL'], [2e5, '100k to 200k SOL'], [5e5, '200k to 500k SOL'], [1e6, '500k to 1M SOL'], [5e6, '1M to 5M SOL'], [Infinity, 'above 5M SOL']];
function ages(values) {
  const top = Math.max(1, ...values), step = [5, 10, 25, 50, 100, 200].find(s => top / s <= 12) || 500;
  return Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => [(i + 1) * step - 1, `${fmt(i * step)} to ${fmt((i + 1) * step - 1)} epochs`]);
}

/** Bars of how many validators have each value; own = the value of this one. */
export function barsOf(values, bins, own) {
  const place = (v) => bins.findIndex(([top]) => v <= top), n = bins.map(() => 0);
  for (const v of values) { const i = place(v); if (i >= 0) n[i]++; }
  return { n, own: own == null ? -1 : place(own) };
}
function barsHtml(values, bins, own) {
  const { n, own: at } = barsOf(values, bins, own), top = Math.max(1, ...n);
  // the root of the count: a bar of two next to one of six hundred has to be seen
  return `<div class="vm-bars" role="img" aria-label="${esc(bins.map(([, text], i) => (n[i] ? `${text}: ${fmt(n[i])}` : '')).filter(Boolean).join(', '))}">${bins.map(([, text], i) =>
    `<i${i === at ? ' class="is-own"' : ''} style="height:${n[i] ? Math.max(9, 100 * Math.sqrt(n[i] / top)).toFixed(0) : 0}%" data-tip="${esc(`${text}\n${fmt(n[i])} of ${fmt(values.length)} validators`)}"></i>`).join('')}</div>`;
}

/** The row; records = all validators of the snapshot. */
export function amongHtml(r, records, cluster) {
  const all = records.filter(isValidatorRecord), staked = all.filter(x => x.activated_stake_lamports > 0), bands = computePerfBands(all), out = [];
  const known = (get) => all.map(get).filter(v => v != null);
  const add = (id, mark, label, value, sub, { bars = '', cls = '', tip = '', labelTip = '' } = {}) => out.push(`<div class="vm" id="vm-${id}">
      <div class="vm-label"${labelTip ? ` data-tip="${esc(labelTip)}"` : ''}>${icon(mark, 14)}${label}</div>
      <div class="vm-val${cls}"${tip ? ` data-tip="${esc(tip)}"` : ''}>${value}</div>
      ${bars}<div class="vm-sub">${sub}</div></div>`);
  const same = (values, own) => { const n = values.filter(v => v === own).length; return n > 1 ? `${fmt(n)} of ${fmt(values.length)} take the same` : `of ${fmt(values.length)} validators only this one`; };

  const sol = (x) => x.activated_stake_lamports / 1e9, rank = staked.filter(x => x.activated_stake_lamports > r.activated_stake_lamports).length + 1;
  if (r.activated_stake_lamports > 0) add('stake', 'stake', 'Stake', `${fmtStakeShort(r.activated_stake_lamports)} SOL`, `number ${fmt(rank)} of ${fmt(staked.length)}${r.stake_percentage != null ? `, ${r.stake_percentage < 0.001 ? '<0.001' : r.stake_percentage.toFixed(3)}% of all` : ''}`, { bars: barsHtml(staked.map(sol), STAKES, sol(r)) });
  else add('stake', 'stake', 'Stake', '0 SOL', 'nobody delegates to it now');

  const fees = known(x => x.commission);
  add('commission', 'commission', 'Commission', r.commission != null ? `${r.commission}%` : '\u2014', r.commission != null ? same(fees, r.commission) : 'not known', { bars: r.commission != null ? barsHtml(fees, FEES, r.commission) : '', labelTip: 'The part of the staking rewards that the validator keeps' });
  const mev = known(x => x.mev_commission).map(v => v / 100), own = r.mev_commission != null ? r.mev_commission / 100 : null;
  if (mev.length) add('mev', 'commission', 'MEV commission', own != null ? `${+own.toFixed(2)}%` : '\u2014', own != null ? same(mev, own) : 'takes no Jito tips', { bars: barsHtml(mev, FEES, own), labelTip: 'The part of the Jito tips that the validator keeps' });

  const skips = known(x => x.skip_rate), clean = skips.filter(v => v === 0).length;
  add('skip', 'skip', 'Skip rate', r.skip_rate != null ? `${r.skip_rate.toFixed(2)}%` : '\u2014', r.skip_rate == null ? 'no leader slots in this epoch yet' : `this epoch, ${fmt(clean)} of ${fmt(skips.length)} skip none`, { bars: skips.length ? barsHtml(skips, SKIPS, r.skip_rate) : '', cls: perfBandClass(bands, 'skip', r.skip_rate), labelTip: 'Leader slots in which the validator made no block' });

  const voted = votesOf(r);
  if (voted) {
    const missed = all.map(votesOf).filter(v => v?.pct != null && v.full === voted.full).map(v => v.pct), none = missed.filter(v => v === 0).length;
    add('missed', 'missed', 'Missed votes', fmtMissed(voted.pct), !voted.admitted ? 'not admitted this epoch' : !voted.possible ? 'not measured' : `${voted.full ? `epoch ${voted.epoch}` : 'this epoch'}, ${fmt(none)} of ${fmt(missed.length)} missed none`, { bars: missed.length ? barsHtml(missed, MISSES, voted.pct) : '', cls: perfBandClass(bands, 'missed', voted.pct), tip: missedTip(r) });
  }
  // Under Alpenglow credits follow the stake and say nothing about a validator
  if (!voted || !creditsFollowStake(all)) add('credits', 'credits', 'Credits', r.epoch_credits == null ? '\u2014' : creditsFollowStake(all) ? fmtCompact(r.epoch_credits) : fmt(r.epoch_credits), 'this epoch');

  const age = ageInfo(r);
  if (age) {
    const years = known(x => x.age_epochs);
    add('age', 'age', 'Age', age.value, age.never ? 'epochs voted, no vote credits yet' : age.exact ? `epochs voted${age.first != null ? `, first in epoch ${age.first}` : ''}` : 'epochs or more, earlier history not available', { bars: years.length ? barsHtml(years, ages(years), r.age_epochs) : '', labelTip: age.tip });
  }
  return `<div class="vm-row" data-n="${out.length}">${out.join('')}</div><p class="vm-note">The charts count all ${fmt(all.length)} validators of ${clusterInText(cluster)}, the bright bar is the one with ${esc(saidName(r))}.</p>`;
}
