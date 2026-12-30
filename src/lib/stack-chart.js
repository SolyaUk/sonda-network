/**
 * Shares of a whole over time as bands that lie on one another, the first series at the bottom.
 * A crosshair with a tooltip that lists the bands from the top down. Pointer, touch and arrow
 * keys as in line-chart.js, whose styles it shares. Names stand inside the bands where they fit.
 *
 * stackChart(el, { times, series: [{ key, name, short, color, values, hatch }], fmt, title, height, groups, marks, when, max, unit })
 *   groups  [{ to, name, label }]: a line over the series with the key `to`; its name and the share
 *           of everything from the last such line up to it stand in the tooltip, the label at the
 *           line; edge: false draws no line
 *   marks   [{ t, text }]: a moment with a word over it
 *   hatch   stripes: two series that cannot be told apart at that time
 *   max     the end of the axis, 100 when it is left out; unit = what stands after its numbers, %
 * returns { destroy }.
 */
import { esc } from './ui.js';
import { dayText } from './history.js';
import { timeTicks } from './line-chart.js';

const PAD = { l: 40, r: 10, t: 10, b: 26 }, LETTER = 6.6, HEAD = 16;

/** Lower and upper edge of every band: [[low, high] per moment] per series. */
export function layersOf(series, n) {
  const at = new Array(n).fill(0);
  return series.map(s => at.map((low, i) => { at[i] = low + (s.values[i] || 0); return [low, at[i]]; }));
}
/**
 * Where a name fits into a band: the middle of the widest free space, null when there is none.
 * x(i) and y(v) lead to pixels, wide and high are the size of the name.
 */
export function spotFor(layer, x, y, wide, high, x0, x1) {
  let best = null;
  const n = layer.length;
  for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 90))) {
    const c = x(i);
    if (c - wide / 2 < x0 || c + wide / 2 > x1) continue;
    let top = -1e9, low = 1e9;
    for (let k = i; k >= 0 && x(k) >= c - wide / 2; k--) { top = Math.max(top, y(layer[k][1])); low = Math.min(low, y(layer[k][0])); }
    for (let k = i; k < n && x(k) <= c + wide / 2; k++) { top = Math.max(top, y(layer[k][1])); low = Math.min(low, y(layer[k][0])); }
    const room = low - top;
    if (room >= high && (!best || room > best.room)) best = { room, x: c, y: (low + top) / 2 };
  }
  return best;
}

/** Where the upper edge of a band is off the ground: [[from, to], ...]. A line along the axis says nothing. */
function runs(layer, max) {
  const out = [];
  layer.forEach(([, v], i) => { const up = v > 0.004 * max, run = out[out.length - 1]; if (up && run && run[1] === i - 1) run[1] = i; else if (up) out.push([Math.max(0, i - 1), i]); });
  return out;
}

export function stackChart(el, opts) {
  const { times, series, fmt = (v) => `${v}`, title = '', height = 340, groups = [], marks = [], max = 100, unit = '%' } = opts, n = times.length;
  const t0 = times[0], t1 = times[n - 1], layers = layersOf(series, n), hatch = `hatch-${Math.random().toString(36).slice(2, 8)}`;
  let xs = [], w = 0, at = null;
  const head = PAD.t + (marks.length ? HEAD : 0), y = (v) => head + (height - head - PAD.b) * (1 - Math.min(v, max) / max);
  el.classList.add('lchart', 'schart');
  el.innerHTML = `<div class="lchart-plot" tabindex="0" role="img" aria-label="${esc(title)}"></div><div class="lchart-tip" hidden></div>`;
  const plot = el.querySelector('.lchart-plot'), tip = el.querySelector('.lchart-tip');
  const last = groups.map(g => series.findIndex(s => s.key === g.to));

  function draw() {
    w = plot.clientWidth;
    if (!w) return;
    const inner = w - PAD.l - PAD.r;
    xs = times.map(t => PAD.l + inner * (t1 > t0 ? (t - t0) / (t1 - t0) : 0.5));
    const edge = (k, side) => layers[k].map((v, i) => `${xs[i].toFixed(1)} ${y(v[side]).toFixed(1)}`);
    const bands = series.map((s, k) => (s.values.some(v => v > 0) ? `<path class="sc-band" data-k="${k}" d="M${edge(k, 1).join('L')}L${edge(k, 0).reverse().join('L')}Z" style="--c:${s.color}"${s.hatch ? ` fill="url(#${hatch})"` : ''}/>` : '')).join('');
    const grid = [0, 25, 50, 75, 100].map(p => (p * max) / 100).map(v => `<text x="${PAD.l - 8}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${v.toLocaleString('en-US', { maximumFractionDigits: 1 })}${unit}</text><line x1="${PAD.l}" x2="${w - PAD.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="${v === 0 ? 'lc-base' : 'sc-grid'}"/>`).join('');
    const ticks = timeTicks(t0, t1, inner).map(([t, text]) => { const x = PAD.l + inner * ((t - t0) / (t1 - t0 || 1)); return `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${height - PAD.b}" y2="${height - PAD.b + 4}" class="lc-base"/><text x="${x.toFixed(1)}" y="${height - 8}" text-anchor="${x > w - 30 ? 'end' : x < PAD.l + 14 ? 'start' : 'middle'}">${esc(text)}</text>`; }).join('');
    const names = series.map((s, k) => {
      const spot = [s.name, s.short].filter(Boolean).map(text => { const p = spotFor(layers[k], (i) => xs[i], y, text.length * LETTER + 12, 17, PAD.l, w - PAD.r); return p && { ...p, text }; }).find(Boolean);
      return spot ? `<text class="sc-name" x="${spot.x.toFixed(1)}" y="${(spot.y + 4).toFixed(1)}" text-anchor="middle">${esc(spot.text)}</text>` : '';
    }).join('');
    const lines = last.slice(0, -1).map((k, g) => (k < 0 || groups[g].edge === false ? '' : `<path class="sc-edge" d="${runs(layers[k], max).map(([a, b]) => `M${edge(k, 1).slice(a, b + 1).join('L')}`).join('')}"/>${groups[g].label ? `<text class="sc-label" x="${w - PAD.r - 6}" y="${(Math.min(...layers[k].slice(-Math.ceil(n * 0.16)).map(v => y(v[1]))) - 7).toFixed(1)}" text-anchor="end">${esc(groups[g].label)}</text>` : ''}`)).join('');
    const said = marks.filter(m => m.t > t0 && m.t < t1).map(m => { const x = PAD.l + inner * ((m.t - t0) / (t1 - t0 || 1)); return `<line class="lc-mark" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${head - 5}" y2="${height - PAD.b}"/><text x="${x.toFixed(1)}" y="${head - 9}" text-anchor="${x > w - 40 ? 'end' : 'middle'}">${esc(m.text)}</text>`; }).join('');
    const stripes = series.find(s => s.hatch);
    plot.innerHTML = `<svg width="${w}" height="${height}" viewBox="0 0 ${w} ${height}" aria-hidden="true">${stripes ? `<defs><pattern id="${hatch}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="${stripes.hatch[0]}"/><rect width="3.5" height="7" fill="${stripes.hatch[1]}"/></pattern></defs>` : ''}${bands}${grid}${lines}${said}${names}${ticks}<g class="lc-cross" hidden><line y1="${PAD.t}" y2="${height - PAD.b}"/></g></svg>`;
    if (at != null) show(at);
  }
  /** The bands of one moment from the top down, with the sum of a group over its members. */
  function rowsAt(i) {
    const rows = [], sum = (from, to) => series.slice(from, to + 1).reduce((a, s) => a + (s.values[i] || 0), 0);
    for (let k = series.length - 1; k >= 0; k--) {
      const g = last.indexOf(k);
      if (g >= 0 && groups[g].name) rows.push({ head: true, name: groups[g].name, text: fmt(sum((last[g - 1] ?? -1) + 1, k)) });
      if (series[k].values[i] > 0) rows.push({ name: series[k].name, text: fmt(series[k].values[i]), color: series[k].hatch ? series[k].hatch[0] : series[k].color, k });
    }
    return rows.filter((r, i2) => !r.head || (rows[i2 + 1] && !rows[i2 + 1].head));
  }
  function show(i) {
    at = Math.max(0, Math.min(n - 1, i));
    const x = xs[at], cross = plot.querySelector('.lc-cross'), line = cross.querySelector('line');
    cross.removeAttribute('hidden'); line.setAttribute('x1', x); line.setAttribute('x2', x);
    tip.innerHTML = `<div class="lc-when">${esc(opts.when ? opts.when(at) : dayText(times[at], t1))}</div>${rowsAt(at).map(r => (r.head ? `<div class="lc-row is-head"><span>${esc(r.name)}</span><b>${esc(r.text)}</b></div>` : `<div class="lc-row"><i style="background:${r.color}"></i><span>${esc(r.name)}</span><b>${esc(r.text)}</b></div>`)).join('')}`;
    tip.hidden = false;
    const tw = tip.offsetWidth, left = x + 14 + tw <= w ? x + 14 : x - 14 - tw;
    tip.style.transform = `translate(${Math.round(Math.max(0, Math.min(w - tw, left)))}px, ${PAD.t}px)`;
  }
  function hide() { at = null; tip.hidden = true; plot.querySelector('.lc-cross')?.setAttribute('hidden', ''); }
  function nearest(clientX) {
    const x = clientX - plot.getBoundingClientRect().left;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] < x) lo = m; else hi = m; }
    return x - xs[lo] < xs[hi] - x ? lo : hi;
  }
  plot.addEventListener('pointermove', (e) => show(nearest(e.clientX)));
  plot.addEventListener('pointerdown', (e) => show(nearest(e.clientX)));
  plot.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
  plot.addEventListener('blur', hide);
  plot.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, PageUp: -10, PageDown: 10 }[e.key];
    if (e.key === 'Escape') { hide(); return; }
    if (by == null) return;
    e.preventDefault();
    show(at == null ? n - 1 : at + by);
  });
  const away = (e) => { if (at != null && !el.contains(e.target)) hide(); };
  document.addEventListener('pointerdown', away);
  const watch = new ResizeObserver(() => requestAnimationFrame(() => { if (plot.isConnected && plot.clientWidth !== w) draw(); }));
  watch.observe(plot);
  draw();
  return { destroy() { watch.disconnect(); document.removeEventListener('pointerdown', away); el.innerHTML = ''; el.classList.remove('schart'); } };
}

function stripes(ctx, [a, b]) {
  const c = document.createElement('canvas'), q = c.getContext('2d');
  c.width = c.height = 12;
  q.fillStyle = a; q.fillRect(0, 0, 12, 12);
  q.fillStyle = b;
  for (const x of [-12, 0, 12]) { q.beginPath(); q.moveTo(x, 12); q.lineTo(x + 6, 12); q.lineTo(x + 18, 0); q.lineTo(x + 12, 0); q.fill(); }
  return ctx.createPattern(c, 'repeat');
}

/**
 * The same on the canvas of a picture to share: p is the painter of share.js. ends = room on the
 * right for the names of the bands with their last values, fmt = how these read.
 */
export function paintStack(p, { times, series, groups = [], max = 100, ends = 0, fmt = (v) => `${v.toFixed(1)}%` }, { x, y, w: whole, h }) {
  const w = whole - ends;
  const { ctx } = p, left = 66, foot = 34, n = times.length, t0 = times[0], t1 = times[n - 1], layers = layersOf(series, n);
  const X = (i) => x + left + ((w - left) * (times[i] - t0)) / (t1 - t0 || 1), Y = (v) => y + (h - foot) * (1 - Math.min(v, max) / max), small = { size: 17, face: 'mono', fill: 'text-muted' };
  series.forEach((s, k) => {
    if (!s.values.some(v => v > 0)) return;
    ctx.save(); ctx.beginPath();
    layers[k].forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v[1])) : ctx.moveTo(X(i), Y(v[1]))));
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(X(i), Y(layers[k][i][0]));
    ctx.closePath(); ctx.fillStyle = s.hatch ? stripes(ctx, s.hatch.map(p.color)) : p.color(s.color); ctx.fill();
    ctx.strokeStyle = p.color('bg-primary'); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  });
  for (const v of [0, 25, 50, 75, 100].map(q => (q * max) / 100)) p.text(`${+v.toFixed(1)}%`, x + left - 12, Y(v) + 6, { ...small, align: 'right' });
  for (const [t, name] of timeTicks(t0, t1, (w - left) * 0.8)) p.text(name, x + left + ((w - left) * (t - t0)) / (t1 - t0), y + h, { ...small, align: 'center' });
  for (const g of groups.slice(0, -1)) {
    const k = series.findIndex(s => s.key === g.to);
    if (k < 0 || g.edge === false) continue;
    for (const [a, b] of runs(layers[k], max)) p.line(layers[k].slice(a, b + 1).map((v, i) => [X(a + i), Y(v[1])]), 4, 'text-primary');
    if (!g.label) continue;
    const top = Math.min(...layers[k].slice(-Math.ceil(n * 0.2)).map(v => Y(v[1]))) - 13;
    ctx.save(); p.font(21, 600, 'body'); ctx.textAlign = 'right'; ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = p.color('bg-primary'); ctx.strokeText(g.label, x + w - 10, top); ctx.fillStyle = p.color('text-primary'); ctx.fillText(g.label, x + w - 10, top); ctx.restore();
  }
  if (ends) {
    // from the bottom up, each at the middle of its band and at least a line above the one before
    const step = 27, low = y + h - foot - 4, list = series.map((s, k) => ({ s, v: s.values[n - 1] || 0, at: (Y(layers[k][n - 1][0]) + Y(layers[k][n - 1][1])) / 2 + 7 })).filter(e => e.v >= max * 0.005);
    list.forEach((e, i) => { e.at = Math.min(e.at, i ? list[i - 1].at - step : low); });
    for (let i = list.length - 1, top = y + 16; i >= 0; i--) { if (list[i].at < top) list[i].at = top; top = list[i].at + step; }
    for (const e of list) {
      ctx.save(); ctx.fillStyle = p.color(e.s.color); ctx.beginPath(); ctx.arc(x + w + 24, e.at - 7, 7, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
      const wide = p.text(e.s.name, x + w + 40, e.at, { size: 19, weight: 500 });
      p.text(fmt(e.v), x + w + 48 + wide, e.at, { size: 18, face: 'mono', fill: 'text-secondary' });
    }
  }
  series.forEach((s, k) => {
    for (const text of [s.name, s.short].filter(Boolean)) {
      p.font(20, 600, 'body');
      const spot = spotFor(layers[k], X, Y, ctx.measureText(text).width + 22, 27, x + left, x + w);
      if (spot) { p.text(text, spot.x, spot.y + 7, { size: 20, weight: 600, align: 'center', fill: '#0b0b12' }); break; }
    }
  });
}
