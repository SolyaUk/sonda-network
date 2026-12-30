/**
 * What a location rests on (geolocation.basis, analyzer 3.25.0): the strongest thing that names
 * the city. ping: probes next to it get an answer too fast for any other place. The rest is for
 * nodes that ping cannot prove: neighbours in the same block of 256 addresses, which cannot be
 * split between cities; route: the last routers before it are named after the city or answer from
 * there, the very last may be a port without a city in its name; only_site: what the provider or
 * the cloud says about its own addresses; databases: nothing better is known.
 */
import { plural } from './formatters.js';
import { countryName, flagMark } from './places.js';
import { esc } from './ui.js';

const NAMES = { ping: 'By ping', neighbours: 'By their neighbours in the same block of addresses', route: 'By the routers before them', only_site: 'By the list of the provider itself', databases: 'By databases of addresses only' };
/** The proof of one node in a sentence, for those that ping does not prove; '' when the snapshot does not tell. */
export function proofText(g) {
  const near = 'The node itself does not answer ping';
  switch (g?.basis) {
    case 'neighbours': return `${near}, but ${plural(g.neighbours || 1, 'server')} in the same block of 256 addresses ${g.neighbours === 1 ? 'is' : 'are'} proven to stand here, and a block this small stands in one place.`;
    case 'route': return `Ping cannot prove this one, but the last routers on the way to it stand in this city: their names or their own ping say so${g.route?.networks > 1 ? `, and ${plural(g.route.networks, 'network')} see the same` : ''}.${g.route?.router ? ` The very last is ${esc(g.route.router)}.` : ''}`;
    case 'only_site': return g.cloud_region ? `The cloud publishes where its addresses are: ${esc(g.cloud_region)}.` : `${near}, but by its own list ${esc(g.provider || 'the provider')} has data centers in one city of this country only.`;
    case 'databases': return 'Nothing else proves it yet: the node does not answer ping.';
    default: return '';
  }
}
const SOURCES = { dbip: 'DB-IP', ipinfo: 'IPinfo', geojs: 'GeoJS', 'ip-api': 'ip-api', ipapi: 'ip-api' };
export const sourceName = (key) => SOURCES[key] || String(key || '');
const plainCity = (city) => String(city || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ ?\(.*\)/, '').replace(/ (city|am main)$/i, '').trim().toLowerCase();
/** What the other databases say when they do not agree: a place with the names of those who give it, ours first; '' when nobody says anything else. */
export function othersHtml(g) {
  const places = new Map();
  for (const [source, x] of g?.discrepancy ? Object.entries(g.discrepancy_alternatives || {}) : []) {
    if (!/^[A-Z]{2}$/.test(x?.country || '')) continue;
    const key = `${x.country}|${plainCity(x.city)}`;
    if (!places.has(key)) places.set(key, { cc: x.country, name: x.city || countryName(x.country), from: [], same: x.country === g.country_code && plainCity(x.city) === plainCity(g.city) });
    places.get(key).from.push(sourceName(source));
  }
  const list = [...places.values()].sort((a, b) => b.same - a.same);
  if (list.every(x => x.same)) return '';
  return `<p class="vp-others"><span>Other databases:</span>${list.map(x => `<span class="vp-other">${flagMark(x.cc)}${esc(x.name)}<small>${esc(x.from.join(', '))}</small></span>`).join('')}</p>`;
}
export const isProven = (g) => ['ping', 'neighbours', 'route', 'only_site'].includes(g?.basis);
/** How many nodes rest on what, for a tooltip: metrics.validators.location_check.basis. */
export function proofCounts(basis) {
  const rows = Object.entries(basis || {}).filter(([, x]) => x?.validators > 0).sort((a, b) => b[1].validators - a[1].validators);
  return { proven: rows.filter(([k]) => k !== 'databases').reduce((s, [, x]) => s + x.validators, 0), lines: rows.map(([k, x]) => `${NAMES[k] || NAMES.databases}: ${x.validators}`) };
}
