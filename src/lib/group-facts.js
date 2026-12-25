/**
 * The row of main figures of a group of validators: those of one provider, of a city, of a
 * country. Each figure stands over a bar of its share, the tick on the bar is the whole network,
 * so 57% says at once whether it is much or little here.
 */
import { esc } from './ui.js';
import { icon } from './icons.js';
import { fmt, fmtShare, plural } from './formatters.js';
import { fmtStakeSol } from './validator-table.js';
import { fmtIbrl, IBRL_POOR } from './ibrl.js';

const mean = (list) => (list.length ? list.reduce((a, v) => a + v, 0) / list.length : null);
const whole = (v) => (v > 0 && v < 0.5 ? '<1%' : v < 100 && v > 99.5 ? '>99%' : `${Math.round(v)}%`);
/** A bar of parts [percent, tone], with a tick at `at` percent. */
const bar = (parts, at = null, tip = '') => `<div class="gf-bar"${tip ? ` data-tip="${esc(tip)}"` : ''}><span>${parts.map(([w, tone]) => (w > 0 ? `<i class="is-${tone}" style="width:${Math.min(100, Math.max(1, w)).toFixed(1)}%"></i>` : '')).join('')}</span>${at == null ? '' : `<u style="left:${Math.min(99, Math.max(0, at)).toFixed(1)}%"></u>`}</div>`;

/** One cell of the row; also for figures that only one page has. */
export const factCell = ({ mark, label, value, under = '', sub = '', cls = '', tip = '' }) => `<div class="vm">
    <div class="vm-label"${tip ? ` data-tip="${esc(tip)}"` : ''}>${icon(mark, 14)}${label}</div>
    <div class="vm-val${cls}">${value}</div>${under}<div class="vm-sub">${sub}</div></div>`;

/**
 * mine: validators in view, of: all validators of the group (more than mine under a filter),
 * records: all validators of the cluster, avail: from tableAvailability(records), limit: percent
 * of stake that SFDP allows to one provider, extra: cells of the page itself.
 */
export function groupFactsHtml({ mine, of = mine, records, avail = {}, limit = null, extra = [] }) {
  const cells = [], n = mine.length, all = records.length, stakeOf = (list) => list.reduce((a, r) => a + (r.activated_stake_lamports || 0), 0);
  const off = mine.filter(r => r.delinquent).length, stake = stakeOf(mine), pct = (100 * stake) / (stakeOf(records) || 1);
  cells.push(factCell({
    mark: 'validator', label: 'Validators', value: `${fmt(n)}${n !== of.length ? ` <small>of ${fmt(of.length)}</small>` : ''}`,
    under: bar([[n ? (100 * (n - off)) / n : 0, 'good'], [n ? (100 * off) / n : 0, 'bad']]), sub: !n ? 'none under these filters' : off ? `${fmt(n - off)} voting, <b class="is-bad">${fmt(off)} delinquent</b>` : n === 1 ? 'it is voting' : 'all of them are voting',
  }));
  const over = limit && pct > limit, scale = Math.max(limit ? limit * 1.25 : 0, pct * 1.05, 1);
  cells.push(factCell({
    mark: 'stake', label: 'Stake', value: `${fmtStakeSol(stake)} <small>SOL</small>`,
    under: bar([[(100 * pct) / scale, over ? 'bad' : 'own']], limit ? (100 * limit) / scale : null, limit ? `The tick is the limit of SFDP, ${limit}% of all stake at one provider` : ''),
    sub: `${over ? `<b class="is-bad">${fmtShare(pct)}</b>` : fmtShare(pct)} of all stake${limit ? `, the SFDP limit is ${limit}%` : ''}`,
  }));
  const score = mine.map(r => r.ibrl?.ibrl_score).filter(v => v != null), skips = mine.map(r => r.skip_rate).filter(v => v != null);
  if (avail.ibrl) {
    const v = mean(score), net = mean(records.map(r => r.ibrl?.ibrl_score).filter(x => x != null)), poor = score.filter(x => x < IBRL_POOR).length;
    cells.push(factCell({ mark: 'ibrl', label: 'Blocks', value: v == null ? '\u2014' : `${fmtIbrl(v)} <small>IBRL</small>`, tip: 'The average IBRL score: how evenly the validators here fill their leader slots', under: v == null ? '' : bar([[v, v < IBRL_POOR ? 'bad' : 'own']], net, `The tick is the network, ${fmtIbrl(net)}`), sub: v == null ? 'no leader slots measured' : poor ? `${plural(poor, 'validator')} below ${IBRL_POOR}` : `none below ${IBRL_POOR}` }));
  } else if (avail.skip) {
    const v = mean(skips), net = mean(records.map(r => r.skip_rate).filter(x => x != null)), top = Math.max(1, 2 * (net || 0), v || 0);
    cells.push(factCell({ mark: 'skip', label: 'Skip rate', value: v == null ? '\u2014' : `${v.toFixed(2)}%`, tip: 'Leader slots without a block, the average of the validators here', under: v == null ? '' : bar([[(100 * v) / top, 'own']], (100 * net) / top, `The tick is the network, ${net.toFixed(2)}%`), sub: v == null ? 'no leader slots in this epoch yet' : `${net.toFixed(2)}% in the network` }));
  }
  const share = (mark, label, test, words, tip) => {
    const m = mine.filter(test).length, net = (100 * records.filter(test).length) / (all || 1), v = n ? (100 * m) / n : 0;
    cells.push(factCell({ mark, label, tip, value: `${fmt(m)}${n ? ` <small>${whole(v)}</small>` : ''}`, under: bar([[v, 'own']], net, `The tick is the network, ${whole(net)}`), sub: words(whole(net)) }));
  };
  if (avail.connections) {
    share('link', 'DoubleZero', r => r.dz_connected, (net) => `connected, ${net} in the network`, 'Validators here that are connected to DoubleZero');
    share('blocks', 'Jito BAM', r => r.bam_node, (net) => `connected, ${net} in the network`, 'Validators here that are connected to a BAM node of Jito');
  }
  if (avail.sfdp) share('sfdp', 'SFDP', r => r.sfdp_state === 'Approved', (net) => `approved, ${net} in the network`, 'Validators here that are approved in the Solana Foundation Delegation Program');
  cells.push(...extra);
  return `<div class="vm-row" data-n="${cells.length}">${cells.join('')}</div>`;
}
