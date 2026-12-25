/**
 * Public endpoints of Jito, Harmonic and Solana (/endpoints): what answers now, from
 * infrastructure.json, and how it was day by day, from epochs/<cluster>/endpoints.json
 * (checks once a minute since 25 May 2026, a break is two failed checks in a row or more).
 * "Did not answer our checks" is all that is known: they come from one server in Europe.
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { flagMark, providerMark } from './places.js';
import { dayText } from './history.js';
import { spanText } from './status.js';
import { slugOf } from './validator-table.js';

/** Services in the order of the page: key, name, what it is for. */
export const SERVICES = [
  ['jito/block-engine', 'Jito block engines', 'Bundles and transactions with a tip go through them'],
  ['jito/bam', 'Jito BAM nodes', 'They build the blocks of validators that run BAM'],
  ['harmonic/auction', 'Harmonic auction', 'Block builders bid here'],
  ['harmonic/bundles', 'Harmonic bundles', 'Takes bundles of transactions'],
  ['harmonic/tpu-relayer', 'Harmonic TPU relayer', 'Takes transactions for validators and filters them'],
  ['solana/rpc-official', 'Solana public RPC', 'The free address of the Solana Foundation'],
  ['solana/entrypoint', 'Solana entrypoints', 'A node asks them for the way into the cluster when it starts'],
];
/** One of them: "Jito block engine"; bundles stay bundles. */
const NAME = new Map(SERVICES.map(([k, name]) => [k, name.replace(/(engine|node|entrypoint)s$/, '$1')])), ORDER = new Map(SERVICES.map(([k], i) => [k, i]));
const ALPENGLOW = '2026-10-21';   // BAM was switched off for the change of consensus

/** "Jito block engine" for a row of endpointRows(). */
export const endpointName = (r) => NAME.get(r.group);

const title = (label) => String(label || '').replace(/^alpenglow-/, '').split('-').map(w => w[0]?.toUpperCase() + w.slice(1)).join(' ');
const pct = (v) => (v == null ? '\u2014' : v >= 100 ? '100%' : v > 99.99 ? '99.99%' : v >= 99 ? `${v.toFixed(2)}%` : `${+v.toFixed(1)}%`);
const tone = (v) => (v == null ? '' : v >= 99.9 ? 'is-good' : v >= 99 ? 'is-some' : 'is-bad');

/** One row per endpoint: the state of now joined with its days. */
export function endpointRows(infra, history) {
  const now = new Map();
  for (const r of infra?.records || []) {
    const e = r.endpoint;
    if (!e || e.shared || !SERVICES.some(([k]) => k === `${e.provider}/${e.service}`)) continue;
    const key = `${e.provider}/${e.service}/${e.label}`, x = now.get(key) || { up: null, geo: r.geolocation || {}, nodes: 0 };
    // it answers when one of its addresses does
    if (e.reachable != null) x.up = x.up || e.reachable;
    x.nodes++;
    now.set(key, x);
  }
  const past = new Map((history?.endpoints || []).map(h => [`${h.provider}/${h.service}/${h.region}`, h]));
  return [...new Set([...now.keys(), ...past.keys()])].map(key => {
    const [provider, service, region] = key.split('/'), n = now.get(key), h = past.get(key) || null, g = n?.geo || {};
    return { key, group: `${provider}/${service}`, region, up: n ? n.up : h?.down_since ? false : null, city: g.city || (service === 'entrypoint' ? '' : title(region)), cc: g.country_code || '', host: g.provider || g.asn_name || '', past: h, nodes: n?.nodes || 1, label: service === 'entrypoint' ? title(region) : '' };
  }).filter(r => SERVICES.some(([k]) => k === r.group));
}

const lostText = (min) => (min == null ? '' : spanText(Math.max(1, min)));

/** 90 days as a strip: the good ones are one shape, the others can be asked. */
function stripHtml(h, dates, bam) {
  if (!h?.days?.length) return '<span class="ep-strip is-empty"></span>';
  let good = '';
  const rest = h.days.map((v, i) => {
    if (v === 100) { good += `M${i + 0.1} 0h.8v10h-.8z`; return ''; }
    if (v == null) return `<rect class="is-none" x="${i + 0.1}" width=".8" height="10"/>`;
    const text = `${dayText(Date.parse(`${dates[i]}T00:00:00Z`))}: no answer for ${lostText(Math.round((100 - v) * 14.4))}, ${pct(v)} of the day fine${bam && dates[i] === ALPENGLOW ? '\nBAM was off on the night of the change to Alpenglow' : ''}`;
    return `<rect class="${tone(v)}" x="${i + 0.1}" width=".8" height="10" data-tip="${esc(text)}"/>`;
  }).join('');
  return `<svg class="ep-strip" viewBox="0 0 ${h.days.length} 10" preserveAspectRatio="none" role="img" aria-label="${esc(`${pct(h.up_90d_pct)} of ${h.days.length} days`)}"><path class="is-good" d="${good}"/>${rest}</svg>`;
}

function rowHtml(r, dates, summary, cluster, byService = false) {
  const note = [r.label, r.nodes > 1 ? plural(r.nodes, 'node') : ''].filter(Boolean).join(', ');
  const h = r.past, last = h?.outages?.[h.outages.length - 1], state = r.up === false ? 'down' : r.up ? 'up' : 'unknown';
  const since = h ? `Since ${dayText(Date.parse(`${h.since}T00:00:00Z`))}: ${pct(h.up_pct)}, no answer for ${h.down_min ? lostText(h.down_min) : '0 min'} altogether` : '';
  return `<li class="ep-row is-${state}">
    <span class="ep-dot" role="img" aria-label="${state === 'up' ? 'answers now' : state === 'down' ? 'does not answer now' : 'not known'}" data-tip="${state === 'up' ? 'Answers now' : state === 'down' ? 'Does not answer our checks now' : 'Not known'}"></span>
    <span class="ep-name">${byService ? `<span>${esc(NAME.get(r.group))}${note ? `<small>${esc(note)}</small>` : ''}</span>` : `${flagMark(r.cc)}<span>${esc(r.city || r.label)}${note && r.city ? `<small>${esc(note)}</small>` : ''}</span>`}</span>
    ${r.host ? `<a class="ep-host" href="/datacenter?provider=${slugOf(r.host)}&cluster=${encodeURIComponent(cluster)}">${providerMark(r.host, summary)}<span>${esc(r.host)}</span></a>` : '<span class="ep-host"></span>'}
    ${h ? `${stripHtml(h, dates, r.group === 'jito/bam')}
    <b class="ep-pct ${tone(h.up_30d_pct)}" data-label="30 days" data-tip="${esc(`30 days: ${h.down_30d_min ? `no answer for ${lostText(h.down_30d_min)}` : 'not one break'}`)}">${pct(h.up_30d_pct)}</b>
    <b class="ep-pct ${tone(h.up_90d_pct)}" data-label="90 days" data-tip="${esc(`90 days: ${h.down_90d_min ? `no answer for ${lostText(h.down_90d_min)} in ${plural(h.outages_90d, 'break')}` : 'not one break'}\n${since}`)}">${pct(h.up_90d_pct)}</b>
    <span class="ep-last">${last ? `${dayText(last[0] * 1000)}, ${lostText(last[1])}` : '<span class="ep-never">never</span>'}</span>` : ''}
  </li>`;
}

/** A card per service with its places; or, with a city, one card with every service there. */
export function endpointCards(rows, history, summary, cluster, city = '') {
  const card = (id, name, what, list) => {
    const nodes = list.reduce((n, r) => n + r.nodes, 0);
    const judged = list.filter(r => r.up != null), up = judged.filter(r => r.up).length;
    return `<section class="story h-card ep-card" id="${id}">
      <div class="ep-head"><h2 class="story-title">${name}</h2><span class="ep-now ${up < judged.length ? 'is-bad' : ''}">${judged.length ? `${fmt(up)} of ${fmt(judged.length)} answer now` : ''}</span></div>
      <p class="ep-what">${esc(what)}${!city && nodes > list.length ? `, ${plural(nodes, 'node')} in ${plural(list.length, 'place')}` : ''}</p>
      ${history ? `<div class="ep-cols" aria-hidden="true"><span>${city ? 'Service' : 'Place'}</span><span>Host</span><span>90 days</span><span>30 d</span><span>90 d</span><span>Last break</span></div>` : ''}
      <ul class="ep-rows${history ? '' : ' is-short'}">${list.map(r => rowHtml(r, history?.dates || [], summary, cluster, !!city)).join('')}</ul>
    </section>`;
  };
  if (city) {
    const list = rows.filter(r => r.city === city).sort((a, b) => ORDER.get(a.group) - ORDER.get(b.group) || a.label.localeCompare(b.label));
    return list.length ? card('region', `<span class="ep-city">${flagMark(list[0].cc)}${esc(city)}</span>`, 'Every service with an endpoint here', list) : '';
  }
  return SERVICES.map(([key, name, what]) => {
    const list = rows.filter(r => r.group === key).sort((a, b) => a.label.localeCompare(b.label) || a.city.localeCompare(b.city));
    return list.length ? card(key.replace('/', '-'), esc(name), what, list) : '';
  }).join('');
}

/** The first sentence. */
export function endpointsLead(rows, history) {
  const judged = rows.filter(r => r.up != null), down = judged.filter(r => !r.up), name = (r) => `${NAME.get(r.group)} in ${r.city || r.label}`;
  const now = down.length ? `<b class="is-bad">${plural(down.length, 'endpoint')}</b> of ${fmt(judged.length)} ${down.length === 1 ? 'does' : 'do'} not answer now: ${down.slice(0, 3).map(r => esc(name(r))).join(', ')}${down.length > 3 ? ` and ${fmt(down.length - 3)} more` : ''}` : `All <b>${fmt(judged.length)}</b> endpoints answer now`;
  if (!history) return `${now}.`;
  const known = rows.filter(r => r.past?.up_30d_pct != null), calm = known.filter(r => !r.past.down_30d_min).length;
  return `${now}. <b>${fmt(calm)}</b> of ${fmt(known.length)} had no break in the last 30 days.`;
}
