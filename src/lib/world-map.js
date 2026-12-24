/**
 * World map of validators: land as dots, one circle per city, its area is the share of stake.
 * The view can move to a continent; circles and names keep their size on the screen. Used on
 * the homepage and in the Breakdown of the validators page. The map draws only what it is
 * given: cities from citiesOf(records), what a click on a circle or on land does.
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { countryName } from './places.js';
import { DOTS, GRID } from './world-dots.js';

export const CONTINENTS = { EU: 'Europe', NA: 'North America', AS: 'Asia', SA: 'South America', OC: 'Oceania', AF: 'Africa' };
// what a view shows: [west, east, south, north]
const WORLD = [52, 10, 925, 390];   // the plane without its empty edges
const VIEWS = { EU: [-11, 32, 37, 61.5], NA: [-126, -64, 17, 52], AS: [68, 146, -4, 45], SA: [-78, -36, -38, 4], OC: [108, 180, -47, 0], AF: [-22, 56, -36, 38] };
const BIG = 27, SMALL = 2.6, MOVE = 420;

/** Natural Earth projection, longitude and latitude in degrees to the plane of the map. */
export function project(lon, lat) {
  let l = lon - GRID.turn; l = ((((l + 180) % 360) + 360) % 360) - 180;
  const x = (l * Math.PI) / 180, y = (lat * Math.PI) / 180, y2 = y * y, y4 = y2 * y2;
  return [
    GRID.width / 2 + GRID.scale * x * (0.8707 + y2 * (-0.131979 + y4 * (-0.013791 + y4 * (0.003971 * y2 - 0.001529 * y4)))),
    GRID.top - GRID.scale * y * (1.007226 + y2 * (0.015085 + y4 * (-0.044475 + 0.028874 * y2 - 0.005916 * y4))),
  ];
}
let runs = null;
/** { EU: [[row, column], ...], ... } */
function dots() {
  runs ??= Object.fromEntries(Object.entries(DOTS).map(([c, text]) => [c, text.split(';').flatMap(row => {
    const [j, xs] = row.split(':');
    return xs.split(',').flatMap(run => { const [a, n = '1'] = run.split('+').map(v => v); const from = parseInt(a, 36); return Array.from({ length: parseInt(n, 36) }, (_, i) => [parseInt(j, 36), from + i]); });
  })]));
  return runs;
}

/** Cities with their validators and share of stake, the largest first. total = stake the share is of. */
export function citiesOf(records, total = records.reduce((s, r) => s + (r.activated_stake_lamports || 0), 0)) {
  const map = new Map();
  for (const r of records) {
    const g = r.geolocation;
    if (!g?.city || g.latitude == null || g.longitude == null) continue;
    const k = `${g.city}|${g.country_code}`;
    if (!map.has(k)) map.set(k, { key: k, city: g.city, cc: g.country_code, continent: g.continent_code, count: 0, stake: 0, lat: 0, lon: 0, providers: new Set() });
    const c = map.get(k);
    c.count++; c.stake += r.activated_stake_lamports || 0; c.lat += g.latitude; c.lon += g.longitude; c.providers.add(g.provider || g.asn_name);
  }
  return [...map.values()].map(c => ({ ...c, providers: c.providers.size, lat: c.lat / c.count, lon: c.lon / c.count, pct: total ? (100 * c.stake) / total : 0 })).sort((a, b) => b.pct - a.pct || b.count - a.count);
}
/** Shares of continents, the largest first: { code, name, count, pct }. */
export function continentsOf(cities) {
  const out = {};
  for (const c of cities) { const x = out[c.continent] ??= { code: c.continent, name: CONTINENTS[c.continent] || 'Unknown', count: 0, pct: 0 }; x.count += c.count; x.pct += c.pct; }
  return Object.values(out).filter(x => CONTINENTS[x.code]).sort((a, b) => b.pct - a.pct || b.count - a.count);
}
const RAD = Math.PI / 180;
const km = (a, b) => 12742 * Math.asin(Math.sqrt(Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2));
/** How far from the largest city one has to go to have half of the stake: { city, km, cities }. */
export function halfAround(cities) {
  const top = cities[0];
  if (!top || cities.length < 5) return null;
  let sum = 0, n = 0;
  for (const c of cities.map(c => ({ c, d: km(top, c) })).sort((a, b) => a.d - b.d)) { sum += c.c.pct; n++; if (sum >= 50) return { city: top, km: c.d, cities: n }; }
  return null;
}

/** The part of the plane that a view needs, with the proportions of the element. */
function boxOf(view, ratio) {
  if (!VIEWS[view]) { const [x, y, w0, h0] = WORLD, h = Math.max(h0, w0 / ratio), w = h * ratio; return [x + w0 / 2 - w / 2, y + h0 / 2 - h / 2, w, h]; }
  const [w, e, s, n] = VIEWS[view], pts = [[w, s], [w, n], [e, s], [e, n], [(w + e) / 2, s], [(w + e) / 2, n]].map(p => project(...p));
  const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  const W = Math.max(x1 - x0, (y1 - y0) * ratio), H = W / ratio;
  return [(x0 + x1) / 2 - W / 2, (y0 + y1) / 2 - H / 2, W, H];
}

/**
 * Draws the map into el and returns { update(options), go(view), destroy() }. Options:
 *   cities    from citiesOf()
 *   view      'world' or a continent
 *   hrefOf    (city) => address that a circle opens
 *   land      (code) => { tip, state } for a continent that can be clicked, null for the rest
 *   onLand    (code) => a click on that continent
 *   attrs     (city) => attributes of a circle, for a page that has its own click handler
 *   names     how many names to try to place (0 = none)
 */
export function worldMap(el, options) {
  let o = { cities: [], view: 'world', names: 8, ...options }, box = null, frame = 0, size = 0;
  el.classList.add('wm');
  el.innerHTML = '<svg class="wm-svg" role="img" preserveAspectRatio="xMidYMid meet"><g class="wm-land"></g><g class="wm-cities"></g><g class="wm-names" aria-hidden="true"></g></svg>';
  const svg = el.firstElementChild, land = svg.querySelector('.wm-land'), spots = svg.querySelector('.wm-cities'), names = svg.querySelector('.wm-names');
  const ratio = () => (el.clientWidth || 1000) / (el.clientHeight || 421);

  function drawLand(b) {
    // dots stay about as dense on the screen in every view: a far one takes each 3rd, 6th or 9th
    const s = GRID.step, cell = (s * (el.clientWidth || 1000)) / b[2], every = [1, 3, 6, 9].find(n => n * cell >= 4.6) || 9, mid = every >> 1, r = 0.25 * s * every;
    const out = [];
    for (const [code, list] of Object.entries(dots())) {
      let d = '';
      for (const [j, i] of list) {
        if (i % every !== mid || j % every !== mid) continue;
        const x = (i + 0.5) * s, y = (j + 0.5) * s;
        if (x < b[0] - 4 || x > b[0] + b[2] + 4 || y < b[1] - 4 || y > b[1] + b[3] + 4) continue;
        d += `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
      }
      if (!d) continue;
      const a = o.land?.(code);
      out.push(`<g data-land="${code}"${a ? ` class="is-live${a.state ? ` is-${a.state}` : ''}" data-tip="${esc(a.tip)}" ${a.attrs || ''}` : ''}>${a ? `<path class="wm-hit" d="${d}" stroke-width="${(s * every * 1.7).toFixed(1)}"/>` : ''}<path class="wm-dots" d="${d}" stroke-width="${(2 * r).toFixed(2)}"/></g>`);
    }
    land.innerHTML = out.join('');
  }
  function drawCities(b) {
    const px = b[2] / (el.clientWidth || 1000), k = Math.min(1, Math.max(0.5, (el.clientWidth || 1000) / 1000)) * (b[2] < 700 ? 1.15 : 1);
    const top = Math.max(30, o.cities[0]?.pct || 0), rOf = (c) => (SMALL + (BIG - SMALL) * Math.sqrt(c.pct / top)) * k;
    const shown = o.cities.map(c => { const [x, y] = project(c.lon, c.lat); return { c, x, y, r: rOf(c) }; });
    spots.innerHTML = shown.map(({ c, x, y, r }) => {
      const tip = `${c.city}, ${countryName(c.cc)}\n${plural(c.count, 'validator')} at ${plural(c.providers, 'provider')}, ${c.pct < 0.05 ? '<0.1' : c.pct.toFixed(1)}% of stake`;
      const dot = `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(r * px).toFixed(3)}" data-tip="${esc(tip)}" ${o.attrs?.(c) || ''}/>`;
      return o.hrefOf ? `<a href="${esc(o.hrefOf(c))}" aria-label="${esc(tip.replace('\n', ': '))}">${dot}</a>` : dot;
    }).join('');
    // names: the largest first, right, left, below or above the circle, only where there is room
    const boxes = shown.slice(0, 14).map(({ x, y, r }) => { const q = Math.min(r, 9) * px; return [x - q, y - q, x + q, y + q]; }), placed = [];
    let html = '', left = o.names;
    for (const { c, x, y, r } of shown) {
      if (!left || (c.pct < 0.3 && placed.length > 3)) break;
      if (x < b[0] || x > b[0] + b[2] || y < b[1] || y > b[1] + b[3]) continue;
      const share = `${c.pct < 0.05 ? '<0.1' : c.pct.toFixed(1)}%`, w = (c.city.length * 6.3 + share.length * 6.6 + 8) * px, hh = 13 * px, g = (r + 5) * px;
      const spot = [[x + g, y, 'start'], [x - g, y, 'end'], [x, y + (r + 11) * px, 'middle'], [x, y - (r + 11) * px, 'middle']].find(([tx, ty, a]) => {
        const x0 = a === 'start' ? tx : a === 'end' ? tx - w : tx - w / 2, q = [x0, ty - hh / 2, x0 + w, ty + hh / 2];
        return q[0] > b[0] + 2 * px && q[2] < b[0] + b[2] - 2 * px && q[1] > b[1] && q[3] < b[1] + b[3] && ![...boxes, ...placed].some(z => q[0] < z[2] && q[2] > z[0] && q[1] < z[3] && q[3] > z[1]) && (placed.push(q), true);
      });
      if (!spot) continue;
      left--;
      html += `<text x="${spot[0].toFixed(2)}" y="${spot[1].toFixed(2)}" text-anchor="${spot[2]}" dominant-baseline="central" font-size="${(11 * px).toFixed(3)}" stroke-width="${(3 * px).toFixed(3)}">${esc(c.city)} <tspan>${share}</tspan></text>`;
    }
    names.innerHTML = html;
  }
  function show(b) { box = b; svg.setAttribute('viewBox', b.map(v => v.toFixed(2)).join(' ')); }
  function draw() { const b = boxOf(o.view, ratio()); show(b); drawLand(b); drawCities(b); size = el.clientWidth; svg.setAttribute('aria-label', `Map of ${plural(o.cities.length, 'city', 'cities')} with validators`); }
  function go(view) {
    if (view === o.view) return;
    o.view = view;
    cancelAnimationFrame(frame);
    const from = box, to = boxOf(view, ratio()), t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !from || document.hidden) { draw(); return; }
    el.classList.add('is-moving');
    const step = (t) => {
      const p = Math.min(1, (t - t0) / MOVE), e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      show(from.map((v, i) => v + (to[i] - v) * e));
      if (p < 1) { frame = requestAnimationFrame(step); return; }
      el.classList.remove('is-moving'); draw();
    };
    frame = requestAnimationFrame(step);
  }
  land.addEventListener('click', (e) => { const g = e.target.closest('[data-land].is-live'); if (g) o.onLand?.(g.dataset.land, e); });
  const watch = new ResizeObserver(() => { if (el.clientWidth && el.clientWidth !== size) draw(); });
  watch.observe(el);
  draw();
  return {
    update(next) { const v = o.view; o = { ...o, ...next, view: v }; if (!el.classList.contains('is-moving')) draw(); if (next.view && next.view !== v) go(next.view); },
    go, get view() { return o.view; },
    destroy() { watch.disconnect(); cancelAnimationFrame(frame); el.innerHTML = ''; el.classList.remove('wm', 'is-moving'); },
  };
}
export const kmText = (v) => `${fmt(v < 100 ? Math.max(10, Math.round(v / 5) * 5) : Math.round(v / 5) * 5)} km`;
