/**
 * One line on the page of a validator: which of the next features its software knows, a square
 * for each, and what to install for the others. '' while its software is not known or the
 * cluster has no queue. Under it, for a member of the Foundation's program, the version that the
 * program needs when it is newer than the one the validator runs.
 */
import { esc } from './ui.js';
import { displayClient } from './formatters.js';
import { FAMILY, plainOf, readinessOf, simdText } from './upgrades.js';
import { updateOf } from './sfdp.js';
import { longDate } from './history.js';

/** "The Foundation's program needs Agave 4.5.2 from epoch 1129, about 30 December", '' for everybody who has nothing to do. */
export function programText(r, summary) {
  const x = updateOf(r, summary);
  if (!x) return '';
  const when = x.now ? 'now' : `from epoch ${x.from}${x.begins ? `, about ${longDate(x.begins).replace(/ \d{4}$/, '')}` : ''}`;
  return x.needed ? `The Foundation's program needs ${x.needed} ${when}` : `The Foundation's program does not take this client ${when}`;
}
export function upgradeStripHtml(r, summary) {
  const u = summary?.metrics?.upgrades, x = readinessOf(r, u), program = programText(r, summary);
  if (!x) return '';
  const missing = new Set(x.misses.map(f => f.id)), client = displayClient(r.client_type, r.client_id_raw).label, floor = x.family && u.floor?.now?.[x.family];
  const text = !x.misses.length ? `Ready for all <b>${x.of}</b> upgrades that are next in line`
    : `Ready for <b>${x.ready} of ${x.of}</b> upgrades that are next in line. ${x.needs ? `For the others it has to move to <b>${esc(FAMILY[x.family])} ${esc(x.needs)}</b> or newer` : 'Its software does not know the others yet'}`;
  return `<div class="us-head"><span class="v-card-tag">Software</span><span class="us-run">${esc([client, r.version].filter(t => t && !/^unknown$/i.test(t)).join(' '))}</span></div>
    <div class="us-squares" role="img" aria-label="${x.ready} of ${x.of} known">${u.queue.map(f => `<i class="${missing.has(f.id) ? 'is-no' : 'is-ok'}" data-tip="${esc(`${plainOf(f, u)[0]}${f.simds?.length ? `, ${simdText(f)}` : ''}\n${missing.has(f.id) ? 'Its software does not know it yet' : 'Its software knows it'}`)}"></i>`).join('')}</div>
    <p class="us-text">${text}${x.below && floor ? `. <span class="is-bad">Its version is older than the network supports: the oldest one is ${esc(FAMILY[x.family])} ${esc(floor)}</span>` : ''}</p>
    <a class="us-link" href="/upgrades/">What comes next &rarr;</a>${program ? `
    <p class="us-program"><span>${esc(program)}</span><a class="us-link" href="/sfdp/?id=${encodeURIComponent(r.vote_account)}">All rules &rarr;</a></p>` : ''}`;
}
