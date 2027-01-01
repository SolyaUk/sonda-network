/**
 * Line chart of shares over time: hairline grid, one axis, a crosshair whose tooltip lists
 * every line at that moment. Pointer, touch and arrow keys. Colours come from CSS variables,
 * so a change of theme needs no redraw; a change of width draws it again.
 *
 * lineChart(el, { times, series: [{ key, name, color, values, muted, strong, dashed, dots, pass }], fmt, title, height })
 * returns { destroy, point }. values may hold null: the line is interrupted there.
 * pass = numbers of points that the line passes by: their values stand in the tooltip only.
 * Also: cap (values above it are drawn at the top with a mark), floor of the axis from 0 on,
 * area (the space under the first line is tinted), marks [{ t, text, low, foot, left }] (upright lines with a
 * word, low = one row further down, foot = at the base line, left = before the line), ticks [i] (small marks on the base line), rows(i) (rows of the tooltip in place of
 * the lines: [{ name, text, color, strong }]) and onpoint(i or null), so that two charts with
 * one time axis can point at the same moment: chart.point(i) shows it without a tooltip.
 * ondraw() after every drawing: a page that puts something over the line asks spot(i) then, [x, y] of a value inside the chart.
 * xticks [[time, text]] in place of dates, limit { v, text } (a level across the chart), max (the
 * end of the axis, for shares that go to 100%).
 */
import { esc } from './ui.js';
import { dayText, monthText } from './history.js';

const DAY = 86400000;

export function niceStep(max, ticks) {
  const raw = max / ticks, p = 10 ** Math.floor(Math.log10(raw)), n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

/**
 * Where an axis ends: a little above the highest value, or on the next line of the grid when that is near.
 * A whole step with nothing in it would take its room from the chart.
 */
export function axisTop(top, step) {
  const next = Math.ceil((top * 1.02) / step) * step;
  return next - top <= step * 0.35 ? next : top + step * 0.14;
}

/** First days of months, the year in place of January, or every seventh day when the period is short. */
export function timeTicks(t0, t1, room) {
  const out = [], month = (m) => (new Date(m).getUTCMonth() ? monthText(m) : String(new Date(m).getUTCFullYear()));
  if (t1 - t0 > 420 * DAY) {
    // quarters
    for (let d = new Date(t0), m = Date.UTC(d.getUTCFullYear(), Math.floor(d.getUTCMonth() / 3) * 3 + 3, 1); m <= t1; m = Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 3, 1)) out.push([m, month(m)]);
    // every quarter, half a year or a year, so that a January is always among them
    const every = [1, 2].find(k => (out.length / k) * 50 <= room) || 4, year = Math.max(0, out.findIndex(([, text]) => /^\d/.test(text)));
    return out.filter((_, i) => (i - year) % every === 0);
  }
  if (t1 - t0 > 75 * DAY) {
    const d = new Date(t0);
    for (let m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); m <= t1; m = Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 1, 1)) out.push([m, month(m)]);
  } else {
    for (let t = Math.ceil(t0 / DAY) * DAY; t <= t1; t += 7 * DAY) out.push([t, dayText(t, t)]);   // a few weeks: no need to say the year
  }
  const every = Math.max(1, Math.ceil(out.length / Math.max(2, Math.floor(room / 62)))), year = Math.max(0, out.findIndex(([, text]) => /^\d{4}$/.test(text)));
  return out.filter((_, i) => (i - year) % every === 0);
}

/** Path of one line; a gap in the values lifts the pen, a point to pass by does not. */
export function linePath(xs, values, y, pass = []) {
  let d = '', pen = false;
  values.forEach((v, i) => {
    if (pass.includes(i)) return;
    if (v == null) { pen = false; return; }
    d += `${pen ? 'L' : 'M'}${xs[i].toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
  });
  return d;
}

export function lineChart(el, opts) {
  const { times, series, fmt = (v) => `${v}`, title = '', height = 320, cap = Infinity, marks = [], ticks: small = [] } = opts;
  const pad = { l: 40, r: 12, t: 12, b: 26 };
  const t0 = times[0], t1 = times[times.length - 1];
  let top = 1e-9;
  for (const s of series) for (const v of s.values) if (v != null && v > top) top = v;
  const step = opts.max ? opts.max / 4 : top > cap ? cap / 2 : niceStep(top * 1.04, height < 170 ? 2 : 4), yMax = opts.max ?? (top > cap ? cap : marks.some(m => m.text && !m.foot) ? Math.ceil((top * 1.04) / step) * step : axisTop(top, step));   // words at the top need the room
  let xs = [], w = 0, at = null;
  const y = (v) => pad.t + (height - pad.t - pad.b) * (1 - Math.min(v, yMax) / yMax);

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
    const ticks = (opts.xticks || timeTicks(t0, t1, inner)).map(([t, text]) => {
      const x = pad.l + inner * ((t - t0) / (t1 - t0 || 1));
      return `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${height - pad.b}" y2="${height - pad.b + 4}" class="lc-base"/><text x="${x.toFixed(1)}" y="${height - 8}" text-anchor="${x > w - 30 ? 'end' : x < pad.l + 14 ? 'start' : 'middle'}">${esc(text)}</text>`;
    });
    // muted lines first, the selected one on top
    const order = [...series].sort((a, b) => (a.strong ? 1 : 0) - (b.strong ? 1 : 0) || (b.muted ? 1 : 0) - (a.muted ? 1 : 0));
    const lines = order.map(s => {
      const last = s.values[s.values.length - 1];
      return `<g class="lc-line${s.muted ? ' is-muted' : ''}${s.strong ? ' is-strong' : ''}${s.dashed ? ' is-dashed' : ''}" style="--c:${s.color}"><path d="${linePath(xs, s.values, y, s.pass)}"/>${cap < Infinity ? s.values.map((v, i) => (v > yMax ? `<path class="lc-over" d="M${(xs[i] - 3.5).toFixed(1)} ${pad.t + 1}l3.5 -6 3.5 6z"/>` : '')).join('') : ''}${last != null ? `<circle cx="${xs[xs.length - 1].toFixed(1)}" cy="${y(last).toFixed(1)}" r="3"/>` : ''}${s.dots ? s.values.map((v, i) => (v != null && i > 0 && s.values[i - 1] != null ? `<circle cx="${xs[i].toFixed(1)}" cy="${y(v).toFixed(1)}" r="4"/>` : '')).join('') : ''}</g>`;
    });
    // the space under the first line, run by run
    let area = '';
    if (opts.area) {
      let run = [];
      for (let i = 0; i <= xs.length; i++) {
        const v = series[0].values[i];
        if (v != null && i < xs.length) { run.push(i); continue; }
        if (run.length > 1) area += `M${xs[run[0]].toFixed(1)} ${y(0).toFixed(1)}${run.map(k => `L${xs[k].toFixed(1)} ${y(series[0].values[k]).toFixed(1)}`).join('')}L${xs[run[run.length - 1]].toFixed(1)} ${y(0).toFixed(1)}Z`;
        run = [];
      }
      area = `<path class="lc-area" d="${area}" style="--c:${series[0].color}"/>`;
    }
    const upright = marks.filter(m => m.t > t0 && m.t < t1).map(m => {
      const x = pad.l + inner * ((m.t - t0) / (t1 - t0 || 1)), right = m.left || x + 14 + (m.text || '').length * 6.4 > w;
      return [`<line class="lc-mark" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${pad.t}" y2="${height - pad.b}"/>`, m.text ? `<text class="lc-said" x="${(x + (right ? -5 : 5)).toFixed(1)}" y="${m.foot ? height - pad.b - 8 : pad.t + (m.low ? 23 : 9)}" text-anchor="${right ? 'end' : 'start'}">${esc(m.text)}</text>` : ''];
    });
    // every line first, so that none of them crosses the words of another one
    const said = [0, 1].map(k => upright.map(m => m[k]).join('')).join('');
    const level = opts.limit ? `<line class="lc-limit" x1="${pad.l}" x2="${w - pad.r}" y1="${y(opts.limit.v).toFixed(1)}" y2="${y(opts.limit.v).toFixed(1)}"/>${opts.limit.text ? `<text class="lc-limit-text" x="${pad.l + 6}" y="${(y(opts.limit.v) - 5).toFixed(1)}">${esc(opts.limit.text)}</text>` : ''}` : '';
    const spots = small.map(i => `<path class="lc-spot" d="M${(xs[i] - 4).toFixed(1)} ${height - pad.b}l4 -7 4 7z"/>`);
    plot.innerHTML = `<svg width="${w}" height="${height}" viewBox="0 0 ${w} ${height}" aria-hidden="true">${grid.join('')}${ticks.join('')}${said}${area}${level}${lines.join('')}${spots.join('')}<g class="lc-cross" hidden><line y1="${pad.t}" y2="${height - pad.b}"/><g class="lc-dots"></g></g></svg>`;
    if (at != null) show(at, quiet);
    opts.ondraw?.();
  }

  let quiet = false;
  function show(i, still = false) {
    quiet = still;
    at = Math.max(0, Math.min(times.length - 1, i));
    const x = xs[at], cross = plot.querySelector('.lc-cross');
    const rows = series.map(s => ({ s, v: s.values[at] })).filter(r => r.v != null).sort((a, b) => b.v - a.v);
    cross.removeAttribute('hidden');
    const line = cross.querySelector('line'); line.setAttribute('x1', x); line.setAttribute('x2', x);
    cross.querySelector('.lc-dots').innerHTML = rows.map(({ s, v }) => `<circle cx="${x.toFixed(1)}" cy="${y(v).toFixed(1)}" r="${s.strong ? 4.5 : 3.5}" style="--c:${s.color}"${s.muted ? ' class="is-muted"' : ''}/>`).join('');
    if (still) { tip.hidden = true; return; }
    opts.onpoint?.(at);
    const told = opts.rows ? opts.rows(at) : rows.map(({ s, v }) => ({ name: s.name, text: fmt(v), color: s.color, strong: s.strong, muted: s.muted }));
    tip.innerHTML = `<div class="lc-when">${esc(opts.when ? opts.when(at) : dayText(times[at], t1))}</div>` + told.map(r => `<div class="lc-row${r.muted ? ' is-muted' : ''}${r.strong ? ' is-strong' : ''}"><i${r.color ? ` style="background:${r.color}"` : ''}></i><span>${esc(r.name)}</span><b>${esc(r.text)}</b></div>`).join('');
    tip.hidden = false;
    // on the side with more room, never outside the chart
    const tw = tip.offsetWidth, left = x + 14 + tw <= w ? x + 14 : x - 14 - tw;
    tip.style.transform = `translate(${Math.round(Math.max(0, Math.min(w - tw, left)))}px, ${pad.t}px)`;
  }
  function hide(still = false) { if (at != null && !still) opts.onpoint?.(null); at = null; tip.hidden = true; plot.querySelector('.lc-cross')?.setAttribute('hidden', ''); }
  function nearest(clientX) {
    const x = clientX - plot.getBoundingClientRect().left;
    let lo = 0, hi = xs.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] < x) lo = m; else hi = m; }
    return x - xs[lo] < xs[hi] - x ? lo : hi;
  }

  plot.addEventListener('pointermove', (e) => show(nearest(e.clientX)));
  plot.addEventListener('pointerdown', (e) => show(nearest(e.clientX)));
  plot.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
  plot.addEventListener('blur', () => hide());
  plot.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, PageUp: -10, PageDown: 10 }[e.key];
    if (e.key === 'Escape') { hide(); return; }
    if (by == null) return;
    e.preventDefault();
    show(at == null ? times.length - 1 : at + by);
  });
  const away = (e) => { if (at != null && !el.contains(e.target)) hide(); };
  document.addEventListener('pointerdown', away);
  const watch = new ResizeObserver(() => requestAnimationFrame(() => { if (plot.isConnected && plot.clientWidth !== w) draw(); }));
  watch.observe(plot);
  draw();
  return { spot: (i) => (w ? [xs[i], y(series[0].values[i] ?? 0)] : null), point: (i) => (i == null ? hide(true) : show(i, true)), destroy() { watch.disconnect(); document.removeEventListener('pointerdown', away); el.innerHTML = ''; } };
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

/** The axis of a picture to share: p is the painter of share.js. upright: [{ t, text, row, left }] lines at a moment. Returns { X(t), Y(v), x0 }. */
function axes(p, { times, top, fmt, xticks = null, upright = [] }, { x, y, w, h }) {
  const { ctx } = p, left = 62, right = 16, foot = 34, t0 = times[0], t1 = times[times.length - 1];
  const step = niceStep(top * 1.04, 4), max = upright.length ? Math.ceil((top * 1.04) / step) * step : axisTop(top, step), X = (t) => x + left + ((w - left - right) * (t - t0)) / (t1 - t0 || 1), Y = (v) => y + (h - foot) * (1 - v / max), small = { size: 17, face: 'mono', fill: 'text-muted' };
  for (let v = 0; v <= max + 1e-9; v += step) { p.line([[x + left, Y(v)], [x + w, Y(v)]], 1, 'border'); p.text(fmt(v), x + left - 12, Y(v) + 6, { ...small, align: 'right' }); }
  for (const [t, name] of xticks || timeTicks(t0, t1, (w - left) * 0.8)) p.text(name, X(t), y + h, { ...small, align: 'center' });
  for (const { t, text, row = 0, left: before = false } of upright) { ctx.save(); ctx.setLineDash([3, 6]); p.line([[X(t), y], [X(t), Y(0)]], 2, 'text-muted'); ctx.restore(); p.text(text, X(t) + (before ? -10 : 10), y + 16 + 28 * row, { size: 19, weight: 600, fill: 'text-secondary', align: before ? 'right' : 'left' }); }
  return { X, Y, x0: x + left };
}
/** A line that may have gaps. */
function stroke(p, points, wide, color) {
  let part = [];
  for (const q of [...points, null]) { if (q) part.push(q); else { if (part.length > 1) p.line(part, wide, color); part = []; } }
}

/**
 * One line with its axis on the canvas of a picture to share.
 * marks: [{ i, text, below }] name moments of it, for example the lowest one.
 */
export function paintLine(p, { times, values, color, fmt, marks = [], xticks = null, upright = [] }, { x, y, w, h }) {
  const { ctx } = p, { X, Y, x0 } = axes(p, { times, top: Math.max(...values.filter(v => v != null)), fmt, xticks, upright }, { x, y, w, h });
  const known = values.map((v, i) => (v == null ? null : [X(times[i]), Y(v)])), run = known.filter(Boolean);
  ctx.save(); ctx.beginPath(); run.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.lineTo(run[run.length - 1][0], Y(0)); ctx.lineTo(run[0][0], Y(0)); ctx.closePath();
  ctx.globalAlpha = 0.13; ctx.fillStyle = p.color(color); ctx.fill(); ctx.restore();
  stroke(p, known, 4, color);
  for (const { i, text, below } of marks) {
    const [a, b] = known[i], end = i === values.length - 1;
    ctx.save(); ctx.beginPath(); ctx.arc(a, b, 7, 0, 2 * Math.PI); ctx.fillStyle = p.color(color); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = p.color('bg-primary'); ctx.stroke(); ctx.restore();
    const align = end ? 'right' : i === 0 ? 'left' : 'center', at = end ? a + 4 : Math.max(x0 + 4, a), foot = below ? b + 34 : b - 18, type = { size: 20, weight: 600, face: 'mono' };
    p.font(20, 600, 'mono');
    const wide = ctx.measureText(text).width;
    p.box(at - (align === 'right' ? wide : align === 'center' ? wide / 2 : 0) - 5, foot - 19, wide + 10, 26, 5, 'bg-primary', 0.72);
    p.text(text, at, foot, { ...type, align });
  }
}

/** Several lines on one axis; ends = room on the right for their names with the last values. series: [{ name, color, values }] */
export function paintLines(p, { times, series, fmt, last = fmt, upright = [], ends = 280 }, { x, y, w: whole, h }) {
  const w = whole - ends, { ctx } = p, { X, Y } = axes(p, { times, top: Math.max(...series.flatMap(s => s.values.filter(v => v != null))), fmt, upright }, { x, y, w, h }), n = times.length;
  for (const s of [...series].reverse()) stroke(p, s.values.map((v, i) => (v == null ? null : [X(times[i]), Y(v)])).filter((_, i) => !s.pass?.includes(i)), 3.5, s.color);
  // names from the bottom up, each at the end of its line and at least a row above the one before
  const step = 28, low = y + h - 38, list = series.filter(s => s.values[n - 1] != null).map(s => ({ s, v: s.values[n - 1], at: Y(s.values[n - 1]) + 7 })).sort((a, b) => a.v - b.v);
  list.forEach((e, i) => { e.at = Math.min(e.at, i ? list[i - 1].at - step : low); });
  for (let i = list.length - 1, top = y + 16; i >= 0; i--) { if (list[i].at < top) list[i].at = top; top = list[i].at + step; }
  for (const e of list) {
    ctx.save(); ctx.fillStyle = p.color(e.s.color); ctx.beginPath(); ctx.arc(x + w + 14, e.at - 7, 7, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
    const wide = p.text(e.s.name, x + w + 30, e.at, { size: 19, weight: 500, max: ends - 105 });
    p.text(last(e.v), x + w + 38 + wide, e.at, { size: 18, face: 'mono', fill: 'text-secondary' });
  }
}
