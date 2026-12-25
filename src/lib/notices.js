/**
 * What hosting providers say on their status pages. notices.json (contract R15.49) has it for
 * five of them, read once an hour; while that file is not there, the one note that matters to a
 * newcomer stands here by hand and goes away by itself.
 */
import { longDate } from './history.js';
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
  return n ? { short: /new servers cannot be ordered/i.test(n.note) ? 'Ordering limited now' : 'Notice', text: n.note, since: Number.isFinite(at) ? longDate(at) : null, url: safeUrl(n.url), provider } : null;
}
const said = (n) => (n.since ? `Since ${n.since}, by the ` : 'By the ');
/** The same next to the name of the provider, a link to its status page. */
export const noteTag = (n) => (n ? `<${n.url ? `a href="${esc(n.url)}" target="_blank" rel="noopener"` : 'span tabindex="0"'} class="note-tag" data-tip="${esc(`${n.text}\n${said(n)}status page of ${n.provider}`)}">${esc(n.short)}</${n.url ? 'a' : 'span'}>` : '');
export const noteLine = (n) => (n ? `<p>${esc(n.text)} ${esc(said(n))}${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">status page of ${esc(n.provider)}</a>` : `status page of ${esc(n.provider)}`}.</p>` : '');
