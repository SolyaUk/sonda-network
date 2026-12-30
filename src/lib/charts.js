/**
 * Shared SVG chart builders. Moved out of index.astro on 2026-09-10 so /validators
 * (breakdown cards) and future pages draw the same donut as the homepage.
 */
import { fmt, fmtShare } from './formatters.js';

export const PIE_PALETTE = ['#3b82f6', '#a78bfa', '#22d3ee', '#f97316', '#22c55e', '#eab308', '#ef4444', '#e879f9', '#06b6d4', '#fbbf24', '#8b5cf6', '#10b981'];

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const TURN = 2 * Math.PI;
/** An arc of a ring around (c, c), from a to b in parts of a whole turn that begins at the top. */
const arc = (c, r, a, b) => { const p = (t) => `${(c + r * Math.sin(t * TURN)).toFixed(2)} ${(c - r * Math.cos(t * TURN)).toFixed(2)}`; return b - a > 0.999 ? `M${p(0)}A${r} ${r} 0 1 1 ${p(0.5)}A${r} ${r} 0 1 1 ${p(0)}` : `M${p(a)}A${r} ${r} 0 ${b - a > 0.5 ? 1 : 0} 1 ${p(b)}`; };
/** The chosen rows of a list come up only from below those that are seen anyway: a row must not run away from the pointer that has just pressed it. rank: 0 for a row that is not chosen. */
export function chosenUp(rows, rank, seen) {
  const late = rows.slice(seen).filter(x => rank(x) > 0).sort((a, b) => rank(b) - rank(a)), up = new Set(late);
  return late.length ? [...late, ...rows.filter(x => !up.has(x))] : rows;
}
/** How many of the largest hold half of all together, and what part they hold: { n, part }. */
export function halfOf(values) {
  const v = values.filter(x => x > 0).sort((a, b) => b - a), all = v.reduce((a, x) => a + x, 0);
  let n = 0, got = 0;
  while (n < v.length && got < all / 2) got += v[n++];
  return { n, part: all ? got / all : 0 };
}

/**
 * Donut chart. items: [{ label, value, color?, title?, text?, mark?, key?, attrs? }]: text = its share as the list writes it; mark = a flag or a logo, for the legend and,
 * where the ring is large, on its segment; key ties a segment to its row (data-ring, see linkDonuts); attrs = more attributes
 * of the segment, such as those that make a press on it filter the list.
 * opts: size, ringR, innerR; mid = [figure, words] for the middle; half = the part of the turn that an outer line marks;
 * lines = [{ part, cls, tip }] for more than one such line, from the inside out.
 * Returns { svg, legend }: legend uses the donut-legend-* classes from cards.css (the homepage layout). Callers that want a
 * different legend use `svg` only; its box is .donut-svg or .donut-mini.
 */
export function renderDonut(items, opts = {}) {
  if (!items || items.length === 0) return { svg: '<div style="color:var(--text-muted); font-size:0.78rem;">No data</div>', legend: '' };
  const list = items.filter(it => it.value > 0), total = list.reduce((s, it) => s + it.value, 0) || 1;
  const size = opts.size ?? 130, c = size / 2, out = opts.ringR ?? 56, inn = opts.innerR ?? 36, r = (out + inn) / 2, w = out - inn;
  const gap = list.length > 1 ? (size > 120 ? 2.4 : 1.6) / (TURN * r) : 0, segs = [], marks = [], legend = [];
  let at = 0;
  list.forEach((it, i) => {
    const part = it.value / total, a = at + gap / 2, b = Math.max(a + 0.0015, at + part - gap / 2), color = it.color || PIE_PALETTE[i % PIE_PALETTE.length], key = esc(it.key ?? i), share = it.text ?? fmtShare(part * 100);
    const title = it.title != null ? it.title : `${it.label}: ${fmt(it.value)} (${share})`;
    segs.push(`<path d="${arc(c, r, a, b)}" stroke="${color}" stroke-width="${w}" style="--w:${w}px" data-ring="${key}" data-name="${esc(it.label)}" data-share="${share}" data-tip="${esc(title)}"${it.attrs || ''}></path>`);
    if (opts.mid && it.mark && part * TURN * r > w * 0.9) { const m = (at + part / 2) * TURN; marks.push(`<span class="ring-mark" style="left:${(50 + (100 * r * Math.sin(m)) / size).toFixed(2)}%;top:${(50 - (100 * r * Math.cos(m)) / size).toFixed(2)}%">${it.mark}</span>`); }
    legend.push(`<div class="donut-legend-item" data-ring="${key}">
      <span class="donut-legend-dot" style="background:${color}"></span>
      <span class="donut-legend-label${it.mark ? ' has-mark' : ''}">${it.mark || ''}<span class="legend-text" data-tip-ellipsis>${esc(it.label)}</span><span class="legend-leader"></span></span>
      <span class="donut-legend-num">${share}</span>
    </div>`);
    at += part;
  });
  const half = [...(opts.half > 0 && opts.half < 0.98 ? [{ part: opts.half }] : []), ...(opts.lines || [])].map((l, i) => `<path class="${l.cls ? `ring-line ${l.cls}` : 'ring-half'}" d="${arc(c, out + 4.5 + i * 6, 0.002, Math.min(0.996, l.part) - 0.002)}"${l.tip ? ` data-tip="${esc(l.tip)}"` : ''}/>`).join('');
  const mid = opts.mid ? `<div class="ring-mid" data-n="${esc(opts.mid[0])}" data-t="${esc(opts.mid[1])}"><b>${esc(opts.mid[0])}</b><span>${esc(opts.mid[1])}</span></div>` : '';
  return { svg: `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${half}${segs.join('')}</svg>${marks.join('')}${mid}`, legend: legend.join('') };
}

/**
 * Rings around one middle on one scale, from the outside in: the largest sum makes the whole turn, so what one ring lacks is
 * seen as a gap. rings: lists of { key, label, value, color, text, title }; text is what the middle says while the segment or
 * its row is under the pointer; mid = [figure, words]. The box is .donut-svg.
 */
export function renderRings(rings, { size = 200, w = 17, gap = 4, mid = null } = {}) {
  const c = size / 2, sum = (list) => list.reduce((s, it) => s + Math.max(0, it.value || 0), 0), whole = Math.max(...rings.map(sum)) || 1;
  const drawn = rings.map((list, k) => {
    const r = c - 5 - w / 2 - k * (w + gap), cut = 2 / (TURN * r), shown = list.filter(it => it.value / whole > 0.001);
    let at = 0;
    return `<circle class="ring-track" cx="${c}" cy="${c}" r="${r}" stroke-width="${w}"/>${shown.map(it => {
      const part = it.value / whole, one = shown.length === 1 && part > 0.999, a = at + (one ? 0 : cut / 2), b = Math.max(a + 0.002, at + part - (one ? 0 : cut / 2));
      at += part;
      return `<path d="${arc(c, r, a, b)}" stroke="${it.color}" stroke-width="${w}" style="--w:${w}px" data-ring="${esc(it.key)}" data-name="${esc(it.label)}" data-share="${esc(it.text)}"${it.title ? ` data-tip="${esc(it.title)}"` : ''}></path>`;
    }).join('')}`;
  }).join('');
  return `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${drawn}</svg>${mid ? `<div class="ring-mid" data-n="${esc(mid[0])}" data-t="${esc(mid[1])}"><b>${esc(mid[0])}</b><span>${esc(mid[1])}</span></div>` : ''}`;
}

/** A segment and its row light up together, and the middle of the ring says which one it is. Once on a page. */
export function linkDonuts() {
  let on = null;
  const clear = () => {
    if (!on) return;
    on.lit.forEach(x => x.classList.remove('is-on', 'is-lit')); on.ring.classList.remove('has-on');
    if (on.mid) { on.mid.classList.remove('is-one'); on.mid.firstElementChild.textContent = on.mid.dataset.n; on.mid.lastElementChild.textContent = on.mid.dataset.t; }
    on = null;
  };
  document.addEventListener('pointerover', (e) => {
    const t = e.target instanceof Element ? e.target.closest('[data-ring]') : null;
    if (t && on?.from === t && t.isConnected) return;
    clear();
    // somebody types into a row: the middle keeps the sum that changes with it
    if (document.activeElement?.matches('input') && t?.contains(document.activeElement)) return;
    const box = t?.closest('.vagg-donut, .donut-wrap, .donut-block'), ring = box?.querySelector('.donut-svg, .donut-mini');
    if (!ring) return;
    const key = t.dataset.ring, seg = [...ring.querySelectorAll('path[data-ring]')].find(x => x.dataset.ring === key), row = t.matches('path') ? [...box.querySelectorAll('[data-ring]:not(path)')].find(x => x.dataset.ring === key) : t;
    if (!seg) return;
    const mid = ring.querySelector('.ring-mid');
    seg.classList.add('is-on'); row?.classList.add('is-lit'); ring.classList.add('has-on');
    if (mid) { mid.classList.add('is-one'); mid.firstElementChild.textContent = t.dataset.share || seg.dataset.share; mid.lastElementChild.textContent = t.dataset.name || seg.dataset.name; }
    on = { from: t, ring, mid, lit: [seg, row].filter(Boolean) };
  });
  document.addEventListener('focusin', (e) => { if (e.target.matches?.('input') && e.target.closest('[data-ring]')) clear(); });
}

/** Thin bar of a list row, as long as its value next to the largest one of the list. */
export function trackHtml(value, max) {
  const w = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return `<div class="vagg-track"><div class="vagg-track-fill" style="width:${w.toFixed(1)}%"></div></div>`;
}

/**
 * Identicon for validators without an icon (F-8): a "constellation" seeded by the identity
 * pubkey, drawn inside a ring in the cluster colour so it reads as generated, not as a
 * real logo. Most points sit near the rim (80/20) so the shape fills the circle.
 */
function hash32(str) {
  let h = 2166136261;
  for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
function seededRandom(seed) {
  let x = hash32(seed) || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
const IDENTICON_PALETTE = ['#a78bfa', '#22d3ee', '#4ade80', '#fbbf24', '#f472b6', '#60a5fa', '#fb923c', '#2dd4bf'];

export function identiconSvg(seed, size = 40, extraClass = '') {
  const rnd = seededRandom(seed || 'sonda');
  const n = 5 + Math.floor(rnd() * 3);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const outer = rnd() < 0.8;
    const d = outer ? 0.62 + rnd() * 0.3 : 0.15 + rnd() * 0.3;
    pts.push([20 + Math.cos(a) * d * 17, 20 + Math.sin(a) * d * 17]);
  }
  const col = IDENTICON_PALETTE[Math.floor(rnd() * IDENTICON_PALETTE.length)];
  const path = 'M' + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L');
  const dots = pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="1.9" fill="${col}"/>`).join('');
  return `<svg class="identicon ${extraClass}" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">` +
    `<circle cx="20" cy="20" r="18.5" fill="${col}" fill-opacity=".07"/>` +
    `<circle cx="20" cy="20" r="18.5" fill="none" stroke="var(--cluster-accent)" stroke-opacity=".7" stroke-width="1.6"/>` +
    `<path d="${path}" fill="none" stroke="${col}" stroke-opacity=".75" stroke-width="1.1" stroke-linejoin="round"/>${dots}</svg>`;
}
