/**
 * Validator page, card "Where it has been": the places of one validator, newest first, with a
 * strip that shows how long it stayed in each.
 *   since April 2026  moves.json, our own record of every epoch (src/lib/history.js);
 *   since May 2024    on mainnet, stays in series/<vote>.json: the addresses that the chain keeps
 *                     with the tables of networks and places of those months;
 *   before that       history/<cluster>/<identity>.json, collected once from the archives of
 *                     Jito and SFDP. They name cities differently, so there a place is a
 *                     provider in a country.
 */
import { cityAt, countryAt } from '../data/cities.js';
import { fetchValidatorHistory, providerLogoUrl } from './data.js';
import { plural } from './formatters.js';
import { esc } from './ui.js';
import { countryName, flagMark, providerMark } from './places.js';
import { dayText, fetchMoves, timesOf } from './history.js';
import { flagImage, loadImage, saidName } from './share.js';
import { CLUSTER_SHORT } from './clusters.js';
import { setTipCard } from './tooltip.js';
import { fetchSeries } from './validator-epochs.js';
import { citiesOf, wayMap, wayPicture } from './world-map.js';

const DAY = 86400000;
const SHOWN = 6;
const CHAIN_FROM = 613;   // the first epoch of the places from the chain, 9 May 2024
// First days of epochs, counted from the day given: read from block times, between them a
// straight line. Right to two days; on testnet nobody kept the blocks before epoch 310, so
// there the line goes from the genesis and is right to a few weeks ("about").
const CALENDAR = {
  'mainnet-beta': { day0: Date.UTC(2020, 9, 16), exact: 97, at: [[97, 0], [119, 40], [140, 88], [153, 126], [160, 150], [180, 206], [208, 291], [231, 354], [254, 412], [300, 544], [324, 625], [357, 722], [393, 804], [416, 864], [460, 967], [559, 1184], [595, 1259], [614, 1304], [708, 1513], [774, 1646], [958, 2009], [961, 2016]] },
  testnet: { day0: Date.UTC(2020, 1, 4), exact: 310, at: [[0, 0], [310, 801], [330, 862], [350, 923], [370, 970], [390, 1017], [410, 1065], [430, 1107], [450, 1152], [470, 1197], [490, 1242], [510, 1284], [610, 1499], [650, 1583], [670, 1630], [690, 1683], [710, 1742], [730, 1792], [750, 1842], [770, 1891], [790, 1937], [810, 1982], [830, 2026], [850, 2070], [870, 2111], [890, 2159], [910, 2198], [930, 2237], [950, 2276]] },
};

export function oldEpochTime(cluster, epoch) {
  const c = CALENDAR[cluster];
  if (!c || epoch < c.at[0][0]) return null;
  const k = c.at.findIndex(([e]) => e >= epoch), i = k < 0 ? c.at.length - 1 : Math.max(1, k), [e0, d0] = c.at[i - 1], [e1, d1] = c.at[i];
  return c.day0 + DAY * (d0 + (d1 - d0) * (epoch - e0) / (e1 - e0));
}
const isRough = (cluster, epoch) => epoch < (CALENDAR[cluster]?.exact ?? 0);

/** Name of the provider behind an ASN: the registry, then the names in the snapshot, then the archive's own. */
function providerName(asn, raw, summary) {
  const m = summary?.metrics || {};
  for (const [name, p] of Object.entries(m.providers || {})) if (p?.asns?.includes(asn)) return name;
  return m.asn_names?.[asn] || raw || asn;
}

/**
 * Runs in one place out of the archive entries. The archives alternate between two servers of
 * one validator, so the rule of moves.json is used: a stay of up to two epochs between two
 * stays in the same place is a switch to a spare server, a single epoch elsewhere is dropped.
 */
export function oldStays(entries, summary) {
  let runs = [];
  for (const x of [...(entries || [])].sort((a, b) => a.from_epoch - b.from_epoch)) {
    if (!x.country_code || !x.asn) continue;
    const provider = providerName(x.asn, x.asn_name, summary), key = `${provider}|${x.country_code}`, n = x.to_epoch - x.from_epoch + 1;
    const city = x.city && !x.city.includes('/') ? x.city : '';
    let r = runs[runs.length - 1];
    if (!r || r.key !== key) { r = { key, provider, country_code: x.country_code, from: x.from_epoch, n: 0, cities: {} }; runs.push(r); }
    r.to = x.to_epoch; r.n += n;
    if (city) r.cities[city] = (r.cities[city] || 0) + n;
    if (x.latitude != null && x.longitude != null) r.at = { lat: x.latitude, lon: x.longitude };
  }
  const join = (a, b) => { const cities = { ...a.cities }; for (const [c, k] of Object.entries(b.cities)) cities[c] = (cities[c] || 0) + k; return { ...a, to: b.to, n: a.n + b.n, cities, at: b.at || a.at }; };
  for (let again = true; again;) {
    again = false;
    for (let i = 1; i < runs.length - 1; i++) {
      const [a, b, c] = runs.slice(i - 1, i + 2);
      if (b.n <= 2 && a.key === c.key) runs.splice(i - 1, 3, join(a, c));
      else if (b.n < 2) runs.splice(i, 1);
      else continue;
      again = true; break;
    }
    for (let i = 1; i < runs.length; i++) if (runs[i].key === runs[i - 1].key) { runs.splice(i - 1, 2, join(runs[i - 1], runs[i])); again = true; break; }
  }
  return runs.map(r => ({ provider: r.provider, country_code: r.country_code, city: Object.entries(r.cities).sort((a, b) => b[1] - a[1])[0]?.[0] || '', from: r.from, to: r.to, old: true, record: 'archive', at: r.at }));
}

const monthYear = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const span = (ms) => { const d = Math.max(1, Math.round(ms / DAY)); return d < 60 ? plural(d, 'day') : d < 730 ? plural(Math.round(d / 30.4), 'month') : `${(d / 365.25).toFixed(1)} years`; };

/** All stays, oldest first: {provider, country_code, city, from, to|null, old, t0, t1}; old = before our own snapshots, record says from where. */
export async function staysOf(record, cluster, summary) {
  const [moves, archive, series] = await Promise.all([fetchMoves(cluster), fetchValidatorHistory(record.identity_pubkey, cluster).catch(() => null), cluster === 'mainnet-beta' ? fetchSeries(record.vote_account) : null]);
  const past = series?.stays || [], begins = past[0]?.[0] ?? Infinity, own = moves?.epochs?.[0];
  // the archives only tell what was before the first epoch of the chain's own record
  const out = oldStays((archive?.location_changes || []).filter(x => x.from_epoch < begins).map(x => ({ ...x, to_epoch: Math.min(x.to_epoch, begins - 1) })), summary);
  // Where two records meet, the same provider in the same country is one stay: they may name its city differently.
  const add = (stay) => {
    const prev = out[out.length - 1];
    if (prev && prev.record !== stay.record && prev.provider === stay.provider && prev.country_code === stay.country_code) out[out.length - 1] = { ...stay, from: prev.from, t0: prev.t0, rough: prev.rough, joined: true };
    else out.push(stay);
  };
  const dated = (x) => Object.assign(x, { t0: oldEpochTime(cluster, x.from), t1: oldEpochTime(cluster, x.to + 1), rough: isRough(cluster, x.from) || isRough(cluster, x.to) });
  out.forEach(dated);
  for (const [from, to, provider, country_code, city] of past) add(dated({ provider, country_code, city, from, to: to ?? (own ? own - 1 : from), old: true, record: 'chain' }));
  const times = moves ? timesOf(moves.dates) : [], at = new Map((moves?.epochs || []).map((e, i) => [e, times[i]]));
  const next = (e) => { const i = moves.epochs.findIndex(x => x > e); return i < 0 ? times[times.length - 1] : times[i]; };
  for (const [from, to, k] of moves?.stays?.[record.vote_account] || []) add({ ...moves.places[k], from, to, old: false, record: 'own', t0: at.get(from), t1: to == null ? Date.now() : next(to) });
  // Where it is now is best known from the snapshot. A city proven by ping today reaches the
  // records of epochs only with the next one; a new place is a stay there after two epochs.
  const now = out[out.length - 1], g = record.geolocation;
  if (now && now.to == null && times.length && g?.city && g.country_code && g.provider) {
    const same = g.country_code === now.country_code && g.provider === now.provider;
    if (same && (g.city === now.city || g.primary_source === 'ping')) now.city = g.city;
    else {
      const t = times[times.length - 1], epoch = moves.epochs[moves.epochs.length - 1];
      if (now.t0 == null || now.t0 < t) Object.assign(now, { to: epoch, t1: t }); else out.pop();
      out.push({ provider: g.provider, country_code: g.country_code, city: g.city, from: epoch, to: null, old: false, fresh: true, t0: t, t1: Date.now() });
    }
  }
  return out;
}

// ---------- where the places are on the map ----------
/** The coordinates of the snapshot, or null. */
export function coordsOf(r) {
  const g = r?.geolocation;
  return g?.latitude != null && g.longitude != null ? { lat: g.latitude, lon: g.longitude } : null;
}
/**
 * The stays as places of the map: [places, way]. Coordinates come from the validators that are in the
 * city today; where nobody is, from the file of moves, the archive or our table of cities (cities.js),
 * and for a stay without a city from the largest one of its country. A stay that is left out would make
 * the line pass by a place where the validator has been.
 */
export function placesOnMap(stays, record, records, color) {
  const cities = citiesOf(records), known = new Map(cities.map(c => [`${c.city}|${c.cc}`, c])), country = new Map();
  for (const c of cities) if (!country.has(c.cc)) country.set(c.cc, c);
  const places = new Map(), way = [];
  for (const s of stays) {
    const now = s.to == null, at = (now && s === stays[stays.length - 1] && coordsOf(record)) || known.get(`${s.city}|${s.country_code}`) || (s.lat != null && s.lon != null ? { lat: s.lat, lon: s.lon } : s.at) || cityAt(s.city, s.country_code) || country.get(s.country_code) || countryAt(s.country_code);
    if (!at) continue;
    // two providers in one city are one circle, although two sources put the city a few kilometres apart
    const near = [...places.values()].find(p => p.country === s.country_code && (p.name === (s.city || countryName(s.country_code)) || (Math.abs(p.lat - at.lat) < 0.1 && Math.abs(p.lon - at.lon) < 0.1)));
    const key = near?.key || `${at.lat.toFixed(1)}|${at.lon.toFixed(1)}`, days = Math.max(1, s.t0 != null && s.t1 != null ? (s.t1 - s.t0) / DAY : (s.to ?? s.from) - s.from + 1);
    const p = places.get(key) || { key, name: s.city || countryName(s.country_code), country: s.country_code, lat: at.lat, lon: at.lon, days: 0, stays: [] };
    p.days += days; p.now = now; p.color = color(s); p.stays.push(stays.indexOf(s)); places.set(key, p);
    way.push(key);
  }
  return { places: [...places.values()], way };
}
/** The map of a validator without a history: one pin. */
export function placeMapHtml(record, records) {
  const at = coordsOf(record), g = record.geolocation || {};
  if (!at || record.role !== 'validator') return '';
  return `<div class="vh-body is-single"><div class="vh-map">${wayMap([{ key: 'now', name: g.city || countryName(g.country_code), ...at, days: 1, now: true, color: 'var(--line-1)' }], ['now'], { w: 1080, h: 230 })}</div></div>`;
}

function stripHtml(stays, color) {
  const first = stays.find(s => s.t0 != null)?.t0, last = stays[stays.length - 1].t1;
  if (first == null || last == null || last - first < 30 * DAY) return '';
  const pos = (t) => (100 * (t - first)) / (last - first);
  const years = [];
  for (let y = new Date(first).getUTCFullYear() + 1; Date.UTC(y, 0, 1) < last; y++) years.push(`<span style="left:min(${pos(Date.UTC(y, 0, 1)).toFixed(2)}%, 100% - 1.2em)">${y}</span>`);   // a year that has just begun stays inside
  return `<div class="vh-strip">${stays.map((s, i) => (s.t0 == null ? '' : `<i data-i="${i}" style="left:${pos(s.t0).toFixed(2)}%;width:${Math.max(0.35, pos(s.t1) - pos(s.t0)).toFixed(2)}%;--c:${color(s)}" data-tip="${esc(`${placeText(s)}\n${whenText(s)}`)}"></i>`)).join('')}</div><div class="vh-years">${years.join('')}</div>`;
}
/** Where the stays before our own snapshots are known from. */
function sourceText(stays) {
  const archive = stays.some(s => s.record === 'archive' || (s.joined && s.from < CHAIN_FROM)), chain = stays.some(s => s.record === 'chain' || (s.joined && s.from >= CHAIN_FROM));
  const old = 'from the archives of Jito and SFDP, by provider and country';
  return chain ? ` Before April 2026 from the addresses that the chain keeps${archive ? `, before May 2024 ${old}` : ''}.` : archive ? ` Until April 2026 ${old}.` : '';
}
const placeText = (s) => `${s.provider}, ${s.city ? `${s.city}, ` : ''}${countryName(s.country_code)}`;
function whenText(s) {
  if (s.fresh) return 'now';
  if (s.t0 == null) return s.to == null ? `since epoch ${s.from}` : s.from === s.to ? `epoch ${s.from}` : `epochs ${s.from} to ${s.to}`;
  const day = (t, old) => (old ? monthYear(t) : dayText(t));
  const a = day(s.t0, s.old || s.joined), b = s.to == null ? 'now' : day(s.t1, s.old), year = / \d{4}$/.exec(b)?.[0];
  // a year of both is told once: "25 May to 28 Sep 2026"
  return `${s.rough ? 'about ' : ''}${a === b ? a : `${year && a.endsWith(year) ? a.slice(0, -5) : a} to ${b}`}`;
}

/** Fills the card; false when there is nothing to show. */
export async function renderValidatorHistory(el, record, cluster, summary, records = []) {
  const stays = await staysOf(record, cluster, summary);
  // a cluster that has just begun has one place and nothing to tell
  if (!stays.length || (stays.length === 1 && Date.now() - (stays[0].t0 ?? 0) < 5 * DAY)) return false;
  // a colour per country, the longest first; more than eight countries share the grey
  const time = {};
  for (const s of stays) time[s.country_code] = (time[s.country_code] || 0) + (s.t1 && s.t0 ? s.t1 - s.t0 : (s.to || s.from) - s.from + 1);
  const order = Object.keys(time).sort((a, b) => time[b] - time[a]);
  const color = (s) => { const i = order.indexOf(s.country_code); return i < 8 ? `var(--line-${i + 1})` : 'var(--text-muted)'; };
  const long = (s) => (s.fresh ? 'new here' : s.t0 != null ? span(s.t1 - s.t0) : plural((s.to ?? Math.max(s.from, summary?.epoch ?? 0)) - s.from + 1, 'epoch'));
  const row = (s) => `<div class="vh-row${s.to == null ? ' is-now' : ''}" data-i="${stays.indexOf(s)}"><i style="--c:${color(s)}"></i>
      <span class="vh-place">${flagMark(s.country_code)}<span>${esc(s.city || countryName(s.country_code))}</span></span>
      <span class="vh-prov">${providerMark(s.provider, summary)}<span>${esc(s.provider)}</span></span>
      <span class="vh-when" data-tip="${esc(s.to == null ? `Since epoch ${s.from}` : `Epochs ${s.from} to ${s.to}`)}">${whenText(s)}</span>
      <span class="vh-long"${s.fresh ? ' data-tip="It has just been seen here. This counts as a move after two epochs in the new place."' : ''}>${long(s)}</span></div>`;
  // a piece of the strip says what its row says, and lights the row up while it is pointed at
  const card = (s) => `<span class="tc has-colour" style="--c:${color(s)}">
      <span class="tc-line">${flagMark(s.country_code)}<span>${esc(s.city || countryName(s.country_code))}</span>${s.city && s.city !== countryName(s.country_code) ? `<small>${esc(countryName(s.country_code))}</small>` : ''}</span>
      <span class="tc-line">${providerMark(s.provider, summary)}<span>${esc(s.provider)}</span></span>
      <span class="tc-foot">${whenText(s)}, <b>${long(s)}</b></span></span>`;
  const rows = [...stays].reverse();
  const countries = new Set(stays.map(s => s.country_code)).size;
  const { places, way } = placesOnMap(stays, record, records, color);
  // the map is as high as the rows beside it, and up to three rows have the note under them
  const few = stays.length <= 3, tall = Math.min(stays.length, SHOWN) * 36 + (few ? 60 : 0) + (stays.length > SHOWN ? 34 : 0);
  const map = places.length ? wayMap(places, way, { h: Math.min(260, Math.max(128, Math.round(tall / 0.94))) }) : '';
  const note = `<p class="h-note">${stays.length === 1 ? 'It has not moved in the time we know.' : `${plural(stays.length, 'stay')} in ${plural(countries, 'country', 'countries')}.`}${sourceText(stays)} Short switches to a spare server are left out.</p>`;
  // the strip, the rows and the map show the same stays: pointing at one lights up the others
  const light = (i, on) => {
    el.querySelector(`.vh-row[data-i="${i}"]`)?.classList.toggle('is-lit', on);
    el.querySelector(`.vh-strip i[data-i="${i}"]`)?.classList.toggle('is-lit', on);
    const at = places.find(p => p.stays.includes(Number(i)));
    if (at) el.querySelector(`.vh-map [data-place="${CSS.escape(at.key)}"]`)?.classList.toggle('is-lit', on);
  };
  const draw = (all) => {
    el.innerHTML = `${stripHtml(stays, color)}<div class="vh-body"><div class="vh-list"><div class="vh-rows">${(all ? rows : rows.slice(0, SHOWN)).map(row).join('')}</div>${rows.length > SHOWN ? `<button type="button" class="h-more">${all ? 'Show the latest' : `Show all ${rows.length}`}</button>` : ''}${few ? note : ''}</div>${map ? `<div class="vh-map">${map}</div>` : ''}</div>${few ? '' : note}`;
    el.querySelector('.h-more')?.addEventListener('click', () => draw(!all));
    el.querySelectorAll('.vh-strip i, .vh-row').forEach(piece => {
      const i = piece.dataset.i;
      if (piece.matches('i')) setTipCard(piece, () => card(stays[i]));
      for (const [type, on] of [['mouseenter', true], ['mouseleave', false]]) piece.addEventListener(type, () => light(i, on));
    });
    el.querySelectorAll('.vh-map [data-place]').forEach(spot => {
      const at = places.find(p => p.key === spot.dataset.place), last = stays[at.stays[at.stays.length - 1]];
      setTipCard(spot, () => (at.stays.length === 1 ? card(last) : `<span class="tc has-colour" style="--c:${at.color}"><span class="tc-line">${flagMark(last.country_code)}<span>${esc(at.name)}</span></span><span class="tc-foot">${plural(at.stays.length, 'stay')}, <b>${span(at.days * DAY)}</b> in all</span></span>`));
      for (const [type, on] of [['mouseenter', true], ['mouseleave', false]]) spot.addEventListener(type, () => at.stays.forEach(i => light(i, on)));
    });
  };
  draw(false);
  el.shared = { rows, color, long: (s) => (s.fresh || s.t0 != null ? long(s) : ''), countries, summary, strip: stays, cluster, places, way };
  return true;
}

/** The same as a picture for openShare(): the strip with its years, the latest stays and, next to them, its way over the map. */
export function historyPicture(el, record) {
  const { rows, color, long, countries, summary, strip, cluster, places, way } = el.shared, shown = rows.slice(0, SHOWN), now = rows[0], name = saidName(record);
  const oldest = strip.find(s => s.t0 != null), first = oldest?.t0, last = strip[strip.length - 1].t1, since = !first ? '' : oldest.rough ? String(new Date(first).getUTCFullYear()) : monthYear(first);
  const where = cluster === 'mainnet-beta' ? '' : ` on ${CLUSTER_SHORT[cluster] || cluster}`;
  const place = now.city || countryName(now.country_code), all = `${plural(rows.length, 'stay')} in ${plural(countries, 'country', 'countries')}`;
  return {
    record, subtitle: `Where it has been${where}${since ? ` since ${since}` : ''}`,
    footer: rows.length > SHOWN ? `${all}, here are the latest ${SHOWN}` : rows.length > 1 ? all : '',
    text: rows.length > 1 ? `${name}${where}${since ? ` since ${new Date(first).getUTCFullYear()}` : ''}: ${all}${now.to == null ? `, now in ${place}` : ''}` : `${name} runs in ${place}${where}${since ? ` since ${since}` : ''}`,
    async draw(p, { w, h, pad }) {
      const inner = w - 2 * pad;
      let y = 176;
      if (first != null && last - first >= 30 * DAY) {
        const x = (t) => pad + (inner * (t - first)) / (last - first);
        p.ctx.save(); p.ctx.beginPath(); p.ctx.roundRect(pad, y, inner, 30, 8); p.ctx.clip();
        p.box(pad, y, inner, 30, 0, 'bg-card-hover');
        for (const s of strip) if (s.t0 != null) p.box(x(s.t0), y, Math.max(3, x(s.t1) - x(s.t0) - 2.5), 30, 0, color(s));
        p.ctx.restore();
        const small = { size: 17, face: 'mono', fill: 'text-muted' };
        let years = 0;
        for (let k = new Date(first).getUTCFullYear() + 1; Date.UTC(k, 0, 1) < last; k++) { const at = x(Date.UTC(k, 0, 1)); if (at > pad + 24 && at < w - pad - 24) { p.text(k, at, y + 56, { ...small, align: 'center' }); years++; } }
        if (!years) { p.text(monthYear(first), pad, y + 56, small); p.text('now', w - pad, y + 56, { ...small, align: 'right' }); }
        y += 78;
      }
      const images = await Promise.all(shown.map(s => Promise.all([flagImage(s.country_code), loadImage(providerLogoUrl(summary, s.provider, ''))])));
      const room = h - 70 - y, map = places.length > 0, right = map ? pad + 545 : w - pad, step = Math.min(map ? 76 : 88, room / shown.length);
      if (map) await wayPicture(p, places, way, { x: right + 48, y: y + 4, w: w - pad - right - 48, h: room - 8 }, { w, h });
      y += Math.max(0, room - step * shown.length) * (map ? 0.42 : 0.3);
      shown.forEach((s, i) => {
        const mid = y + step * (i + 0.5), base = mid + 8, [flag, logo] = images[i], town = s.city || countryName(s.country_code), when = whenText(s), now_ = s.to == null ? 'text-primary' : 'text-secondary';
        if (i) p.line([[pad, mid - step / 2], [right, mid - step / 2]], 1, 'border');
        p.box(pad, mid - 8, 16, 16, 5, color(s));
        p.round(flag, pad + 34, mid - 17, 34, s.country_code[0]);
        if (map) {
          // next to the map a stay takes two lines: the place and when, the host and how long
          p.font(17, 400, 'mono'); const wide = p.ctx.measureText(when).width;
          p.text(town, pad + 84, mid - 3, { size: 24, weight: 500, max: right - pad - 84 - wide - 18 });
          p.round(logo, pad + 84, mid + 6, 20, s.provider[0]);
          p.text(s.provider, pad + 112, mid + 22, { size: 18, fill: 'text-secondary', max: 270 });
          p.text(when, right, mid - 4, { size: 17, face: 'mono', fill: now_, align: 'right' });
          p.text(long(s), right, mid + 21, { size: 16, face: 'mono', fill: 'text-muted', align: 'right', max: 140 });
          return;
        }
        p.text(town, pad + 80, base, { size: 25, weight: 500, max: 300 });
        p.round(logo, pad + 400, mid - 16, 32, s.provider[0]);
        p.text(s.provider, pad + 446, base, { size: 23, fill: 'text-secondary', max: 268 });
        p.text(when, w - pad - 150, base, { size: 18, face: 'mono', fill: now_, align: 'right', max: 280 });
        p.text(long(s), w - pad, base, { size: 18, face: 'mono', fill: 'text-muted', align: 'right', max: 140 });
      });
    },
  };
}
