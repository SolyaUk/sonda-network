/**
 * One line on the page of a validator: which of the next features its software knows, a square
 * for each, and what to install for the others. '' while its software is not known or the
 * cluster has no queue.
 */
import { esc } from './ui.js';
import { displayClient } from './formatters.js';
import { FAMILY, plainOf, readinessOf, simdText } from './upgrades.js';

export function upgradeStripHtml(r, u) {
  const x = readinessOf(r, u);
  if (!x) return '';
  const missing = new Set(x.misses.map(f => f.id)), client = displayClient(r.client_type, r.client_id_raw).label, floor = x.family && u.floor?.now?.[x.family];
  const text = !x.misses.length ? `Ready for all <b>${x.of}</b> upgrades that are next in line`
    : `Ready for <b>${x.ready} of ${x.of}</b> upgrades that are next in line. ${x.needs ? `For the others it has to move to <b>${esc(FAMILY[x.family])} ${esc(x.needs)}</b> or newer` : 'Its software does not know the others yet'}`;
  return `<div class="us-head"><span class="v-card-tag">Software</span><span class="us-run">${esc([client, r.version].filter(t => t && !/^unknown$/i.test(t)).join(' '))}</span></div>
    <div class="us-squares" role="img" aria-label="${x.ready} of ${x.of} known">${u.queue.map(f => `<i class="${missing.has(f.id) ? 'is-no' : 'is-ok'}" data-tip="${esc(`${plainOf(f, u)[0]}${f.simds?.length ? `, ${simdText(f)}` : ''}\n${missing.has(f.id) ? 'Its software does not know it yet' : 'Its software knows it'}`)}"></i>`).join('')}</div>
    <p class="us-text">${text}${x.below && floor ? `. <span class="is-bad">Its version is older than the network supports: the oldest one is ${esc(FAMILY[x.family])} ${esc(floor)}</span>` : ''}</p>
    <a class="us-link" href="/upgrades/">What comes next &rarr;</a>`;
}
