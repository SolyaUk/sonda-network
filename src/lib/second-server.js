/**
 * The second server of a validator: `second_server` of its record (analyzer 3.38.0, contract R17.27-R17.29).
 *   { kind: spare | by_turns | maybe, times, last, main, second: { provider, country_code, city, basis }, apart, runs_on, since, waits }
 * Where none was seen, or it may have been given up (maybe), nothing is said: not seen is not the same as not there.
 */
import { plural } from './formatters.js';
import { icon } from './icons.js';
import { flagMark, providerMark } from './places.js';
import { copyButtonHtml, esc } from './ui.js';

const day = (t, now = Date.now()) => new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(new Date(t * 1000).getUTCFullYear() === new Date(now).getUTCFullYear() ? {} : { year: 'numeric' }), timeZone: 'UTC' }), clock = (t) => new Date(t * 1000).toISOString().slice(11, 16);
const whose = (p) => p.provider || 'a host that is not known', at = (p) => `${whose(p)}${p.city ? ` in ${p.city}` : ''}`;
/** What the two have in common, and what that means on a bad day. */
const APART = {
  same_place: () => 'Both stand in one data centre: when that goes dark, both do.',
  same_provider: (x) => `Both belong to ${whose(x.main)}, so a failure of that host can take both.`,
  same_city: (x) => `Both stand in ${x.main.city}, at two hosts.`,
  same_country: () => 'They stand at two hosts in one country.',
  elsewhere: () => 'The two share neither the host nor the country.',
};
export const secondOf = (r) => (['spare', 'by_turns'].includes(r?.second_server?.kind) && r.second_server.main && r.second_server.second ? r.second_server : null);
/** The server that the validator is not on right now: { label, place: { provider, country_code, city }, spare }; null where none is known. */
export function otherServer(r) {
  const x = secondOf(r);
  if (!x) return null;
  const there = x.runs_on === 'second', spare = x.kind === 'spare';
  return { label: !spare ? 'other server' : there ? 'main server' : 'spare server', place: there ? x.main : x.second, spare, tip: spare ? `Since May 2026 it went there ${plural(x.times, 'time')}, so this is probably its spare server` : 'It takes turns between two servers, and stays on each for weeks' };
}
/** What the two boxes do not say yet, plain text; [] where there is nothing to say. now in ms. */
export function secondWords(r, now = Date.now()) {
  const x = secondOf(r);
  if (!x) return [];
  const spare = x.kind === 'spare', there = x.runs_on === 'second', since = x.since ? (now / 1000 - x.since < 64800 ? `${clock(x.since)} UTC` : day(x.since)) : '';
  return [spare ? (there ? `It is on its spare server now${since ? `, since ${since}` : ''}.` : '') : 'It takes turns between the two, and stays on each for weeks.', APART[x.apart]?.(x) || ''].filter(Boolean);
}

/**
 * Two boxes and the way between them. The address of the server that it runs on is what everybody in gossip sees; that of the other one is not
 * shown: next to the name of the validator it would tell where to strike at both at once.
 * ip: that address, '' while the node is not in gossip; asn: the link to its network, as HTML. True when the boxes say the address, so that it
 * need not stand below once more.
 */
export function renderSecond(el, r, summary, { ip = '', asn = '' } = {}) {
  const x = secondOf(r);
  el.hidden = !x;
  if (!x) { el.innerHTML = ''; return false; }
  const spare = x.kind === 'spare', there = x.runs_on === 'second', waits = !!x.waits?.in_gossip;
  const address = (on) => (on ? (ip ? `<span class="ss-ip"><code>${esc(ip)}</code>${copyButtonHtml(ip, 'Copy the address', 'the address')}${asn}</span>` : '') : '<span class="ss-ip is-kept" tabindex="0" data-tip="On purpose: it would tell anybody where to strike at both servers at once">address not shown</span>');
  const box = (p, name, on, ready) => `<div class="ss-box${on ? ' is-on' : ready ? ' is-ready' : ''}">${icon('validator', 26)}<div><small>${name}</small><b>${providerMark(p.provider || '', summary)}<span>${esc(p.provider || 'Host not known')}</span></b><span class="ss-city">${flagMark(p.country_code)}${esc(p.city || '')}</span>${address(on)}</div><em>${on ? 'runs here' : ready ? `waits${x.waits.version ? `, ${esc(x.waits.version)}` : ''}` : 'not seen now'}</em></div>`;
  el.innerHTML = `<div class="nv-label">Its two servers</div>
    <div class="ss-two">${box(x.main, spare ? 'main server' : 'one', !there, there && waits)}<div class="ss-way"><svg viewBox="0 0 84 26" width="84" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h74M72 3l6 5-6 5M80 19H6M12 14l-6 5 6 5"/></svg><span><small>${plural(x.times, 'time')} since May 2026</small>${spare && x.last && !there ? `<small>the last on ${day(x.last)}</small>` : ''}</span></div>${box(x.second, spare ? 'spare server' : 'the other', there, !there && waits)}</div>
    <p>${secondWords(r).map(esc).join(' ')}</p>`;
  return !!ip;
}
