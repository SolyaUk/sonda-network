/**
 * What hosting providers say on their status pages. notices.json (contract R15.49) has it for
 * five of them, read once an hour; while that file is not there, the one note that matters to a
 * newcomer stands here by hand and goes away by itself.
 */
import { linksOf } from './calendar.js';
import { countryName } from './countries.js';
import { plural } from './formatters.js';
import { longDate, nearDay } from './history.js';
import { loadIfAny } from './load.js';
import { esc, safeUrl } from './ui.js';

const BY_HAND = [{ provider: 'Latitude.sh', state: 'now', from: '2026-12-07T15:16:00+00:00', note: 'Servers that run already go on running. New servers cannot be ordered automatically.', url: 'https://status.latitude.sh/incidents/a723910e3e094c11b727e16b53f2265f' }], UNTIL = Date.UTC(2027, 0, 10);
/** The list from the file, or the note by hand while there is no file. */
export const noticesOf = (d, now = Date.now()) => d?.notices || (now < UNTIL ? BY_HAND : []);
let asked = null;
export const fetchNotices = () => (asked ??= loadIfAny('/notices.json').then(d => noticesOf(d)));

/** The note about a provider that holds now: { short, text, since, url }; null when there is none. */
export function noteOf(notices, provider) {
  const n = (notices || []).find(x => x.provider === provider && x.state === 'now' && x.note), at = Date.parse(n?.from);
  return n ? { short: /new servers cannot be ordered/i.test(n.note) ? 'Ordering limited now' : 'Notice', text: n.note, since: Number.isFinite(at) ? longDate(at) : null, url: safeUrl(n.url), provider: n.by || provider } : null;
}
const said = (n) => (n.since ? `Since ${n.since}, by the ` : 'By the ');
/** The same next to the name of the provider, a link to its status page. */
export const noteTag = (n) => (n ? `<${n.url ? `a href="${esc(n.url)}" target="_blank" rel="noopener"` : 'span tabindex="0"'} class="note-tag" data-tip="${esc(`${n.text}\n${said(n)}status page of ${n.provider}`)}">${esc(n.short)}</${n.url ? 'a' : 'span'}>` : '');
export const noteLine = (n) => (n ? `<p>${esc(n.text)} ${esc(said(n))}${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">status page of ${esc(n.provider)}</a>` : `status page of ${esc(n.provider)}`}.</p>` : '');

const hm = (t) => new Date(t).toISOString().slice(11, 16), slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/** "30 Dec, 02:00 to 04:00 UTC", "5 Jan, 21:30 to 6 Jan, 05:30 UTC", "since 25 Dec, 22:10 UTC" */
export function hoursOf(n, now = Date.now()) {
  const a = Date.parse(n.from), b = n.to ? Date.parse(n.to) : null, d = (t) => nearDay(t, now);
  return b == null ? `${n.state === 'now' ? 'since ' : ''}${d(a)}, ${hm(a)} UTC` : `${d(a)}, ${hm(a)} to ${d(a) === d(b) ? '' : `${d(b)}, `}${hm(b)} UTC`;
}
/** When something that goes on now ends, or at which hour it began while nobody knows. */
export const untilText = (n, now = Date.now()) => (n.to ? `until ${nearDay(Date.parse(n.to), now)}, ${hm(Date.parse(n.to))} UTC` : `from ${hm(Date.parse(n.from))} UTC`);
/** A title without what the row says already: codes of sites in brackets at its beginning, "maintenance notification" at its end. */
export function plainTitle(title) {
  const t = String(title ?? '').trim(), s = t.replace(/^(?:\[[^\]]*\]\s*)+-?\s*/, '').replace(/\s+(?:maintenance|incident) notification$/i, '').trim();
  return s.length > 2 ? s : t;
}
/** The same inside a line for the operator: "... has announced work in Frankfurt am Main for 12 January, 09:00 to 17:00 UTC: <title>. Its other server stands there" */
export const plainWork = (text) => String(text).replace(/( UTC: )(.*?)(\. (?:Its other server stands|Both of its servers stand) there)?$/, (_, at, title, where = '') => `${at}${plainTitle(title)}${where}`);
/** What one provider has announced and what is not over yet, the nearest first: { sites, parts }, whole sites apart from single racks and lines. */
export function announcedBy(notices, provider, now = Date.now()) {
  const own = (notices || []).filter(n => n.provider === provider && n.state !== 'over' && !n.note && n.title && Number.isFinite(Date.parse(n.from)) && !(n.to && Date.parse(n.to) < now)).sort((a, b) => Date.parse(a.from) - Date.parse(b.from));
  return { sites: own.filter(n => n.part === 'site'), parts: own.filter(n => n.part !== 'site') };
}
/** Work on a whole site that a host has announced for the city of a server, the nearest first; place: { provider, city }. The same rule as in the lines for the operator. */
export const worksAt = (notices, place, now = Date.now()) => (place?.provider && place.city ? announcedBy(notices, place.provider, now).sites.filter(n => n.kind === 'maintenance' && (n.cities || []).some(c => c.city === place.city)) : []);
const daysTo = (n, now) => Math.round((Date.parse(n.from.slice(0, 10)) - Date.parse(new Date(now).toISOString().slice(0, 10))) / 86400000);
/** "now", "today", "in 4 days" */
export const soonText = (n, now = Date.now()) => { if (n.state === 'now' || Date.parse(n.from) <= now) return 'now'; const d = daysTo(n, now); return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`; };
/** Whose words they are when the servers of a host stand in the network of another one that announces the work: "Announced by Vultr". */
export const byText = (n) => (n.by ? `Announced by ${n.by}` : '');
/** The nearest work next to the name of a server: "work in 14 days", with what and when under the pointer. */
export function workTag(works, now = Date.now()) {
  const n = works[0], when = n && soonText(n, now);
  return n ? `<a class="note-tag" href="/maintenance/" data-tip="${esc(`${plainTitle(n.title)}\n${hoursOf(n, now)}${works.length > 1 ? `\nand ${plural(works.length - 1, 'more notice', 'more notices')}` : ''}`)}">work ${when}</a>` : '';
}
/** The same as rows of a card; empty when nothing is announced. who(n): { count, html } of the validators that stand there, for a page that has them. */
export function announcedHtml(notices, provider, cluster, now = Date.now(), who = () => null) {
  const { sites, parts } = announcedBy(notices, provider, now), all = [...sites, ...parts];
  if (!all.length) return '';
  const row = (n) => { const them = who(n), here = them?.count || Number(n.validators?.[cluster]) || 0, when = soonText(n, now), url = safeUrl(n.url); return `<li class="an-row${n.kind === 'incident' ? ' is-incident' : ''}"><span class="an-when${when === 'now' ? ' is-now' : ''}">${when}</span><span class="an-what">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(plainTitle(n.title))}</a>` : esc(plainTitle(n.title))}<small>${esc([hoursOf(n, now), (n.cities || []).map(c => (c.city === countryName(c.country_code) ? c.city : `${c.city}, ${countryName(c.country_code)}`)).join('; '), byText(n)].filter(Boolean).join('; '))}</small></span><span class="an-many">${them?.html || ''}${here ? `<b>${here}</b> ${here === 1 ? 'validator stands' : 'validators stand'} there` : ''}</span></li>`; };
  const take = linksOf(`calendar/providers/${slug(provider)}.ics`), ahead = all.some(n => n.kind === 'maintenance' && n.state === 'ahead');
  return `${sites.length ? `<ul class="an-rows">${sites.map(row).join('')}</ul>` : ''}${parts.length ? `<details class="an-more"${sites.length || parts.length > 3 ? '' : ' open'}><summary>${plural(parts.length, 'notice')} about single racks and lines</summary><ul class="an-rows">${parts.map(row).join('')}</ul></details>` : ''}
    <p class="gp-hint">${ahead ? `Work ahead as a calendar: <a href="${take.google}" target="_blank" rel="noopener">Google</a>, <a href="${take.apps}">Apple and Outlook</a>. ` : ''}${all.some(n => n.by) ? `These are the words of ${esc(all.find(n => n.by).by)}, in whose network the servers stand, read from its status page once an hour.` : 'These are the words of the provider, read from its status page once an hour.'} <a href="/maintenance/">Work announced by all hosts</a></p>`;
}
