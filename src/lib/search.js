/**
 * Search over the whole site: the magnifier in the header, the key "/" or Ctrl+K. It finds
 * validators (name, vote account, identity), providers, cities and countries, outages,
 * endpoints, networks and clients, pages, their parts and ready lists. This file is loaded
 * when the search is opened for the first time.
 *
 * Validators come from cards.json of the chosen cluster, places and providers are counted from
 * it; outages and endpoints have files of their own. What is not on the chosen cluster is
 * looked for on the others.
 */
import { fetchInfrastructure, fetchSummary, getCluster } from './data.js';
import { loadIfAny } from './load.js';
import { CLUSTERS, CLUSTER_SHORT, clusterInText } from './clusters.js';
import { cardName, readCards, solShort, townOf } from './cards.js';
import { cityParts, countryHref, countryName, flagMark, inSentence, providerMark } from './places.js';
import { logoHtml, slugOf } from './validator-table.js';
import { clientColor, CLIENT_NAMES, fmt, plural } from './formatters.js';
import { duration, eventSize, fetchOutages, share } from './outages.js';
import { dateText } from './history.js';
import { endpointName, endpointRows } from './endpoints.js';
import { followedIn } from './follow.js';
import { esc } from './ui.js';
import { suggest } from './suggest.js';
import { STOPS } from '../data/mainnet-outages.js';
import { LISTS, PAGES, TOPICS } from '../data/topics.js';
import '../styles/search.css';

// name of a group, how many rows it may have
const GROUPS = { validators: ['Validators', 5], providers: ['Providers', 4], places: ['Places', 4], pages: ['Pages and lists', 5], outages: ['Outages', 3], endpoints: ['Endpoints', 3], software: ['Software and networks', 3], others: ['On other clusters', 5] };
const ORDER = Object.keys(GROUPS);
/** Words that people use for a country besides its name and its code. */
const ALSO = { US: 'usa america', GB: 'uk britain england', NL: 'holland', CZ: 'czech republic', KR: 'korea', AE: 'uae emirates dubai', HK: 'hongkong', TR: 'turkey', VN: 'vietnam', RU: 'russia' };
const LETTERS = { ł: 'l', ø: 'o', đ: 'd', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i' };

const ICON = (path) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const ICONS = {
  overview: ICON('<rect x="3.5" y="3.5" width="7" height="9" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.6"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.6"/><rect x="3.5" y="15.5" width="7" height="5" rx="1.6"/>'),
  validators: ICON('<circle cx="5.5" cy="6" r="2"/><circle cx="5.5" cy="12" r="2"/><circle cx="5.5" cy="18" r="2"/><path d="M11 6h9.5M11 12h9.5M11 18h6"/>'),
  datacenters: ICON('<rect x="4" y="3.5" width="16" height="7" rx="1.8"/><rect x="4" y="13.5" width="16" height="7" rx="1.8"/><path d="M8 7h.01M8 17h.01M12 7h4.5M12 17h4.5"/>'),
  where: ICON('<path d="M12 21c4.5-4.6 6.8-8 6.8-11a6.8 6.8 0 0 0-13.6 0c0 3 2.3 6.4 6.8 11z"/><circle cx="12" cy="10" r="2.4"/>'),
  history: ICON('<path d="M3.5 4v16.5H20.5"/><path d="M7 15.5l4-5 3.5 3L20 7"/>'),
  endpoints: ICON('<path d="M12 13v7.5M8.5 20.5h7"/><circle cx="12" cy="10.5" r="1.8"/><path d="M8.2 14.3a5.4 5.4 0 0 1 0-7.6M15.8 6.7a5.4 5.4 0 0 1 0 7.6M5.4 17a9.2 9.2 0 0 1 0-13M18.6 4a9.2 9.2 0 0 1 0 13"/>'),
  seats: ICON('<rect x="3.5" y="4" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="4" width="4.5" height="4.5" rx="1"/><rect x="16" y="4" width="4.5" height="4.5" rx="1"/><rect x="3.5" y="10.25" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="10.25" width="4.5" height="4.5" rx="1"/><path d="M3.5 19.5h17" stroke-dasharray="2.5 2.8"/>'),
  upgrades: ICON('<path d="M12 20V8.5M7 13l5-5 5 5"/><path d="M5 4h14"/>'),
  book: ICON('<path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14C17 4.5 14 5 12 6.5zM12 6.5v14"/>'),
  part: ICON('<path d="M9.5 4L7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16"/>'),
  list: ICON('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  outage: ICON('<path d="M3 12h4l2.5-7 4.5 14 2.5-7H21"/>'),
  network: ICON('<circle cx="12" cy="5" r="2.4"/><circle cx="5" cy="19" r="2.4"/><circle cx="19" cy="19" r="2.4"/><path d="M10.9 7.1L6.2 16.8M13.1 7.1l4.7 9.7M7.4 19h9.2"/>'),
};

/** Small letters without marks: "São Paulo" is found as "sao paulo". */
export const plain = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[łøđßæœı]/g, c => LETTERS[c]);
const isLetter = (c) => /[a-z0-9]/.test(c || '');

/** How well a word stands in a text: 0 it is the text, 0.5 its first word, 1 its beginning, 1.5 another word, 2 the beginning of one, 4 the middle of a word; null when it is not there. */
export function fit(word, text) {
  if (!text) return null;
  if (text === word) return 0;
  let best = null;
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
    const whole = !isLetter(text[i + word.length]), x = !i ? (whole ? 0.5 : 1) : !isLetter(text[i - 1]) ? (whole ? 1.5 : 2) : word.length > 3 ? 4 : null;
    if (x != null && (best == null || x < best)) best = x;
  }
  return best;
}
/** One letter wrong, left out, added or two swapped, from the first letters of a word on. */
export function near(word, text) {
  if (word.length < 5) return false;
  return text.split(/[^a-z0-9]+/).some(t => {
    for (const len of [word.length - 1, word.length, word.length + 1]) {
      const a = word, b = t.slice(0, len);
      if (b.length < 4 || Math.abs(a.length - b.length) > 1) continue;
      let i = 0; while (i < a.length && a[i] === b[i]) i++;
      if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))) return true;
    }
    return false;
  });
}

const link = (path, cluster) => { const [u, hash] = path.split('#'); return `${u}${u.includes('?') ? '&' : '?'}cluster=${encodeURIComponent(cluster)}${hash ? `#${hash}` : ''}`; };
/** The large city that a suburb belongs to, where the file has it. */
const cityOf = townOf;
const ofStake = (v) => `${share(v)} of stake`;

// ---------- what can be found ----------
const parts = { cluster: null, cards: null, outages: null, endpoints: null, summary: null, others: null };
let index = null;

function validatorItem(x, cluster, group = 'validators') {
  const name = cardName(x), where = [cityOf(x), x.provider].filter(Boolean).join(', ');
  return {
    group, main: plain(x.name), more: '', keys: [x.vote, x.identity], weight: x.stake_sol || 0, id: x.vote, name, face: () => logoHtml({ vote_account: x.vote, identity_pubkey: x.identity, name: x.name, logo: x.logo_v ? `assets/validators/${x.vote}.png?v=${x.logo_v}` : null }, 28),
    note: group === 'others' ? `${CLUSTER_SHORT[cluster]}${where ? `, ${where}` : ''}` : where, figure: x.delinquent ? '<i class="is-bad">delinquent</i>' : x.stake_sol ? `${solShort(x.stake_sol)} SOL` : '', href: link(`/validator/?id=${x.vote}`, cluster),
  };
}
const topicItem = (kind) => ([name, note, href, words, icon]) => ({ group: 'pages', main: plain(name), more: plain(`${words} ${note}`), weight: kind === 'page' ? 2 : 0, id: href, name, note, href, face: () => ICONS[icon || kind], figure: '' });
/** Everything that is the same on every cluster. */
const FIXED = [...PAGES.map(topicItem('page')), ...TOPICS.map(topicItem('part')), ...LISTS.map(topicItem('list'))];

/** Validators and their share of stake by provider, city ("Tokyo, JP") or country. The summary counts suburbs with their city, as the filters do; until it has come the rows are summed up. */
function sums(what, keyOf) {
  const v = parts.summary?.metrics?.validators, n = v?.[`${what}_distribution`], out = new Map();
  if (n) for (const [k, count] of Object.entries(n)) out.set(k, { n: count, pct: v[`stake_by_${what}`]?.[k] ?? 0 });
  else for (const x of parts.cards || []) { const k = keyOf(x); if (!k) continue; const s = out.get(k) || { n: 0, pct: 0 }; s.n++; s.pct += x.stake_pct || 0; out.set(k, s); }
  return [...out].filter(([k, s]) => s.n && !/^(Unknown|Unresolved|null)\b/.test(k));
}

function build() {
  const { cluster, cards, outages, endpoints, summary } = parts, out = [], mark = (name) => providerMark(name, summary);
  // what else there is about the best place or provider of the answer
  const extra = (name, note, path, icon = 'list') => ({ name, note, figure: '', face: () => ICONS[icon], href: link(path, cluster) });
  for (const x of cards || []) out.push(validatorItem(x, cluster));
  for (const [name, s] of sums('provider', x => x.provider)) {
    out.push({ group: 'providers', main: plain(name), more: '', weight: s.pct, id: `p/${name}`, name, face: () => mark(name), note: plural(s.n, 'validator'), figure: ofStake(s.pct), href: link(`/datacenter/?provider=${slugOf(name)}`, cluster),
      extra: [extra(`Validators at ${name}`, `${fmt(s.n)} in the list, with filters`, `/validators/?provider=${encodeURIComponent(name)}`, 'validators'), ...(s.n > 2 ? [extra(`Places of ${name} compared`, 'Shared risk, time offline, outages', `/where/?q=${encodeURIComponent(name)}`, 'where')] : [])] });
  }
  for (const [key, s] of sums('city', x => cityOf(x) && `${cityOf(x)}, ${x.country_code}`)) {
    const [city, cc] = cityParts(key);
    // Singapore is a city and a country, and the filters say the same about both
    if (!/^[A-Z]{2}$/.test(cc) || plain(city) === plain(countryName(cc))) continue;
    out.push({ group: 'places', main: plain(city), more: plain(countryName(cc)), weight: s.pct, id: `c/${key}`, name: city, face: () => flagMark(cc), note: `${countryName(cc)}, ${plural(s.n, 'validator')}`, figure: ofStake(s.pct), href: link(`/validators/?city=${encodeURIComponent(city)}`, cluster),
      extra: s.n > 2 ? [extra(`Where to run a node in ${city}`, 'Its providers compared', `/where/?q=${encodeURIComponent(city)}`, 'where')] : [] });
  }
  for (const [cc, s] of sums('country', x => x.country_code)) {
    const name = countryName(cc);
    if (name === 'Unresolved') continue;
    out.push({ group: 'places', main: plain(name), codes: [cc.toLowerCase(), ...(ALSO[cc] || '').split(' ')], more: ALSO[cc] || '', weight: s.pct + 0.01, id: `l/${cc}`, name, face: () => flagMark(cc), note: `Country, ${plural(s.n, 'validator')}`, figure: ofStake(s.pct), href: countryHref(cc, cluster),
      extra: [extra(`Datacenters in ${inSentence(cc)}`, 'Providers with validators there', `/datacenters/?country=${cc}`, 'datacenters'), extra(`Where to run a node in ${inSentence(cc)}`, 'Its places compared', `/where/?q=${encodeURIComponent(name)}`, 'where')] });
  }
  for (const e of outages?.events || []) {
    const x = eventSize(e), t = e.start * 1000, names = [e.provider, ...(e.chain?.networks || []).map(n => n.provider)], cities = (e.chain?.cities || e.cities || []).map(c => c.city);
    out.push({ group: 'outages', main: plain(e.provider), more: plain(`outage down offline together ${names.join(' ')} ${cities.join(' ')} ${dateText(t)} ${new Date(t).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })}`), weight: x.stake || 0, id: `o/${e.start}/${e.provider}`, name: `${e.provider}, ${dateText(t)}`, face: () => ICONS.outage, note: `${plural(x.validators, 'validator')} offline together for ${x.least ? 'at least ' : ''}${duration(x.minutes)}`, figure: ofStake(x.stake), href: link(`/datacenter/?provider=${slugOf(e.provider)}#dc-outages`, cluster) });
  }
  for (const e of STOPS) {
    const t = Date.parse(e.from);
    out.push({ group: 'outages', main: 'mainnet stopped', more: plain(`solana outage halt stop down restart ${dateText(t)} ${new Date(t).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })} ${e.what}`), weight: 1000 + t / 1e13, id: `s/${e.from}`, name: `Mainnet stopped, ${dateText(t)}`, face: () => ICONS.outage, note: e.what, figure: duration(e.minutes), href: link('/outages/#stops', cluster) });
  }
  const group = (r) => `/endpoints/${(endpoints || []).filter(q => q.city === r.city).length > 1 ? `?region=${encodeURIComponent(r.city)}` : ''}`;
  for (const r of endpoints || []) {
    const name = `${endpointName(r)}${r.city || r.label ? `, ${r.city || r.label}` : ''}`, up = r.past?.up_90d_pct;
    out.push({ group: 'endpoints', main: plain(name), more: plain(`endpoint ${r.host} ${countryName(r.cc)} ${r.label}`), weight: up || 0, id: `e/${r.key}`, name, face: () => flagMark(r.cc) || ICONS.network, note: r.host ? `Hosted by ${r.host}` : 'Public endpoint', figure: r.up === false ? '<i class="is-bad">no answer now</i>' : up == null ? '' : `${up >= 100 ? '100' : Math.min(99.99, up).toFixed(2)}% in 90 days`, href: link(group(r), cluster) });
  }
  const names = summary?.metrics?.asn_names || {};
  for (const [asn, n] of Object.entries(summary?.metrics?.validators?.asn_distribution || {})) out.push({ group: 'software', main: asn.toLowerCase(), codes: [asn.slice(2)], more: plain(names[asn]), quiet: true, weight: n, id: `a/${asn}`, name: `${asn}${names[asn] ? `, ${names[asn]}` : ''}`, face: () => ICONS.network, note: plural(n, 'validator'), figure: ofStake(summary.metrics.validators.stake_by_asn?.[asn] ?? 0), href: link(`/validators/?asn=${asn}`, cluster) });
  for (const name of CLIENT_NAMES) out.push({ group: 'software', main: name === 'Jito' ? 'jito client' : plain(name), more: 'client software', weight: 0, id: `k/${name}`, name, face: () => `<i class="sr-dot" style="--c:${clientColor(name)}"></i>`, note: 'Validators that run this client', figure: '', href: link(`/validators/?client=${encodeURIComponent(name)}`, cluster) });
  out.push(...FIXED.map(x => ({ ...x, href: link(x.href, cluster) })));
  for (const [c, rows] of Object.entries(parts.others || {})) for (const x of rows) out.push(validatorItem(x, c, 'others'));
  index = out;
}

const KEY = /^[1-9A-HJ-NP-Za-km-z]{4,44}$/;
/** The items that have every word of the text, the best first in each group, the group with the best one on top. */
function lookUp(q) {
  const words = plain(q).split(/\s+/).filter(Boolean), whole = words.join(' '), key = KEY.test(q) ? q.toLowerCase() : null, found = [];
  const judge = (x, hit) => {
    if (x.keys && key && x.keys.some(k => k?.toLowerCase().startsWith(key))) return key.length > 7 ? 0 : 3;
    if (x.codes?.includes(whole)) return 0.4;
    if (x.quiet && words.length === 1 && !/^(as)?\d/.test(whole)) return null;    // a network by its number; its company is among the providers
    let sum = 0;
    for (const w of words) { const a = hit(w, x.main), b = hit(w, x.more); if (a == null && b == null) return null; sum += Math.min(a ?? 99, (b ?? 99) + 3); }
    return x.main === whole ? 0 : sum / words.length;
  };
  const collect = (hit) => { for (const x of index || []) { const s = judge(x, hit); if (s != null) found.push([s, x]); } };
  collect(fit);
  if (!found.length) collect((w, t) => (fit(w, t) ?? (t && near(w, t) ? 2 : null)));
  const groups = ORDER.map(g => { const list = found.filter(([, x]) => x.group === g).sort((a, b) => a[0] - b[0] || b[1].weight - a[1].weight || a[1].name.localeCompare(b[1].name)); return { g, list, best: list.length ? list[0][0] : 99 }; }).filter(x => x.list.length);
  // the place or the provider that was meant brings what else there is about it
  const lead = groups.filter(x => (x.g === 'providers' || x.g === 'places') && (x.best <= 0.5 || (x.best <= 1 && whole.length > 4))).sort((a, b) => a.best - b.best || b.list[0][1].weight - a.list[0][1].weight)[0]?.list[0][1];
  if (lead?.extra?.length) {
    let pages = groups.find(x => x.g === 'pages');
    if (!pages) groups.push(pages = { g: 'pages', list: [], best: 9 });
    pages.list.unshift(...lead.extra.map(x => [0, x]));
  }
  // those of the other clusters stand last, unless there is nothing else
  return groups.sort((a, b) => (a.g === 'others') - (b.g === 'others') || a.best - b.best || ORDER.indexOf(a.g) - ORDER.indexOf(b.g));
}

/** The name with the found words marked. */
function marked(name, q) {
  const low = plain(name), words = plain(q).split(/\s+/).filter(w => w.length > 1);
  if (low.length !== name.length || !words.length) return esc(name);
  const on = new Uint8Array(name.length);
  for (const w of words) { const at = [...Array(low.length).keys()].find(i => low.startsWith(w, i) && !isLetter(low[i - 1])) ?? low.indexOf(w); if (at >= 0) on.fill(1, at, at + w.length); }
  let out = '', open = 0;
  for (let i = 0; i < name.length; i++) { if (on[i] !== open) { out += on[i] ? '<mark>' : '</mark>'; open = on[i]; } out += esc(name[i]); }
  return open ? `${out}</mark>` : out;
}
const rowHtml = (x, q) => `<a href="${esc(x.href)}" tabindex="-1"><span class="sr-face">${x.face()}</span><span class="sr-text"><b>${marked(x.name, q)}</b><small>${esc(x.note)}</small></span>${x.figure ? `<span class="sr-figure">${x.figure}</span>` : ''}</a>`;

function rowsFor(q) {
  if (!q) {
    const mine = followedIn(parts.cluster).map(([vote]) => (index || []).find(x => x.group === 'validators' && x.id === vote)).filter(Boolean).slice(0, 4);
    return [...mine.map(x => ({ item: x.href, group: 'You follow', html: rowHtml(x, '') })), ...FIXED.slice(0, Math.min(10, PAGES.length)).map(x => ({ item: link(x.href, parts.cluster), group: 'Pages', html: rowHtml({ ...x, href: link(x.href, parts.cluster) }, '') }))];
  }
  const groups = lookUp(q), rows = [];
  for (const { g, list } of groups) {
    const [name, most] = GROUPS[g], few = groups.length > 4 ? Math.min(most, 3) : most;
    for (const [, x] of list.slice(0, few)) rows.push({ item: x.href, group: name, html: rowHtml(x, q) });
    if (g === 'validators' && list.length > few && q.length > 2) {
      // counted the way the list itself searches: in names and keys
      const t = q.toLowerCase(), n = (parts.cards || []).filter(x => [x.name, x.identity, x.vote].some(v => v?.toLowerCase().includes(t))).length, href = link(`/validators/?q=${encodeURIComponent(q)}`, parts.cluster);
      if (n > few) rows.push({ item: href, group: name, html: `<a href="${esc(href)}" tabindex="-1" class="is-more"><span class="sr-face">${ICONS.validators}</span><span class="sr-text"><b>All ${fmt(n)} in the list of validators</b></span></a>` });
    }
  }
  return rows;
}

// ---------- the dialog ----------
let box = null, ui = null, asked = 0;
const $ = (s) => box.querySelector(s);

/** Goes where a row leads: a place on this very page is only scrolled to. */
function go(href, aside) {
  if (aside) { window.open(href, '_blank', 'noopener'); return; }
  box.close();
  const a = document.createElement('a'); a.href = href; a.hidden = true;
  document.body.append(a); a.click(); a.remove();
}

function say() {
  const q = $('#sr-q').value.trim(), any = !!$('[role="option"]'), wait = asked > 0;
  $('.sr-none').hidden = any || !q;
  $('.sr-none').innerHTML = any || !q ? '' : wait ? 'Looking\u2026' : `Nothing here is called <b>${esc(q)}</b>. Try a shorter word: a validator, a provider, a city, a network number.`;
  $('.sr-status').textContent = any && q ? plural(box.querySelectorAll('[role="option"]').length, 'result') : '';
  $('.sr-clear').hidden = !q;
}
const redraw = (same = true) => { ui.draw(same); say(); };

/** A piece of the data is asked for; the list is drawn anew when it comes. */
function want(promise, take) {
  asked++;
  promise.catch(() => null).then(d => { asked--; if (d != null) { take(d); build(); } if (box.open) redraw(); });
}
function gather() {
  const cluster = getCluster();
  if (parts.cluster === cluster) return;
  Object.assign(parts, { cluster, cards: null, outages: null, endpoints: null, summary: null, others: null });
  build();
  const mine = (take) => (d) => { if (parts.cluster === cluster) take(d); };
  want(loadIfAny(`/current/${cluster}/cards.json`), mine(d => { parts.cards = readCards(d); }));
  want(fetchSummary(cluster), mine(d => { parts.summary = d; }));
  want(fetchOutages(cluster), mine(d => { parts.outages = d; }));
  want(Promise.all([fetchInfrastructure(cluster).catch(() => null), loadIfAny(`/epochs/${cluster}/endpoints.json`)]).then(([a, b]) => endpointRows(a, b)), mine(d => { parts.endpoints = d; }));
}
/** The validators of the other clusters are loaded when nothing here has the name or the key. */
function lookElsewhere(q) {
  if (parts.others || !parts.cards || q.length < 3 || lookUp(q).some(x => x.g === 'validators' && x.best < 3)) return;
  const cluster = parts.cluster;
  parts.others = {};
  for (const c of CLUSTERS) if (c !== cluster) want(loadIfAny(`/current/${c}/cards.json`), (d) => { if (parts.cluster === cluster) parts.others[c] = readCards(d); });
}

function dialog() {
  box = document.createElement('dialog');
  box.className = 'search'; box.setAttribute('aria-label', 'Search');
  box.innerHTML = `<div class="sr-top">${ICON('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>')}<input type="text" id="sr-q" inputmode="search" enterkeyhint="go" autocapitalize="off" autocorrect="off" placeholder="Validator, provider, city, outage\u2026" aria-label="Search SONDA" />
      <button type="button" class="sr-clear" aria-label="Clear" hidden>&times;</button><button type="button" class="sr-close" aria-label="Close"><span>Esc</span></button></div>
    <ul class="sr-list" id="sr-list"></ul><p class="sr-none" hidden></p>
    <div class="sr-foot"><span><kbd>\u2191</kbd><kbd>\u2193</kbd> choose <kbd>Enter</kbd> open</span><span class="sr-where"></span></div><span class="sr-only sr-status" role="status"></span>`;
  document.body.append(box);
  const input = $('#sr-q');
  ui = suggest(input, { find: rowsFor, take: go, label: 'Results', list: $('.sr-list') });
  input.addEventListener('input', () => { lookElsewhere(input.value.trim()); say(); });
  $('.sr-clear').addEventListener('click', () => { input.value = ''; redraw(false); input.focus(); });
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.sr-close')) box.close(); });
  // a link on the way out: the dialog goes away, the browser follows it; in a new tab it stays
  $('.sr-list').addEventListener('click', (e) => { if (e.target.closest('a') && !(e.ctrlKey || e.metaKey || e.shiftKey || e.button)) box.close(); });
}

export function openSearch(text = '') {
  if (!box) dialog();
  if (box.open) return;
  gather();
  const input = $('#sr-q');
  if (text) input.value = text;
  $('.sr-where').textContent = `on ${clusterInText(parts.cluster)}`;
  box.showModal();
  redraw(false);
  input.focus(); input.select();
}
