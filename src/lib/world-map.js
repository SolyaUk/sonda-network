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
const BIG = 27, SMALL = 2.6, MOVE = 420, ROOM = 4.6;   // pixels: the largest and the smallest circle, dots not closer than ROOM
const WIDE = 2000;   // km

/** Natural Earth projection, longitude and latitude in degrees to the plane of the map. */
export function project(lon, lat) {
  let l = lon - GRID.turn; l = ((((l + 180) % 360) + 360) % 360) - 180;
  const x = (l * Math.PI) / 180, y = (lat * Math.PI) / 180, y2 = y * y, y4 = y2 * y2;
  return [
    GRID.width / 2 + GRID.scale * x * (0.8707 + y2 * (-0.131979 + y4 * (-0.013791 + y4 * (0.003971 * y2 - 0.001529 * y4)))),
    GRID.top - GRID.scale * y * (1.007226 + y2 * (0.015085 + y4 * (-0.044475 + 0.028874 * y2 - 0.005916 * y4))),
  ];
}
/** Packed rows of dots as { EU: [[row, column], ...], ... } */
const unpack = (packed) => Object.fromEntries(Object.entries(packed).map(([c, text]) => [c, text.split(';').flatMap(row => {
  const [j, xs] = row.split(':');
  return xs.split(',').flatMap(run => { const [a, n = '1'] = run.split('+'), from = parseInt(a, 36); return Array.from({ length: parseInt(n, 36) }, (_, i) => [parseInt(j, 36), from + i]); });
})]));
let coarse = null, fine = null, asked = null;
/** The finer grid of a close view is a file of its own, read when it is first needed. */
const askFine = () => (asked ??= import('./world-dots-fine.js').then(m => { fine = unpack(m.DOTS); return true; }).catch(() => { asked = null; return false; }));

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
/**
 * How far from the largest city one has to go to have half of the stake: { city, km, cities }.
 * null where the stake is spread so wide that the distance says nothing about a place.
 */
export function halfAround(cities) {
  const top = cities[0];
  if (!top || cities.length < 5) return null;
  let sum = 0, n = 0;
  for (const c of cities.map(c => ({ c, d: km(top, c) })).sort((a, b) => a.d - b.d)) { sum += c.c.pct; n++; if (sum >= 50) return c.d <= WIDE ? { city: top, km: c.d, cities: n } : null; }
  return null;
}

/** The part of the plane that a view needs, with the proportions of the element. */
function boxOf(view, ratio, ring, cities) {
  if (view === 'fit' && cities?.length) {
    const pts = cities.map(c => project(c.lon, c.lat)), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const W = Math.max(172, (x1 - x0) * 1.35 + 40, ((y1 - y0) * 1.5 + 40) * ratio), H = W / ratio, [wx, wy, ww, wh] = WORLD;
    if (W > 0.8 * ww || H > 0.95 * wh) {
      // nearly the whole world: in a wide room its whole breadth, cut above and below the cities, so that no margins stay empty;
      // else, or when the cities reach too far north and south for that, the world as it is
      const tall = ww / ratio, mid = (y0 + y1) / 2;
      return tall < wh && y1 - y0 <= 0.85 * tall ? [wx, Math.min(wy + wh - tall, Math.max(wy, mid - tall / 2)), ww, tall] : boxOf('world', ratio);
    }
    return [Math.min(wx + ww - W, Math.max(wx, (x0 + x1) / 2 - W / 2)), Math.min(wy + wh - H, Math.max(wy, (y0 + y1) / 2 - H / 2)), W, H];
  }
  if (view === 'half' && ring) {
    const pts = ringAround(ring, ring.km), [x, y] = project(ring.lon, ring.lat), ys = pts.map(p => p[1]), h = 1.75 * (Math.max(...ys) - Math.min(...ys)), w = h * ratio;
    return [x - w / 2, y - h / 2, w, h];
  }
  const part = Array.isArray(view) ? view : VIEWS[view];
  if (!part) { const [x, y, w0, h0] = WORLD, h = Math.max(h0, w0 / ratio), w = h * ratio; return [x + w0 / 2 - w / 2, y + h0 / 2 - h / 2, w, h]; }
  const [w, e, s, n] = part, pts = [[w, s], [w, n], [e, s], [e, n], [(w + e) / 2, s], [(w + e) / 2, n]].map(p => project(...p));
  const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  const W = Math.max(x1 - x0, (y1 - y0) * ratio), H = W / ratio;
  return [(x0 + x1) / 2 - W / 2, (y0 + y1) / 2 - H / 2, W, H];
}

/** The circle of dist km around a place, as points of the plane. */
export function ringAround({ lat, lon }, dist) {
  const d = dist / 6371, la = lat * RAD, lo = lon * RAD;
  return Array.from({ length: 73 }, (_, i) => {
    const a = i * 5 * RAD, y = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(a));
    return project((lo + Math.atan2(Math.sin(a) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(y))) / RAD, y / RAD);
  });
}
const NEAR = 1 / 3;   // each dot of the finer grid
/** Land inside a box: { EU: [[x, y], ...] }. every: 1 takes each dot of the grid, 3 each third... */
function landIn(b, every) {
  const near = every === NEAR, s = near ? GRID.step / 3 : GRID.step, n = near ? 1 : every, mid = n >> 1, out = {};
  for (const [code, list] of Object.entries(near ? fine : (coarse ??= unpack(DOTS)))) {
    const pts = [];
    for (const [j, i] of list) {
      if (i % n !== mid || j % n !== mid) continue;
      const x = (i + 0.5) * s, y = (j + 0.5) * s;
      if (x > b[0] - 4 && x < b[0] + b[2] + 4 && y > b[1] - 4 && y < b[1] + b[3] + 4) pts.push([x, y]);
    }
    if (pts.length) out[code] = pts;
  }
  return out;
}
/** Which dots to take, so that they stay about as dense on the screen in every view. */
const everyFor = (px, room) => [NEAR, 1, 3, 6, 9].find(n => (n * GRID.step) / px >= room && (n !== NEAR || fine)) || 9;
const wantsFine = (px, room) => !fine && (NEAR * GRID.step) / px >= room;

/** Circles of the cities: { c, x, y, r }, x and y on the plane, r in pixels of the screen. */
function circlesOf(cities, k, most = null) {
  const top = most || Math.max(30, cities[0]?.pct || 0);
  return cities.map(c => { const [x, y] = project(c.lon, c.lat); return { c, x, y, r: (SMALL + (BIG - SMALL) * Math.sqrt(c.pct / top)) * k }; });
}
/** The circle around the largest city, where a view has it and is close enough for it to be seen. */
function ringIn(ring, shown, b, px) {
  if (!ring) return null;
  const [cx, cy] = project(ring.lon, ring.lat);
  if (cx < b[0] || cx > b[0] + b[2] || cy < b[1] || cy > b[1] + b[3]) return null;
  const pts = ringAround(ring, ring.km), ys = pts.map(p => p[1]), half = (Math.max(...ys) - Math.min(...ys)) / 2 / px;
  if (half < 1.7 * Math.max(...shown.map(s => s.r))) return null;
  return { pts, x: cx, y: Math.max(...ys), text: `half of all stake: ${kmText(ring.km)}` };
}
/**
 * Names of cities, the largest first: right, left, below or above the circle, only where there
 * is room. size = height of the letters in pixels, taken = boxes that are not free, bare = names
 * without shares, say = what stands after the name instead of the share.
 */
function namesIn(shown, b, px, { count, size = 11, taken = [], bare = false, say = null }) {
  const k = size / 11, busy = [...taken, ...shown.slice(0, 14).map(({ x, y, r }) => { const q = Math.min(r, 9 * k) * px; return [x - q, y - q, x + q, y + q]; })], out = [];
  for (const { c, x, y, r } of shown) {
    if (out.length >= count || (!bare && c.pct < 0.3 && out.length > 3)) break;
    if (x < b[0] || x > b[0] + b[2] || y < b[1] || y > b[1] + b[3]) continue;
    const share = say ? say(c) : bare ? '' : `${c.pct < 0.05 ? '<0.1' : c.pct.toFixed(1)}%`, w = (c.city.length * 6.3 + share.length * 6.6 + 8) * k * px, hh = 13 * k * px, g = (r + 5 * k) * px, up = (r + 11 * k) * px;
    const spot = [[x + g, y, 'start'], [x - g, y, 'end'], [x, y + up, 'middle'], [x, y - up, 'middle']].find(([tx, ty, a]) => {
      const x0 = a === 'start' ? tx : a === 'end' ? tx - w : tx - w / 2, q = [x0, ty - hh / 2, x0 + w, ty + hh / 2];
      return q[0] > b[0] + 2 * px && q[2] < b[0] + b[2] - 2 * px && q[1] > b[1] && q[3] < b[1] + b[3] && !busy.some(z => q[0] < z[2] && q[2] > z[0] && q[1] < z[3] && q[3] > z[1]) && (busy.push(q), true);
    });
    if (spot) out.push({ c, share, x: spot[0], y: spot[1], anchor: spot[2] });
  }
  return out;
}
/** The words under the circle and the box they take. */
const ringBox = (g, px, size = 11) => { const w = g.text.length * 0.6 * size * px, y = g.y + size * px; return [g.x - w / 2, y - 0.6 * size * px, g.x + w / 2, y + 0.6 * size * px]; };

/**
 * Draws the map into el and returns { update(options), go(view), destroy() }. Options:
 *   cities    from citiesOf()
 *   view      'world', a continent, 'half', the circle that holds half of the stake, 'fit', as
 *             close as its cities allow, or [west, east, south, north]
 *   hrefOf    (city) => address that a circle opens
 *   land      (code) => { tip, state } for a continent that can be clicked, null for the rest
 *   onLand    (code) => a click on that continent
 *   attrs     (city) => attributes of a circle, for a page that has its own click handler
 *   names     how many names to try to place (0 = none)
 *   say, tip  (city) => what stands after a name, and what a circle tells, where the map counts
 *             something else than validators and their stake
 *   ring      { lat, lon, km }: that circle; seen in every view that is close enough
 *   over      (size of a pixel on the plane, the box of the view) => markup drawn over the land
 *   most      the share that the largest circle stands for, where one map follows another
 *   seats     cities with the largest share they ever had: names keep their places while the figures
 *             change, and stand there from the share `least` on
 */
export function worldMap(el, options) {
  let o = { cities: [], view: 'world', names: 8, ...options }, box = null, frame = 0, size = 0, seats = null;
  el.classList.add('wm');
  el.innerHTML = '<svg class="wm-svg" role="group" preserveAspectRatio="xMidYMid meet"><g class="wm-land"></g><g class="wm-ring" aria-hidden="true"></g><g class="wm-over"></g><g class="wm-cities"></g><g class="wm-names" aria-hidden="true"></g></svg>';
  const svg = el.firstElementChild, land = svg.querySelector('.wm-land'), ring = svg.querySelector('.wm-ring'), spots = svg.querySelector('.wm-cities'), names = svg.querySelector('.wm-names'), over = svg.querySelector('.wm-over');
  const ratio = () => (el.clientWidth || 1000) / (el.clientHeight || 421);

  function drawLand(b) {
    const px = b[2] / (el.clientWidth || 1000), every = everyFor(px, ROOM), step = GRID.step * every;
    if (wantsFine(px, ROOM)) askFine().then((ok) => { if (ok && el.contains(svg) && !el.classList.contains('is-moving')) draw(); });
    land.innerHTML = Object.entries(landIn(b, every)).map(([code, pts]) => {
      const a = o.land?.(code), d = pts.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join('');
      return `<g data-land="${code}"${a ? ` class="is-live${a.state ? ` is-${a.state}` : ''}" data-tip="${esc(a.tip)}" ${a.attrs || ''}` : ''}>${a ? `<path class="wm-hit" d="${d}" stroke-width="${(step * 1.7).toFixed(1)}"/>` : ''}<path class="wm-dots" d="${d}" stroke-width="${(step / 2).toFixed(2)}"/></g>`;
    }).join('');
  }
  function drawCities(b) {
    const wide = el.clientWidth || 1000, px = b[2] / wide, part = Math.min(1, Math.max(0.5, wide / 1000)) * (b[2] < 700 ? 1.15 : 1), shown = circlesOf(o.cities, part, o.most);
    const g = ringIn(o.ring, shown, b, px), say = g && wide >= 560;
    over.innerHTML = o.over?.(px, b) || '';
    ring.innerHTML = g ? `<path d="M${g.pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L')}Z"/>` : '';
    spots.innerHTML = shown.map(({ c, x, y, r }) => {
      const tip = `${c.city}, ${countryName(c.cc)}\n${o.tip ? o.tip(c) : `${plural(c.count, 'validator')} at ${plural(c.providers, 'provider')}, ${c.pct < 0.05 ? '<0.1' : c.pct.toFixed(1)}% ${o.of || 'of stake'}`}`;
      const dot = `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(r * px).toFixed(3)}" data-tip="${esc(tip)}" ${o.attrs?.(c) || ''}/>`;
      const href = o.hrefOf?.(c);
      return href ? `<a href="${esc(href)}" aria-label="${esc(tip.replace('\n', ': '))}">${dot}</a>` : dot;
    }).join('');
    const text = (x, y, anchor, inner, cls = '') => `<text${cls} x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="${anchor}" dominant-baseline="central" font-size="${(11 * px).toFixed(3)}" stroke-width="${(3 * px).toFixed(3)}">${inner}</text>`;
    if (o.seats) seats ??= namesIn(circlesOf(o.seats, part, o.most), b, px, { count: o.names, say: () => '00.0%' });
    const now = seats && new Map(o.cities.map(c => [c.key, c])), said = seats ? seats.flatMap(n => { const c = now.get(n.c.key); return c && c.pct >= (o.least ?? 0.5) ? [{ ...n, c, share: o.say ? o.say(c) : `${c.pct.toFixed(1)}%` }] : []; }) : namesIn(shown, b, px, { count: o.names, taken: say ? [ringBox(g, px)] : [], say: o.say });
    names.innerHTML = (say ? text(g.x, g.y + 11 * px, 'middle', esc(g.text), ' class="wm-half"') : '')
      + said.map(n => text(n.x, n.y, n.anchor, `${esc(n.c.city)} <tspan>${n.share}</tspan>`)).join('');
  }
  function show(b) { box = b; svg.setAttribute('viewBox', b.map(v => v.toFixed(2)).join(' ')); }
  function draw() { seats = null; const b = boxOf(o.view, ratio(), o.ring, o.cities); el.classList.toggle('is-near', o.view !== 'world'); show(b); drawLand(b); drawCities(b); size = el.clientWidth; svg.setAttribute('aria-label', o.label || `Map of ${plural(o.cities.length, 'city', 'cities')} with validators`); }
  function go(view) {
    if (view === o.view) return;
    o.view = view;
    cancelAnimationFrame(frame);
    const from = box, to = boxOf(view, ratio(), o.ring, o.cities), t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !from || document.hidden) { draw(); return; }
    el.classList.add('is-moving');
    const step = (t) => {
      const p = Math.min(1, Math.max(0, (t - t0) / MOVE)), e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      show(from.map((v, i) => v + (to[i] - v) * e));
      if (p < 1) { frame = requestAnimationFrame(step); return; }
      el.classList.remove('is-moving'); draw();
    };
    frame = requestAnimationFrame(step);
  }
  land.addEventListener('click', (e) => { const g = e.target.closest('[data-land].is-live'); if (g) o.onLand?.(g.dataset.land, e); });
  const watch = new ResizeObserver(() => requestAnimationFrame(() => { if (el.isConnected && el.clientWidth && el.clientWidth !== size) draw(); }));
  watch.observe(el);
  draw();
  return {
    update(next) {
      const v = o.view, light = box && Object.keys(next).every(k => k === 'cities'); o = { ...o, ...next, view: v };
      if (!el.classList.contains('is-moving')) { if (light) drawCities(box); else draw(); }   // the land stays as it is while only the circles change
      if (next.view && next.view !== v) go(next.view);
    },
    go, get view() { return o.view; },
    destroy() { watch.disconnect(); cancelAnimationFrame(frame); el.innerHTML = ''; el.classList.remove('wm', 'is-moving', 'is-near'); },
  };
}
/**
 * A strip of the map as a drawing for a small card: land, circles of the cities and the ring, no
 * names and nothing to click. With a ring it stands around its city, otherwise it is the band of
 * the world where people live. pin = { lat, lon }: one place that stands out from the rest, own =
 * cities of the one that the card is about.
 */
export function mapStrip(cities, ring, { w = 280, h = 58, pin = null, own = [], second = null } = {}) {
  const px = ring ? 1.3 : WORLD[2] / w, [cx, cy] = ring ? project(ring.lon, ring.lat) : [WORLD[0] + WORLD[2] / 2, project(0, 27)[1]];
  const b = [cx - (w * px) / 2, cy - (h * px) / 2, w * px, h * px], every = everyFor(px, 2), top = Math.max(20, cities[0]?.pct || 0);
  const land = Object.values(landIn(b, every)).flat().map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join('');
  const spot = (least) => (c) => { const [x, y] = project(c.lon, c.lat); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${((least + 6.4 * Math.sqrt(c.pct / top)) * px).toFixed(2)}"/>`; };
  const spots = cities.filter(c => c.pct >= 0.05 || !ring).slice(0, 60).map(spot(1.1)).join('');
  const around = ring ? `<path class="wm-around" d="M${ringAround(ring, ring.km).map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}Z"/>` : '';
  return `<svg viewBox="${b.map(v => v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="wm-ground" d="${land}" stroke-width="${(GRID.step * every * 0.55).toFixed(2)}"/>${around}<g class="wm-spots">${spots}</g>${own.length ? `<g class="wm-own">${own.map(spot(3)).join('')}</g>` : ''}${pin && second ? secondOn(project(pin.lon, pin.lat), project(second.lon, second.lat), px) : ''}${pin ? pinOf(project(pin.lon, pin.lat), px) : ''}</svg>`;
}
/** The other server of the same validator: an empty circle and a broken line to it; two in one city are one point. */
const secondOn = (p, q, px) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < 8 * px ? '' : `<path class="wm-second-way" d="${arcOf(p, q).d}" stroke-width="${(1.4 * px).toFixed(2)}" stroke-dasharray="${(4 * px).toFixed(1)} ${(4 * px).toFixed(1)}"/><circle class="wm-second" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(4.6 * px).toFixed(2)}" stroke-width="${(1.8 * px).toFixed(2)}"/>`);
const pinOf = ([x, y], px, color = '') => `<g class="wm-pin"${color ? ` style="--c:${color}"` : ''}>${[17, 10, 4.6].map(r => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * px).toFixed(2)}"/>`).join('')}</g>`;

/**
 * The way of one validator over the map: a circle for every place, the longer it stayed the
 * larger, an arc for every move, the place of now as a pin. A drawing: the words stand next to it.
 *   places  [{ key, name, lat, lon, days, color, now }]
 *   way     keys of the places in the order of the stays
 */
export function wayMap(places, way, { w = 460, h = 260 } = {}) {
  const { b, px, ground, arcs, shown } = wayIn(places, way, w, h), f = (v) => v.toFixed(1);
  const names = namesIn(shown, b, px, { count: 9, bare: true }).map(n => `<text x="${f(n.x)}" y="${f(n.y)}" text-anchor="${n.anchor}" dominant-baseline="central" font-size="${(11 * px).toFixed(2)}" stroke-width="${(3 * px).toFixed(2)}">${esc(n.c.name)}</text>`).join('');
  const spots = [...shown].reverse().map(({ c, x, y, r }) => (c.now ? `<g data-place="${esc(c.key)}" data-tip="${esc(c.name)}">${pinOf([x, y], px, c.color)}</g>` : `<g data-place="${esc(c.key)}" data-tip="${esc(c.name)}"><circle class="wm-stay" style="--c:${c.color}" cx="${f(x)}" cy="${f(y)}" r="${(r * px).toFixed(2)}"/></g>`)).join('');
  return `<svg viewBox="${b.map(f).join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ground}<g class="wm-way" stroke-width="${(1.5 * px).toFixed(2)}">${arcs.map(x => `<path d="${x.d}"/>`).join('')}</g>${spots}<g class="wm-names">${names}</g></svg>`;
}
/** What of the map a drawing of w by h shows, the arcs between the places and their circles: r on the drawing, not on the map; least = how close it may come. */
function wayIn(places, way, w, h, least) {
  const at = new Map(places.map(p => [p.key, project(p.lon, p.lat)])), long = Math.max(...places.map(p => p.days)), seen = new Map(), arcs = [];
  for (let i = 1; i < way.length; i++) {
    const [p, q] = [way[i - 1], way[i]].map(k => at.get(k)), id = [way[i - 1], way[i]].sort().join('|'), had = seen.get(id);
    if (!p || !q || way[i - 1] === way[i]) continue;
    if (had) { if (had.to !== way[i]) had.both = true; continue; }
    const arc = { ...arcOf(p, q), p, q, to: way[i], both: false };
    seen.set(id, arc); arcs.push(arc);
  }
  const shown = [...places].sort((a, c) => (c.now ? 1 : 0) - (a.now ? 1 : 0) || c.days - a.days).map(p => ({ c: { ...p, city: p.name }, x: at.get(p.key)[0], y: at.get(p.key)[1], r: p.now ? 11 : 3 + 7 * Math.sqrt(p.days / long) }));
  return { ...near([...at.values()], w, h, least), arcs, shown };
}
/**
 * The same way on a canvas, for a picture to share: room = where it has to fit. The land runs on
 * around it and fades out towards the words on the left; an arc that was gone one way only has an
 * arrow in its middle.
 */
export async function wayPicture(p, places, way, room, { w, h }) {
  const { b, arcs, shown } = wayIn(places, way, room.w / 1.6, room.h / 1.6, places.length > 1 ? 0.4 : 0.62), px = b[2] / room.w, dots = 6.5;
  if (wantsFine(px, dots)) await askFine();
  const all = [b[0] - room.x * px, b[1] - room.y * px, w * px, h * px], { ctx } = p, X = (x) => (x - all[0]) / px, Y = (y) => (y - all[1]) / px, every = everyFor(px, dots);
  const clear = (v) => Math.max(0, Math.min(1, v));
  ctx.save(); ctx.fillStyle = p.color('text-muted');
  for (const pts of Object.values(landIn(all, every))) for (const [x, y] of pts) {
    const a = 0.4 * clear((X(x) - room.x + 130) / 150) * clear((Y(y) - room.y + 40) / 60);
    if (a < 0.02) continue;
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(X(x), Y(y), (0.25 * GRID.step * every) / px, 0, 2 * Math.PI); ctx.fill();
  }
  ctx.globalAlpha = 0.6; ctx.strokeStyle = p.color('text-secondary'); ctx.lineWidth = 2.4; ctx.lineCap = ctx.lineJoin = 'round';
  for (const { p: [ax, ay], c: [cx, cy], q: [bx, by], mid, both } of arcs) {
    ctx.beginPath(); ctx.moveTo(X(ax), Y(ay)); ctx.quadraticCurveTo(X(cx), Y(cy), X(bx), Y(by)); ctx.stroke();
    const mx = X(mid[0]), my = Y(mid[1]), dx = X(bx) - X(ax), dy = Y(by) - Y(ay), len = Math.hypot(dx, dy);
    if (both || len < 46) continue;
    ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.atan2(dy, dx)); ctx.beginPath(); ctx.moveTo(-5, -7); ctx.lineTo(4, 0); ctx.lineTo(-5, 7); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  const dot = (x, y, r, alpha) => { ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); };
  for (const { c, x, y, r } of [...shown].reverse()) {
    ctx.save(); ctx.fillStyle = ctx.strokeStyle = p.color(c.color);
    if (c.now) { dot(X(x), Y(y), 29, 0.16); dot(X(x), Y(y), 17, 0.32); dot(X(x), Y(y), 8, 1); ctx.strokeStyle = p.color('bg-primary'); ctx.lineWidth = 2.4; ctx.stroke(); } else { dot(X(x), Y(y), r * 1.5, 0.55); ctx.globalAlpha = 1; ctx.lineWidth = 1.6; ctx.stroke(); }
    ctx.restore();
  }
  const size = 19, names = namesIn(shown.map(o => ({ ...o, r: o.r * 1.6 })), b, px, { count: 9, bare: true, size });
  mapPictureNames(p, { X, Y, g: null, names: names.map(n => ({ ...n, share: '' })), size });
}
/** The part of the plane that holds these points, as close as the grid of dots allows and never wider than the world: { b, px, ground }. */
function near(points, w, h, least = 0.62) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const W = Math.min(WORLD[2] + 30, Math.max(w * least, (x1 - x0) * 1.32, (y1 - y0) * 1.5 * (w / h))), H = (W * h) / w, px = W / w, every = everyFor(px, 3.6);
  const cx = Math.min(WORLD[0] + WORLD[2] - W / 2 + 15, Math.max(WORLD[0] + W / 2 - 15, (x0 + x1) / 2)), b = [cx - W / 2, (y0 + y1) / 2 - H / 2, W, H];
  const land = Object.values(landIn(b, every)).flat().map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join('');
  return { b, px, ground: `<path class="wm-ground" d="${land}" stroke-width="${(GRID.step * every * 0.5).toFixed(2)}"/>` };
}
/** A bent line between two points: { d, mid }, always bent to the same side. */
export function arcOf(p, q) {
  const dx = q[0] - p[0], dy = q[1] - p[1], bend = 0.2 * (dx >= 0 ? 1 : -1), c = [p[0] + dx / 2 + dy * bend, p[1] + dy / 2 - dx * bend], f = (v) => v.toFixed(1);
  return { d: `M${f(p[0])} ${f(p[1])}Q${f(c[0])} ${f(c[1])} ${f(q[0])} ${f(q[1])}`, c, mid: [(p[0] + 2 * c[0] + q[0]) / 4, (p[1] + 2 * c[1] + q[1]) / 4] };
}
/**
 * Pairs of places that have lost each other: a broken line between two cities with a cross in its
 * middle, a broken ring for a pair inside one city.
 *   places  [{ key, name, lat, lon, size, now, color, tip }]   size: 0 to 1; now: the one that the map is about
 *   lines   [{ a, b, n, tip, key }]   keys of two places; n: 0 to 1, how thick
 */
export function pairMap(places, lines, { w = 460, h = 260, count = 9 } = {}) {
  const at = new Map(places.map(p => [p.key, project(p.lon, p.lat)])), { b, px, ground } = near([...at.values()], w, h), R = (p) => (p.now ? 11 : 3 + 6 * Math.sqrt(p.size ?? 0.2));
  const cross = ([x, y], k = 4.2) => { const s = k * px, f = (v) => v.toFixed(1); return `<path class="wm-cross" stroke-width="${(1.9 * px).toFixed(2)}" d="M${f(x - s)} ${f(y - s)}l${f(2 * s)} ${f(2 * s)}M${f(x + s)} ${f(y - s)}l${f(-2 * s)} ${f(2 * s)}"/>`; };
  const drawn = lines.map(l => {
    const p = at.get(l.a), q = at.get(l.b), wide = ((1.3 + 2.2 * (l.n ?? 0)) * px).toFixed(2), attr = `class="wm-lost"${l.key ? ` data-pair="${esc(l.key)}"` : ''}${l.tip ? ` data-tip="${esc(l.tip)}"` : ''}`, dash = `stroke-dasharray="${(5 * px).toFixed(2)} ${(4 * px).toFixed(2)}"`;
    if (!p || !q) return '';
    if (l.a === l.b) { const r = (places.find(x => x.key === l.a).now ? 24 : 17) * px; return `<g ${attr}><circle class="wm-touch" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(2)}" stroke-width="${(12 * px).toFixed(2)}"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(2)}" stroke-width="${wide}" ${dash}/>${cross([p[0] + r * 0.71, p[1] - r * 0.71], 3.6)}</g>`; }
    const { d, mid } = arcOf(p, q);
    return `<g ${attr}><path class="wm-touch" d="${d}" stroke-width="${(12 * px).toFixed(2)}"/><path d="${d}" stroke-width="${wide}" ${dash}/>${cross(mid)}</g>`;
  }).join('');
  const ringed = new Set(lines.filter(l => l.a === l.b).map(l => l.a)), shown = [...places].sort((p, q) => (q.now ? 1 : 0) - (p.now ? 1 : 0) || (q.size ?? 0) - (p.size ?? 0)).map(p => ({ c: { ...p, city: p.name }, x: at.get(p.key)[0], y: at.get(p.key)[1], r: ringed.has(p.key) ? (p.now ? 25 : 18) : R(p) }));
  const names = namesIn(shown, b, px, { count, bare: true }).map(n => `<text x="${n.x.toFixed(1)}" y="${n.y.toFixed(1)}" text-anchor="${n.anchor}" dominant-baseline="central" font-size="${(11 * px).toFixed(2)}" stroke-width="${(3 * px).toFixed(2)}">${esc(n.c.name)}</text>`).join('');
  const spots = [...shown].reverse().map(({ c, x, y }) => `<g data-place="${esc(c.key)}" data-tip="${esc(c.tip || c.name)}">${c.now ? pinOf([x, y], px, c.color) : `<circle class="wm-stay" style="--c:${c.color || 'var(--line-1)'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(R(c) * px).toFixed(2)}"/>`}</g>`).join('');
  return `<svg viewBox="${b.map(v => v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ground}${drawn}${spots}<g class="wm-names">${names}</g></svg>`;
}

/** Kilometres in words: to 5, never less than 10. */
export const kmText = (v) => `${fmt(v < 100 ? Math.max(10, Math.round(v / 5) * 5) : Math.round(v / 5) * 5)} km`;

/**
 * The same map on a canvas, for a picture to share: p is the painter of share.js, room the
 * place where the view has to fit; the land runs on to the edges of the picture. dots = the least
 * distance between two dots of the land, colorOf = (city) => name of a color for its circle.
 */
export async function mapPicture(p, { cities, view, ring, dots = 6.5, colorOf = null, most = null }, room, { w, h }) {
  const b = boxOf(view, room.w / room.h, ring, cities), px = b[2] / room.w;
  if (wantsFine(px, dots)) await askFine();
  const all = [b[0] - room.x * px, b[1] - room.y * px, w * px, h * px], { ctx } = p;
  const X = (x) => (x - all[0]) / px, Y = (y) => (y - all[1]) / px, every = everyFor(px, dots), size = 19;
  ctx.save(); ctx.fillStyle = p.color('text-muted'); ctx.globalAlpha = 0.38;
  for (const pts of Object.values(landIn(all, every))) for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(X(x), Y(y), (0.25 * GRID.step * every) / px, 0, 2 * Math.PI); ctx.fill(); }
  ctx.restore();
  const shown = circlesOf(cities, 1.45, most), g = ringIn(ring, shown, b, px);
  if (g) {
    ctx.save(); ctx.beginPath(); g.pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.closePath();
    ctx.globalAlpha = 0.1; ctx.fillStyle = p.color('cluster-accent'); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = p.color('cluster-accent'); ctx.lineWidth = 2.5; ctx.setLineDash([9, 7]); ctx.stroke(); ctx.restore();
  }
  for (const { c, x, y, r } of shown) {
    ctx.save(); ctx.beginPath(); ctx.arc(X(x), Y(y), r, 0, 2 * Math.PI); ctx.fillStyle = ctx.strokeStyle = p.color(colorOf?.(c) || 'cluster-accent');
    ctx.globalAlpha = 0.4; ctx.fill(); ctx.globalAlpha = 1; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore();
  }
  return { X, Y, g, names: namesIn(shown, [b[0], b[1], b[2], b[3]], px, { count: 9, size, taken: g ? [ringBox(g, px, size)] : [] }), size };
}
/** Names of the picture; drawn after everything that may lie under them. */
export function mapPictureNames(p, { X, Y, g, names, size }) {
  const { ctx } = p, put = (parts, x, y, anchor) => {
    ctx.save(); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = p.color('bg-primary'); ctx.textAlign = 'left';
    const wide = parts.map(([t, weight, face]) => { p.font(size, weight, face); return ctx.measureText(t).width; }), sum = wide.reduce((a, v) => a + v, 0);
    let at = anchor === 'start' ? x : anchor === 'end' ? x - sum : x - sum / 2;
    parts.forEach(([t, weight, face, fill], i) => { p.font(size, weight, face); ctx.strokeText(t, at, y); ctx.fillStyle = p.color(fill); ctx.fillText(t, at, y); at += wide[i]; });
    ctx.restore();
  };
  if (g) put([[g.text, 600, 'body', 'cluster-accent']], X(g.x), Y(g.y) + size, 'middle');
  for (const n of names) put([[`${n.c.city} `, 500, 'body', 'text-primary'], [n.share, 500, 'mono', 'text-secondary']], X(n.x), Y(n.y), n.anchor);
}
