/**
 * Outside sources that have gone quiet (analyzer 3.18.0, metrics.sources, mainnet). A source
 * can stop without an error and go on giving the figures of last month. The backend judges
 * every source in every snapshot and takes the fields of a stale one away (`hidden`), so the
 * site has nothing old to show; here it says what is missing and since when.
 */
import { esc } from './ui.js';

const FIELDS = {   // key: name of the source, what disappears with it
  ibrl: ['IBRL', 'its scores are'],
  trillium: ['Trillium', 'slot times, commission on MEV and SFDP states are'],
  bam: ['Jito BAM', 'connections to BAM are'],
};
const since = (s) => (s.epoch != null ? `epoch ${s.epoch}` : s.changed ? new Date(s.changed).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : 'a while ago');

/** Sentences for the line under the header, one per source with fields taken away. */
export function missingFigures(summary) {
  return Object.entries(summary?.metrics?.sources || {})
    .filter(([key, s]) => s?.stale && s.hidden?.length && FIELDS[key])
    .map(([key, s]) => `${FIELDS[key][0]} has sent nothing new since ${since(s)}, so ${FIELDS[key][1]} not shown until it does.`);
}
/** Marks stale sources in the footer list: data-source holds the keys of an entry. */
export function markSources(root, summary) {
  const all = summary?.metrics?.sources || {};
  for (const el of root?.querySelectorAll('[data-source]') || []) {
    const stale = el.dataset.source.split(' ').map(k => all[k]).filter(s => s?.stale);
    el.dataset.about ??= el.getAttribute('data-tip') || '';
    el.classList.toggle('is-stale', stale.length > 0);
    el.setAttribute('data-tip', stale.length ? `${el.dataset.about}\nNothing new from it since ${since(stale[0])}` : el.dataset.about);
  }
}

// ----- why a validator has no logo -----
const REASONS = {
  'HTTP 404': 'HTTP 404, there is no such file', 'HTTP 403': 'HTTP 403, the server refuses to give it', 'HTTP 429': 'HTTP 429, the server gets too many requests',
  SVG: 'it is an SVG, and we take only pictures (PNG, JPEG, WebP, GIF)', 'a web page, not a picture': 'the address leads to a web page, not to a picture',
  'host not found': 'there is no such host', 'too slow': 'the server answers too slowly', 'bad certificate': 'the certificate of the server is not valid', 'too many pixels': 'the picture is too large',
};
const plain = (why) => REASONS[why] || (/^HTTP \d+$/.test(why) ? why : /^unreadable/.test(why) ? 'the picture cannot be read' : /^no answer/.test(why) ? 'the server does not answer' : String(why));
let index = null;
/** A line for the operator under the name of a validator whose logo we could not load; '' otherwise. */
export async function logoNote(r, base) {
  if (!r?.icon_url || r.logo) return '';
  index ??= fetch(`${base}/assets/validators/index.json`).then(x => (x.ok ? x.json() : null)).catch(() => null);
  const d = await index, bad = d?.failed?.[r.vote_account];
  if (!bad || bad.url !== r.icon_url) return '';   // the address is new: it is asked within a day
  const day = new Date(d.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `<span class="v-logo-note" data-tip="${esc(`We ask for ${bad.url.slice(0, 90)} once a week, a new address within a day\nOperators change it with solana validator-info publish --icon-url`)}">Its logo does not load: ${esc(plain(bad.why))} <i>(${day})</i></span>`;
}
