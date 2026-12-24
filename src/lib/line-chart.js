/**
 * Line chart of shares over time: hairline grid, one axis, a crosshair whose tooltip lists
 * every line at that moment. Pointer, touch and arrow keys. Colours come from CSS variables,
 * so a change of theme needs no redraw; a change of width draws it again.
 *
 * lineChart(el, { times, series: [{ key, name, color, values, muted, strong }], fmt, title, height })
 * returns { destroy }. values may hold null: the line is interrupted there.
 */
import { esc } from './ui.js';
import { dayText, monthText } from './history.js';

const DAY = 86400000;

function niceStep(max, ticks) {
  const raw = max / ticks, p = 10 ** Math.floor(Math.log10(raw)), n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

/** First days of months, or every seventh day when the period is short. */
function timeTicks(t0, t1, room) {
  const out = [];
  if (t1 - t0 > 75 * DAY) {
    const d = new Date(t0);
    for (let m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); m <= t1; m = Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 1, 1)) out.push([m, monthText(m)]);
  } else {
    for (let t = Math.ceil(t0 / DAY) * DAY; t <= t1; t += 7 * DAY) out.push([t, dayText(t, t1)]);
  }
  const every = Math.max(1, Math.ceil(out.length / Math.max(2, Math.floor(room / 62))));
  return out.filter((_, i) => i % every === 0);
}

/** Path of one line; a gap in the values lifts the pen. */
export function linePath(xs, values, y) {
  let d = '', pen = false;
  values.forEach((v, i) => {
    if (v == null) { pen = false; return; }
    d += `${pen ? 'L' : 'M'}${xs[i].toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
  });
  return d;
}

export function lineChart(el, opts) {
  const { times, series, fmt = (v) => `${v}`, title = '', height = 320 } = opts;
  const pad = { l: 40, r: 12, t: 12, b: 26 };
  const t0 = times[0], t1 = times[times.length - 1];
  const top = Math.max(1e-9, ...series.flatMap(s => s.values.filter(v => v != null)));
  const step = niceStep(top * 1.04, 4), yMax = Math.ceil((top * 1.04) / step) * step;
  let xs = [], w = 0, at = null;
  const y = (v) => pad.t + (height - pad.t - pad.b) * (1 - v / yMax);

  el.classList.add('lchart');
  el.innerHTML = `<div class="lchart-plot" tabindex="0" role="img" aria-label="${esc(title)}"></div><div class="lchart-tip" hidden></div>`;
  const plot = el.querySelector('.lchart-plot'), tip = el.querySelector('.lchart-tip');

  function draw() {
    w = plot.clientWidth;
    if (!w) return;
    const inner = w - pad.l - pad.r;
    xs = times.map(t => pad.l + inner * (t1 > t0 ? (t - t0) / (t1 - t0) : 0.5));
    const grid = [];
    for (let v = 0; v <= yMax + 1e-9; v += step) grid.push(`<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="${v === 0 ? 'lc-base' : 'lc-grid'}"/><text x="${pad.l - 8}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${esc(fmt(v))}</text>`);
    const ticks = timeTicks(t0, t1, inner).map(([t, text]) => {
      const x = pad.l + inner * ((t - t0) / (t1 - t0 || 1));
      return `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${height - pad.b}" y2="${height - pad.b + 4}" class="lc-base"/><text x="${x.toFixed(1)}" y="${height - 8}" text-anchor="${x > w - 30 ? 'end' : x < pad.l + 14 ? 'start' : 'middle'}">${esc(text)}</text>`;
    });
    // muted lines first, the selected one on top
    const order = [...series].sort((a, b) => (a.strong ? 1 : 0) - (b.strong ? 1 : 0) || (b.muted ? 1 : 0) - (a.muted ? 1 : 0));
    const lines = order.map(s => {
      const last = s.values[s.values.length - 1];
      return `<g class="lc-line${s.muted ? ' is-muted' : ''}${s.strong ? ' is-strong' : ''}" style="--c:${s.color}"><path d="${linePath(xs, s.values, y)}"/>${last != null ? `<circle cx="${xs[xs.length - 1].toFixed(1)}" cy="${y(last).toFixed(1)}" r="3"/>` : ''}</g>`;
    });
    plot.innerHTML = `<svg width="${w}" height="${height}" viewBox="0 0 ${w} ${height}" aria-hidden="true">${grid.join('')}${ticks.join('')}${lines.join('')}<g class="lc-cross" hidden><line y1="${pad.t}" y2="${height - pad.b}"/><g class="lc-dots"></g></g></svg>`;
    if (at != null) show(at);
  }

  function show(i) {
    at = Math.max(0, Math.min(times.length - 1, i));
    const x = xs[at], cross = plot.querySelector('.lc-cross');
    const rows = series.map(s => ({ s, v: s.values[at] })).filter(r => r.v != null).sort((a, b) => b.v - a.v);
    cross.removeAttribute('hidden');
    const line = cross.querySelector('line'); line.setAttribute('x1', x); line.setAttribute('x2', x);
    cross.querySelector('.lc-dots').innerHTML = rows.map(({ s, v }) => `<circle cx="${x.toFixed(1)}" cy="${y(v).toFixed(1)}" r="${s.strong ? 4.5 : 3.5}" style="--c:${s.color}"${s.muted ? ' class="is-muted"' : ''}/>`).join('');
    tip.innerHTML = `<div class="lc-when">${esc(opts.when ? opts.when(at) : dayText(times[at], t1))}</div>` + rows.map(({ s, v }) => `<div class="lc-row${s.muted ? ' is-muted' : ''}${s.strong ? ' is-strong' : ''}"><i style="background:${s.color}"></i><span>${esc(s.name)}</span><b>${esc(fmt(v))}</b></div>`).join('');
    tip.hidden = false;
    // on the side with more room, never outside the chart
    const tw = tip.offsetWidth, left = x + 14 + tw <= w ? x + 14 : x - 14 - tw;
    tip.style.transform = `translate(${Math.round(Math.max(0, Math.min(w - tw, left)))}px, ${pad.t}px)`;
  }
  function hide() { at = null; tip.hidden = true; plot.querySelector('.lc-cross')?.setAttribute('hidden', ''); }
  function nearest(clientX) {
    const x = clientX - plot.getBoundingClientRect().left;
    let lo = 0, hi = xs.length - 1;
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
    show(at == null ? times.length - 1 : at + by);
  });
  const away = (e) => { if (at != null && !el.contains(e.target)) hide(); };
  document.addEventListener('pointerdown', away);
  const watch = new ResizeObserver(() => { if (plot.clientWidth !== w) draw(); });
  watch.observe(plot);
  draw();
  return { destroy() { watch.disconnect(); document.removeEventListener('pointerdown', away); el.innerHTML = ''; } };
}

/** Small line without axes: where a number was and where it is. */
export function sparkline(values, { width = 220, height = 46, color = 'var(--cluster-accent)' } = {}) {
  const known = values.filter(v => v != null);
  if (known.length < 2) return '';
  const lo = Math.min(...known), hi = Math.max(...known), span = hi - lo || 1;
  const xs = values.map((_, i) => 3 + (width - 6) * i / (values.length - 1));
  const y = (v) => 5 + (height - 10) * (1 - (v - lo) / span);
  const last = values.length - 1;
  return `<svg class="spark" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true" style="--c:${color}"><path d="${linePath(xs, values, y)}" vector-effect="non-scaling-stroke"/>${values[last] != null ? `<circle cx="${xs[last]}" cy="${y(values[last]).toFixed(1)}" r="2.6"/>` : ''}</svg>`;
}

/**
 * One line with its axis on the canvas of a picture to share: p is the painter of share.js.
 * marks: [{ i, text, below }] name moments of it, for example the lowest one.
 */
export function paintLine(p, { times, values, color, fmt, marks = [] }, { x, y, w, h }) {
  const { ctx } = p, left = 62, right = 16, foot = 34, t0 = times[0], t1 = times[times.length - 1], top = Math.max(...values.filter(v => v != null));
  const step = niceStep(top * 1.04, 4), max = Math.ceil((top * 1.04) / step) * step, X = (t) => x + left + ((w - left - right) * (t - t0)) / (t1 - t0 || 1), Y = (v) => y + (h - foot) * (1 - v / max), small = { size: 17, face: 'mono', fill: 'text-muted' };
  for (let v = 0; v <= max + step / 2; v += step) { p.line([[x + left, Y(v)], [x + w, Y(v)]], 1, 'border'); p.text(fmt(v), x + left - 12, Y(v) + 6, { ...small, align: 'right' }); }
  for (const [t, name] of timeTicks(t0, t1, (w - left) * 0.8)) p.text(name, X(t), y + h, { ...small, align: 'center' });
  const known = values.map((v, i) => (v == null ? null : [X(times[i]), Y(v)])), run = known.filter(Boolean);
  ctx.save(); ctx.beginPath(); run.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.lineTo(run[run.length - 1][0], Y(0)); ctx.lineTo(run[0][0], Y(0)); ctx.closePath();
  ctx.globalAlpha = 0.13; ctx.fillStyle = p.color(color); ctx.fill(); ctx.restore();
  let part = [];
  for (const q of [...known, null]) { if (q) part.push(q); else { if (part.length > 1) p.line(part, 4, color); part = []; } }
  for (const { i, text, below } of marks) {
    const [a, b] = known[i], end = i === values.length - 1;
    ctx.save(); ctx.beginPath(); ctx.arc(a, b, 7, 0, 2 * Math.PI); ctx.fillStyle = p.color(color); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = p.color('bg-primary'); ctx.stroke(); ctx.restore();
    p.text(text, end ? a + 4 : Math.max(x + left + 4, a), below ? b + 32 : b - 18, { size: 20, weight: 600, face: 'mono', align: end ? 'right' : i === 0 ? 'left' : 'center' });
  }
}
