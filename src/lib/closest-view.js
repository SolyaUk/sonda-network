/** The days of closest.js as bars under the share that stops the network: for a page and for openShare(). */
import { esc } from './ui.js';
import { CHANGED, dayNow, fullDay, pct1, stopAt, THIRD } from './closest.js';

const DAY = 86400000, TOP = 46;
const tone = (d) => (d.v >= stopAt(d.t) ? 'critical' : d.v >= 20 ? 'warning' : 'calm');

/** Draws the bars into el, again whenever its width changes. */
export function drawClosest(el, c) {
  const draw = () => {
    const w = el.clientWidth, small = w < 560, h = small ? 210 : 270, pad = { l: 34, r: 4, t: 8, b: 24 }, W = w - pad.l - pad.r, H = h - pad.t - pad.b, end = c.days.at(-1).t + DAY, x = (t) => pad.l + (W * (t - c.from)) / (end - c.from), y = (v) => pad.t + H * (1 - v / TOP);
    if (w < 60) return;
    el.dataset.w = w;
    const step = W / ((end - c.from) / DAY), bar = Math.max(1, step - (step > 4 ? 1.5 : step > 2.4 ? 0.8 : 0.35)), x1 = Math.max(pad.l, Math.min(w - pad.r, x(CHANGED))), months = [];
    for (let d = new Date(c.from), m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); m < end; m = Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 1, 1)) months.push(m);
    const few = months.filter((_, i) => !small || i % 2 === 0), say = (d, dy = -7) => `<text class="cs-said" x="${(x(d.t) + bar / 2).toFixed(1)}" y="${(y(d.v) + dy).toFixed(1)}" text-anchor="middle">${esc(dayNow(d.t))}, ${pct1(d.v)}</text>`;
    const line = (x0, x9, v, cls, words, right) => (x9 - x0 < 8 ? '' : `<line class="cs-limit ${cls}" x1="${x0.toFixed(1)}" x2="${x9.toFixed(1)}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="cs-limit-text ${cls}" x="${(right ? x9 - 4 : x0 + 6).toFixed(1)}" y="${(y(v) - 6).toFixed(1)}"${right ? ' text-anchor="end"' : ''}>${words}</text>`);
    el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`The largest share of the stake that was offline at one time, day by day since ${fullDay(c.from)}. An ordinary day: ${pct1(c.ordinary)}. The most: ${pct1(c.worst.v)} on ${fullDay(c.worst.t)}`)}">
      ${[0, 10, 20, 30, 40].map(v => `<line class="${v ? 'cs-grid' : 'cs-base'}" x1="${pad.l}" x2="${w - pad.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="cs-axis" x="${pad.l - 7}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${v}%</text>`).join('')}
      ${few.map(m => `<text class="cs-axis" x="${x(m).toFixed(1)}" y="${h - 6}">${new Date(m).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })}</text>`).join('')}
      ${line(pad.l, x1, THIRD, 'is-stop', small ? 'a third was enough' : 'a third of the stake would have stopped it')}${line(x1, w - pad.r, 40, 'is-stop', small ? '40% stops it' : '40% stops the network', true)}${line(x1, w - pad.r, 20, 'is-slow', small ? 'slower' : 'finality gets slower', true)}
      ${c.days.map(d => `<rect class="cs-bar is-${tone(d)}" x="${x(d.t).toFixed(2)}" width="${bar.toFixed(2)}" y="${Math.min(y(d.v), y(0) - 1.2).toFixed(1)}" height="${Math.max(1.2, y(0) - y(d.v)).toFixed(1)}"/>`).join('')}
      ${say(c.worst)}${c.change && c.change !== c.worst && c.change.v >= 3 ? say(c.change) : ''}
      ${c.days.map(d => `<rect class="cs-touch" x="${x(d.t).toFixed(2)}" width="${step.toFixed(2)}" y="${pad.t}" height="${H}" data-tip="${esc(`${fullDay(d.t)}\n${pct1(d.v)} of the stake was offline at ${new Date(d.when).toISOString().slice(11, 16)} UTC${d.t === CHANGED ? '\nThe day of the switch to Alpenglow' : ''}`)}"/>`).join('')}</svg>`;
  };
  draw();
  el.watch?.disconnect();
  el.watch = new ResizeObserver(() => requestAnimationFrame(() => { if (el.isConnected && Number(el.dataset.w) !== el.clientWidth) draw(); }));
  el.watch.observe(el);
}

/** The same for openShare(). */
export function closestPicture(c, url = 'https://sonda.network/outages/#closest') {
  return {
    title: 'How close has Solana come to stopping?', subtitle: `The largest share of the stake that was offline at one time, day by day since ${fullDay(c.from)}`, file: 'sonda-how-close', url,
    footer: 'Until 21 October 2026 a third of the stake was enough to stop the network, now it takes 40%', text: `On an ordinary day ${pct1(c.ordinary)} of Solana's stake is offline at the worst moment. It takes 40% to stop the network.`,
    draw(p, { w, h, pad }) {
      const { ctx } = p, x0 = pad + 52, x9 = w - pad, y0 = 196, y9 = h - 122, end = c.days.at(-1).t + DAY, x = (t) => x0 + ((x9 - x0) * (t - c.from)) / (end - c.from), y = (v) => y9 - ((y9 - y0) * v) / TOP, bar = Math.max(1.5, (x9 - x0) / c.days.length - 1.2), turn = Math.max(x0, Math.min(x9, x(CHANGED)));
      for (const v of [0, 10, 20, 30, 40]) { p.box(x0, y(v), x9 - x0, 1, 0, 'border', 0.9); p.text(`${v}%`, x0 - 10, y(v) + 6, { size: 16, face: 'mono', fill: 'text-muted', align: 'right' }); }
      const rule = (a, b, v, color, words, right) => { ctx.save(); ctx.strokeStyle = p.color(color); ctx.lineWidth = 2.5; ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.moveTo(a, y(v)); ctx.lineTo(b, y(v)); ctx.stroke(); ctx.restore(); p.text(words, right ? b - 4 : a + 8, y(v) - 10, { size: 19, weight: 600, fill: color, ...(right ? { align: 'right' } : {}) }); };
      rule(x0, turn, THIRD, 'status-critical', 'a third would have stopped it'); if (turn < x9 - 10) { rule(turn, x9, 40, 'status-critical', '40% stops it', true); rule(turn, x9, 20, 'status-warning', 'slower', true); }
      for (const d of c.days) p.box(x(d.t), Math.min(y(d.v), y9 - 2), bar, Math.max(2, y9 - y(d.v)), 0, { critical: 'status-critical', warning: 'status-warning', calm: 'cluster-accent' }[tone(d)], tone(d) === 'calm' ? 0.85 : 1);
      p.text(`${dayNow(c.worst.t)}, ${pct1(c.worst.v)}`, x(c.worst.t) + bar / 2, y(c.worst.v) - 14, { size: 20, weight: 600, fill: 'text-primary', align: 'center' });
    },
  };
}
