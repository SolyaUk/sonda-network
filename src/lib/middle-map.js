/**
 * Where the middle of the stake is (/decentralization): the point under which the globe would
 * balance if every staked SOL were a weight, its way since May 2024, and two circles around
 * Frankfurt that hold half of the stake, then and now. Drawn over the land of world-map.js.
 */
import { HUB, kmBetween, smoothWay } from './decentralization.js';
import { longDate } from './history.js';
import { fmt } from './formatters.js';
import { esc } from './ui.js';
import { mapPicture, project, ringAround, worldMap } from './world-map.js';

const VIEW = [-21, 24, 39.4, 67.6], PHONE = [-16.5, 21, 40, 67.5], FEW = ['Great Britain', 'Norway', 'Spain'];   // a phone has room for few names
// names of land on the map, so that one sees where the point is
const LANDS = [['Iceland', 64.9, -18.6], ['Norway', 61.3, 9.4], ['Ireland', 53.2, -8], ['Great Britain', 52.9, -1.6], ['Spain', 41.9, -4], ['Poland', 52.2, 19.4], ['Sweden', 60.4, 15.6], ['France', 44.8, 0.2]];
const f1 = (v) => v.toFixed(1), at = ([lat, lon]) => project(lon, lat);

/**
 * What to draw: way = the smoothed line, stops = moments with a name: [{ i, t, text, point, now }].
 * data: { times, centre, half_km } by epochs.
 */
export function middleOf({ times, centre, half_km }) {
  const way = smoothWay(centre), end = times.length - 1, stops = [{ i: 0 }];
  for (let y = new Date(times[0]).getUTCFullYear() + 1; y <= new Date(times[end]).getUTCFullYear(); y++) { const i = times.findIndex(t => t >= Date.UTC(y, 0, 1)); if (i > 0 && times[end] - times[i] > 45 * 86400000) stops.push({ i }); }
  stops.push({ i: end, now: true });
  const name = (t) => new Date(t).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return { way, centre, half_km, times, stops: stops.filter(s => way[s.i]).map(s => ({ ...s, t: times[s.i], point: way[s.i], text: s.now ? 'now' : name(times[s.i]) })), km: centre[0] && centre[end] ? kmBetween(centre[0], centre[end]) : null };
}
/** The way in steps, each a little brighter and wider than the one before: [{ d, k }], k from 0 to 1. */
function steps(way, X, Y, count = 60) {
  const pts = way.map(p => p && at(p)).filter(Boolean), size = Math.max(1, Math.ceil(pts.length / count)), out = [];
  for (let i = 0; i < pts.length - 1; i += size) out.push({ pts: pts.slice(i, i + size + 1).map(([x, y]) => [X(x), Y(y)]), k: i / pts.length });
  return out;
}

/** The map on the page. */
export function middleMap(el, m) {
  const narrow = () => (el.clientWidth || 900) < 620, end = m.times.length - 1;
  const over = (px, b) => {
    const same = (v) => v, ring = (km, cls) => (km ? `<path class="mm-ring ${cls}" d="M${ringAround(HUB, km).map(p => p.map(f1).join(' ')).join('L')}Z"/>` : '');
    const lands = LANDS.filter(([name]) => !narrow() || FEW.includes(name)).map(([name, lat, lon]) => { const [x, y] = at([lat, lon]); return `<text class="mm-land" x="${f1(x)}" y="${f1(y)}" text-anchor="middle" font-size="${(10.5 * px).toFixed(2)}">${name}</text>`; }).join('');
    const way = steps(m.way, same, same).map(({ pts, k }) => `<path class="mm-way" d="M${pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L')}" style="opacity:${(0.22 + 0.78 * k).toFixed(2)};stroke-width:${((1.4 + 2.4 * k) * px).toFixed(2)}"/>`).join('');
    const hub = at([HUB.lat, HUB.lon]), text = (x, y, s, cls, anchor = 'middle') => `<text class="${cls}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="${anchor}" font-size="${(12 * px).toFixed(2)}" stroke-width="${(3.4 * px).toFixed(2)}">${esc(s)}</text>`;
    const stops = m.stops.map(s => { const [x, y] = at(s.point), left = s.point[1] < -4 && x - (18 + s.text.length * 7.2) * px > b[0]; return `<g data-tip="${esc(`${longDate(s.t)}\n${Math.abs(m.centre[s.i][0]).toFixed(1)}\u00b0 N, ${Math.abs(m.centre[s.i][1]).toFixed(1)}\u00b0 ${m.centre[s.i][1] < 0 ? 'W' : 'E'}\nHalf of the stake within ${fmt(m.half_km[s.i])} km of Frankfurt`)}"><circle class="mm-stop${s.now ? ' is-now' : ''}" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${((s.now ? 7 : 4.6) * px).toFixed(2)}" stroke-width="${(2 * px).toFixed(2)}"/></g>${text(x + (left ? -1 : 1) * 11 * px, y + 4 * px, s.text, `mm-name${s.now ? ' is-now' : ''}`, left ? 'end' : 'start')}`; }).join('');
    // the words of a circle stand under its lower edge, those of the wide one inside the view
    const low = (km) => Math.max(...ringAround(HUB, km).map(p => p[1])), far = m.half_km[0], near = m.half_km[end];
    return `${lands}${Math.abs(far - near) > 50 ? ring(far, 'is-then') : ''}${ring(near, 'is-now')}${way}<circle class="mm-hub" cx="${f1(hub[0])}" cy="${f1(hub[1])}" r="${(3.6 * px).toFixed(2)}"/>${text(hub[0], hub[1] - 8 * px, 'Frankfurt', 'mm-name')}${near ? text(hub[0], low(near) + 14 * px, `half of the stake now: ${fmt(near)} km`, 'mm-name is-now') : ''}${Math.abs(far - near) > 50 && !narrow() ? text(hub[0], Math.min(low(far) - 9 * px, b[1] + b[3] - 12 * px), `half of the stake in ${m.stops[0].text}: ${fmt(far)} km`, 'mm-name is-then') : ''}${stops}`;
  };
  const map = worldMap(el, { cities: [], names: 0, view: narrow() ? PHONE : VIEW, over, label: `The middle of the stake on a map: it has moved ${m.km ? `${fmt(Math.round(m.km / 10) * 10)} km` : ''} since ${m.stops[0].text}` });
  return map;
}

/** The same on a picture to share; p is the painter of share.js. */
export async function middlePicture(p, m, room, size) {
  const { ctx } = p, map = await mapPicture(p, { cities: [], view: VIEW, ring: null, dots: 5 }, room, size), { X, Y } = map, end = m.times.length - 1;
  const ring = (km, color, dash) => { ctx.save(); ctx.beginPath(); ringAround(HUB, km).forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.closePath(); ctx.globalAlpha = 0.08; ctx.fillStyle = p.color(color); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = p.color(color); ctx.lineWidth = 2.5; ctx.setLineDash(dash); ctx.stroke(); ctx.restore(); };
  const put = (text, x, y, fill, align = 'center', px = 20) => { ctx.save(); p.font(px, 600, 'body'); ctx.textAlign = align; ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = p.color('bg-primary'); ctx.strokeText(text, x, y); ctx.fillStyle = p.color(fill); ctx.fillText(text, x, y); ctx.restore(); };
  // the title stands on the map: the land fades out under it
  const fade = ctx.createLinearGradient(0, 0, 0, 175), base = p.color('bg-primary');
  fade.addColorStop(0, base); fade.addColorStop(0.55, base); fade.addColorStop(1, 'transparent');
  ctx.save(); ctx.globalAlpha = 0.86; ctx.fillStyle = fade; ctx.fillRect(0, 0, size.w, 175); ctx.restore();
  const wide = Math.abs(m.half_km[0] - m.half_km[end]) > 50;
  if (wide) ring(m.half_km[0], 'text-muted', [6, 7]);
  ring(m.half_km[end], 'cluster-accent', [9, 7]);
  for (const { pts, k } of steps(m.way, X, Y)) { ctx.save(); ctx.globalAlpha = 0.22 + 0.78 * k; p.line(pts, 3 + 4 * k, 'line-2'); ctx.restore(); }
  const hub = at([HUB.lat, HUB.lon]).map((v, i) => (i ? Y(v) : X(v))), low = (km) => Y(Math.max(...ringAround(HUB, km).map(q => q[1])));
  ctx.save(); ctx.beginPath(); ctx.arc(hub[0], hub[1], 6, 0, 2 * Math.PI); ctx.fillStyle = p.color('text-primary'); ctx.fill(); ctx.restore();
  put('Frankfurt', hub[0], hub[1] - 14, 'text-primary');
  put(`half of the stake now: ${fmt(m.half_km[end])} km`, hub[0], low(m.half_km[end]) + 26, 'cluster-accent');
  if (wide) put(`half of the stake in ${m.stops[0].text}: ${fmt(m.half_km[0])} km`, hub[0], Math.min(low(m.half_km[0]) - 12, size.h - 18), 'text-secondary');
  for (const s of m.stops) {
    const [x, y] = at(s.point), a = X(x), b = Y(y), left = s.point[1] < -4;
    ctx.save(); ctx.beginPath(); ctx.arc(a, b, s.now ? 11 : 7.5, 0, 2 * Math.PI); ctx.fillStyle = p.color(s.now ? 'line-2' : 'bg-primary'); ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = p.color(s.now ? 'text-primary' : 'line-2'); ctx.stroke(); ctx.restore();
    put(s.text, a + (left ? -18 : 18), b + 7, 'text-primary', left ? 'right' : 'left', s.now ? 24 : 21);
  }
}
