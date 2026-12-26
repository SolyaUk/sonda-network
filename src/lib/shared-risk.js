/**
 * Shared risk of the whole network, on the homepage and on /history: the average over stake
 * of what every validator has (src/lib/network-value.js), its line and what
 * moved it. trends.json splits every change into three parts that add up exactly: validators
 * that moved, stake that went to other validators, validators that came or left.
 */
import { fmt } from './formatters.js';
import { esc } from './ui.js';
import { dayText, fetchTrends, firstOf, points, timesOf } from './history.js';
import { lineChart, paintLine } from './line-chart.js';
import { CLUSTER_SHORT, stakeOwner } from './clusters.js';
import { riskText } from './network-value.js';
import { openShare, SHARE_ICON } from './share.js';

const PARTS = [
  ['shared_fate_moves', 'Validators moved', 'Validators that changed their provider or country'],
  ['shared_fate_stake', 'Stake moved', 'Stake that was delegated, withdrawn or given to another validator'],
  ['shared_fate_sets', 'Validators came and left', 'Validators that joined the network or stopped'],
];

/** Tenths that add up to the total shown: the part that lost most by rounding gives way. */
function addUp(parts, total) {
  const out = parts.map(x => Math.round(x * 10));
  for (let left = Math.round(total * 10) - out.reduce((a, x) => a + x, 0); left; left -= Math.sign(left)) {
    const off = parts.map((x, i) => (x * 10 - out[i]) * Math.sign(left));
    out[off.indexOf(Math.max(...off))] += Math.sign(left);
  }
  return out.map(x => x / 10);
}

/** The line of the period with what changed it; null when the cluster has no such history. */
export function riskTrend(trends, days = 0) {
  const all = trends?.lines?.shared_fate;
  if (!all || all.filter(v => v != null).length < 3) return null;
  const times = timesOf(trends.dates), last = all.length - 1;
  let from = firstOf(times, days);
  while (all[from] == null && from < last) from++;
  if (all[last] == null || last - from < 2) return null;
  const total = (Math.round(all[last] * 10) - Math.round(all[from] * 10)) / 10;
  // what moved it is known since May 2024 only: without that the line stands alone
  const told = PARTS.every(([key]) => (trends.lines[key] || []).slice(from + 1).filter(x => x == null).length < 5);
  const change = told && addUp(PARTS.map(([key]) => (trends.lines[key] || []).slice(from + 1).reduce((a, x) => a + (x || 0), 0)), total);
  return {
    times: times.slice(from), epochs: trends.epochs.slice(from), values: all.slice(from), was: all[from], now: all[last], since: dayText(times[from]),
    total, parts: told ? PARTS.map(([, name, tip], i) => ({ name, tip, change: change[i] })) : null,
  };
}

/** Tooltip of the title. */
export const SHARED_RISK_TIP = 'For every staked SOL: how much of all stake is at the same provider or in the same country, on average\nThe lower it is, the less one failure takes out of the network\nStake with validators below the average lowers it';

/** The number of this minute against the line: "Up from 27.8% on 24 Apr, the lowest was 23.2% on 18 Jul". */
function sayOf(net, t) {
  if (!t) return '';
  const diff = net.pct - t.was, known = t.values.filter(v => v != null), lo = Math.min(...known), hi = Math.max(...known), day = (v) => dayText(t.times[t.values.indexOf(v)]);
  const say = Math.abs(diff) < 0.3 ? `About the same as on ${t.since}` : `${diff > 0 ? 'Up' : 'Down'} from ${t.was.toFixed(1)}% on ${t.since}`;
  // a turn on the way: two points or more away from both ends
  if (Math.min(t.was, net.pct) - lo >= 2) return `${say}, the lowest was ${lo.toFixed(1)}% on ${day(lo)}`;
  return hi - Math.max(t.was, net.pct) >= 2 ? `${say}, the highest was ${hi.toFixed(1)}% on ${day(hi)}` : say;
}

/** Inside of the card; the chart is drawn into .sr-chart by drawSharedRisk(). */
function html(net, t, cluster) {
  const row = (name, v, tip = '', cls = '') => `<li class="${cls}"${tip ? ` data-tip="${esc(tip)}"` : ''}><span>${name}</span><b class="${Math.abs(v) < 0.05 ? '' : v > 0 ? 'is-up' : 'is-down'}">${points(v)}</b></li>`;
  const say = sayOf(net, t);
  return `<div class="sr${t ? (t.parts ? '' : ' is-line') : ' is-short'}">
    <div class="sr-now">
      <div class="story-big mono">${net.pct.toFixed(1)}%</div>
      <p>of all stake is at the same provider or in the same country, on average for every staked SOL${say ? `<br><b>${say}</b>` : ''}</p>
      <a class="story-link" href="/validators/?risk=low&cluster=${encodeURIComponent(cluster)}"><b>${fmt(net.spreading_validators)}</b> validators lower it &rarr;</a>
    </div>
    ${t ? `<div class="sr-chart"></div>${!t.parts ? '' : `
    <div class="sr-why">
      <div class="sr-label">What changed it since ${t.since}</div>
      <ul>${t.parts.map(p => row(p.name, p.change, p.tip)).join('')}${row(`Together by epoch ${t.epochs[t.epochs.length - 1]}`, t.total, 'In points of a percent, from the start of one epoch to the start of the other', 'is-sum')}</ul>
    </div>`}` : ''}
  </div>`;
}

/** The card as a picture for openShare(): the line with its turns, up to this minute, and what moved it. */
function riskPicture(net, t, cluster) {
  const where = stakeOwner(cluster), say = sayOf(net, t), pct = `${net.pct.toFixed(1)}%`;
  const times = [...t.times, Date.now()], values = [...t.values, net.pct], known = values.filter(v => v != null), lo = Math.min(...known), hi = Math.max(...known);
  const turn = Math.min(t.was, net.pct) - lo >= 2 ? lo : hi - Math.max(t.was, net.pct) >= 2 ? hi : null;
  return {
    title: `Shared risk of ${cluster === 'mainnet-beta' ? where : CLUSTER_SHORT[cluster] || cluster} stake: ${pct}`, subtitle: 'How much of all stake is at the same provider or in the same country, on average for every staked SOL', footer: '', file: 'sonda-shared-risk',
    text: `On average a staked SOL shares its provider or country with ${pct} of all ${where} stake. ${say}`,
    draw(p, { w, h, pad }) {
      const marks = [{ i: 0, text: `${t.was.toFixed(1)}%` }, { i: values.length - 1, text: pct }], low = h - 58;
      if (turn != null) marks.push({ i: values.indexOf(turn), text: `${turn.toFixed(1)}%`, below: turn === lo });
      paintLine(p, { times, values, color: 'cluster-accent', fmt: (v) => `${Number(v.toFixed(1))}%`, marks }, { x: pad, y: 206, w: w - 2 * pad, h: 306 });
      if (!t.parts) return;
      p.text(`WHAT CHANGED IT, ${t.since.toUpperCase()} TO EPOCH ${t.epochs[t.epochs.length - 1]}`, pad, low - 46, { size: 16, weight: 500, face: 'mono', fill: 'text-muted' });
      const cw = (w - 2 * pad) / 3;
      t.parts.forEach(({ name, change }, i) => {
        const x = pad + i * cw, used = p.text(points(change), x, low, { size: 32, weight: 700, face: 'display', fill: Math.abs(change) < 0.05 ? 'text-primary' : change > 0 ? 'status-warning' : 'status-good' });
        p.text(name, x + used + 14, low - 2, { size: 20, fill: 'text-secondary', max: cw - used - 30 });
      });
    },
  };
}

/**
 * Draws the card into el; false when the snapshot has no such figure. opts.days: period of
 * the line, opts.share: a button that makes a picture of it. A redraw with the same data keeps
 * the chart and its crosshair as they are.
 */
export async function drawSharedRisk(el, summary, cluster, opts = {}) {
  const net = summary?.metrics?.validators?.decentralization?.shared_fate;
  if (net?.pct == null) { el.sr?.chart?.destroy(); el.sr = null; el.innerHTML = ''; return false; }
  const trends = opts.trends || await fetchTrends(cluster);
  const t = riskTrend(trends, opts.days);
  if (opts.share) { opts.share.hidden = !t; opts.share.innerHTML ||= `${SHARE_ICON}<span>Share</span>`; if (t) opts.share.onclick = () => openShare({ ...riskPicture(net, t, cluster), url: `https://sonda.network/history/?cluster=${cluster}#risk` }); }
  const sig = [cluster, opts.days || 0, t?.epochs[0], net.pct, net.spreading_validators, t?.epochs[t.epochs.length - 1]].join('|');
  if (el.sr?.sig === sig) return true;
  el.sr?.chart?.destroy();
  el.innerHTML = html(net, t, cluster);
  opts.title?.setAttribute('data-tip', SHARED_RISK_TIP);
  el.sr = { sig, chart: !t ? null : lineChart(el.querySelector('.sr-chart'), {
    times: t.times, height: 170, fmt: (v) => `${Number(v.toFixed(1))}%`,
    title: `Shared risk of the network since ${t.since}: ${riskText(t.was)} then, ${riskText(t.now)} now`,
    when: (i) => `${dayText(t.times[i])}, epoch ${t.epochs[i]}`,
    series: [{ key: 'risk', name: 'shared risk', color: 'var(--cluster-accent)', values: t.values, strong: false }],
  }) };
  return true;
}
