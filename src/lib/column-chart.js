/**
 * Columns made of parts that lie on one another: what came in and from where, one column for an
 * epoch or a month. The frame, the tooltip, pointer, touch and arrow keys are those of
 * line-chart.js, whose styles it shares; a change of width draws it again.
 *
 * columnChart(el, { cols: [{ parts: [value of every series], mark, faint }], series: [{ name, color }], fmt, title, height, rows, when, xticks, level, since })
 *   a part may be less than nothing: its column hangs under the line of nothing, in the colour series[k].under
 *   mark    a short line across the column, to compare it with (the middle of others); null = none
 *   faint   a column that is not whole yet, for example the month that is not over
 *   level   { v, from, text, strong } or a list of them: a line across the columns from the one with this number on
 *   since   { i, text }: an upright line before the column with this number, from which something else is counted
 *   xticks  [[number of the column, text]], when(i) and rows(i) as in line-chart.js
 * returns { destroy }.
 */
import { esc } from './ui.js';
import { axisTop, niceStep } from './line-chart.js';

const PAD = { l: 40, r: 6, t: 14, b: 26 };

export function columnChart(el, { cols, series, fmt = (v) => `${v}`, title = '', height = 260, rows, when, xticks = [], level = null, since = null }) {
  const levels = [level].flat().filter(Boolean);
  const sum = (c) => c.parts.reduce((a, v) => a + (v || 0), 0), top = Math.max(1e-9, ...levels.map(l => l.v * 1.15), ...cols.map(c => Math.max(sum(c), c.mark || 0))), deep = Math.max(0, ...cols.map(c => -Math.min(0, ...c.parts))), step = niceStep((top + deep) * 1.04, 4), yMax = axisTop(top, step), yMin = deep ? -axisTop(deep, step) : 0;
  const y = (v) => PAD.t + (height - PAD.t - PAD.b) * (1 - (v - yMin) / (yMax - yMin));
  let w = 0, slot = 0, at = null;
  el.classList.add('lchart', 'cchart');
  el.innerHTML = `<div class="lchart-plot" tabindex="0" role="img" aria-label="${esc(title)}"></div><div class="lchart-tip" hidden></div>`;
  const plot = el.querySelector('.lchart-plot'), tip = el.querySelector('.lchart-tip');

  function draw() {
    w = plot.clientWidth;
    if (!w) return;
    slot = (w - PAD.l - PAD.r) / cols.length;
    const gap = slot > 24 ? Math.min(14, slot * 0.28) : slot > 7 ? 2 : 1, wide = Math.max(1.5, Math.min(46, slot - gap)), left = (i) => PAD.l + slot * i + (slot - wide) / 2;
    const grid = [];
    for (let v = Math.ceil(yMin / step) * step; v <= yMax + 1e-9; v += step) grid.push(`<line x1="${PAD.l}" x2="${w - PAD.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="${Math.abs(v) < 1e-9 ? 'lc-base' : 'lc-grid'}"/><text x="${PAD.l - 8}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${fmt(Math.abs(v) < 1e-9 ? 0 : v)}</text>`);
    const bars = cols.map((c, i) => {
      let low = 0;
      const parts = c.parts.map((v, k) => { if (v < 0) return `<rect x="${left(i).toFixed(1)}" y="${y(0).toFixed(1)}" width="${wide.toFixed(1)}" height="${Math.max(0.6, y(v) - y(0)).toFixed(1)}" fill="${series[k].under || series[k].color}"/>`; if (!(v > 0)) return ''; const a = y(low), b = y(low += v), h = a - b; return h < 0.25 ? '' : `<rect x="${left(i).toFixed(1)}" y="${b.toFixed(1)}" width="${wide.toFixed(1)}" height="${Math.max(0.6, h - (h > 3 && wide > 3 ? 1 : 0)).toFixed(1)}" fill="${series[k].color}"/>`; }).join('');
      return `<g class="cc-col${c.faint ? ' is-faint' : ''}" data-i="${i}">${parts}${c.mark != null ? `<line class="cc-mark" x1="${(left(i) - Math.min(2, gap / 2)).toFixed(1)}" x2="${(left(i) + wide + Math.min(2, gap / 2)).toFixed(1)}" y1="${y(c.mark).toFixed(1)}" y2="${y(c.mark).toFixed(1)}"/>` : ''}</g>`;
    });
    const ticks = xticks.map(([i, text]) => { const x = PAD.l + slot * (i + 0.5); return `<text x="${x.toFixed(1)}" y="${height - 8}" text-anchor="${x > w - 26 ? 'end' : x < PAD.l + 14 ? 'start' : 'middle'}">${esc(text)}</text>`; });
    const line = levels.map(l => `<line class="lc-limit${l.strong ? ' is-strong' : ''}" x1="${(PAD.l + slot * (l.from || 0)).toFixed(1)}" x2="${w - PAD.r}" y1="${y(l.v).toFixed(1)}" y2="${y(l.v).toFixed(1)}"/>${l.text ? `<text class="lc-limit-text" x="${(PAD.l + slot * (l.from || 0) + 4).toFixed(1)}" y="${(y(l.v) - 6).toFixed(1)}">${esc(l.text)}</text>` : ''}`).join('');
    const edge = since ? PAD.l + slot * since.i : 0, upright = since ? `<line class="lc-mark" x1="${edge.toFixed(1)}" x2="${edge.toFixed(1)}" y1="${PAD.t}" y2="${height - PAD.b}"/><text x="${(edge + (edge > w / 2 ? -7 : 7)).toFixed(1)}" y="${PAD.t + 10}" text-anchor="${edge > w / 2 ? 'end' : 'start'}">${esc(since.text)}</text>` : '';
    plot.innerHTML = `<svg width="${w}" height="${height}" viewBox="0 0 ${w} ${height}" aria-hidden="true">${grid.join('')}${ticks.join('')}<rect class="cc-over" y="${PAD.t}" height="${height - PAD.t - PAD.b}" width="${slot.toFixed(1)}" hidden/>${bars.join('')}${line}${upright}</svg>`;
    if (at != null) show(at);
  }
  function show(i) {
    at = Math.max(0, Math.min(cols.length - 1, i));
    const over = plot.querySelector('.cc-over'), x = PAD.l + slot * at;
    over.setAttribute('x', x.toFixed(1)); over.removeAttribute('hidden');
    tip.innerHTML = `<div class="lc-when">${esc(when(at))}</div>${rows(at).map(r => `<div class="lc-row${r.muted ? ' is-muted' : ''}${r.strong ? ' is-strong' : ''}"><i${r.color ? ` style="background:${r.color}"` : ' style="background:none"'}></i>${esc(r.name)}<b>${esc(r.text)}</b></div>`).join('')}`;
    tip.hidden = false;
    const tw = tip.offsetWidth, place = x + slot + 10 + tw <= w ? x + slot + 10 : x - 10 - tw;
    tip.style.transform = `translate(${Math.round(Math.max(0, Math.min(w - tw, place)))}px, ${PAD.t}px)`;
  }
  function hide() { at = null; tip.hidden = true; plot.querySelector('.cc-over')?.setAttribute('hidden', ''); }
  const under = (e) => Math.floor((e.clientX - plot.getBoundingClientRect().left - PAD.l) / slot);
  plot.addEventListener('pointermove', (e) => show(under(e)));
  plot.addEventListener('pointerdown', (e) => show(under(e)));
  plot.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
  plot.addEventListener('blur', hide);
  plot.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, PageUp: -10, PageDown: 10 }[e.key];
    if (e.key === 'Escape') { hide(); return; }
    if (by == null) return;
    e.preventDefault();
    show(at == null ? cols.length - 1 : at + by);
  });
  const away = (e) => { if (at != null && !el.contains(e.target)) hide(); };
  document.addEventListener('pointerdown', away);
  const watch = new ResizeObserver(() => requestAnimationFrame(() => { if (plot.isConnected && plot.clientWidth !== w) draw(); }));
  watch.observe(plot);
  draw();
  return { destroy() { watch.disconnect(); document.removeEventListener('pointerdown', away); el.innerHTML = ''; } };
}
