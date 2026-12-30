/**
 * One line on the page of a validator: which of the next features its software knows, a square
 * for each, and what to install for the others. '' while its software is not known or the
 * cluster has no queue. Under it, for a member of the Foundation's program, the version that the
 * program needs when it is newer than the one the validator runs.
 */
import { esc } from './ui.js';
import { displayClient, plural } from './formatters.js';
import { FAMILY, plainOf, readinessOf, simdText } from './upgrades.js';
import { limitsOf, standingOf, updateOf, votesShare } from './sfdp.js';
import { longDate } from './history.js';

/** "The Foundation's program needs Agave 4.5.2 from epoch 1129, about 30 December", '' for everybody who has nothing to do. */
export function programText(r, summary) {
  const x = updateOf(r, summary);
  if (!x) return '';
  const when = x.now ? 'now' : `from epoch ${x.from}${x.begins ? `, about ${longDate(x.begins).replace(/ \d{4}$/, '')}` : ''}`;
  return x.needed ? `The Foundation's program needs ${x.needed} ${when}` : `The Foundation's program does not take this client ${when}`;
}
/**
 * For a member of the Foundation's program whose votes are below what the program will take, or close to it, in this epoch or
 * in the last one: { low, big, small, title, text, short }, null for everybody else. low = it is below.
 */
export function votesNote(r, summary, now = Date.now()) {
  const x = standingOf(r, summary);
  if (!x || x.state === 'fine') return null;
  const { votes_pct: limit, votes_from } = limitsOf(summary.metrics.sfdp), from = Date.parse(votes_from), ahead = now < from ? `from ${longDate(from).replace(/ \d{4}$/, '')} ` : '', up = (t) => t[0].toUpperCase() + t.slice(1);
  const share = votesShare(x.pct ?? 0, limit), gone = `${(x.lost ?? 0).toFixed(1)}%`, inEpoch = x.epoch ? ` in epoch ${x.epoch}` : '', may = `${100 - limit}%`, takes = `${up(`${ahead}the Foundation`)} takes its stake away from a validator with less than ${limit}%, until it has them again.`;
  if (x.state === 'lost') return x.lost >= 99.95 ? { low: true, big: '0%', small: `needs ${limit}%`, title: "Below the Foundation's limit in this epoch", text: `It does not vote in epoch ${x.epoch}. ${takes}`, short: `Below the Foundation's limit: no votes in epoch ${x.epoch}` }
    : { low: true, big: share, small: `at most, needs ${limit}%`, title: "Below the Foundation's limit in this epoch", text: `It has already missed ${gone} of the votes of epoch ${x.epoch}, so at most ${share} are left. ${takes}`, short: `Below the Foundation's limit: at most ${share} of the votes of epoch ${x.epoch}` };
  if (x.state === 'running') return { low: false, big: `${x.minutes} min`, small: 'to the limit', title: "It does not vote now, and the Foundation's limit is near", text: `In about ${plural(x.minutes, 'minute')} it will have missed ${may} of the votes of epoch ${x.epoch}. ${takes}`, short: `About ${plural(x.minutes, 'minute')} left before the Foundation's limit of votes` };
  if (x.state === 'losing') return { low: false, big: gone, small: `missed, ${may} is the limit`, title: "Close to the Foundation's limit in this epoch", text: `It has already missed ${gone} of the votes of epoch ${x.epoch}, and ${ahead}${may} is all that it may miss.`, short: `Close to the Foundation's limit: ${gone} of the votes of epoch ${x.epoch} missed` };
  const low = x.state === 'low', had = `Its votes${inEpoch} were ${share} of the cluster median`;
  return { low, big: share, small: `needs ${limit}%`, title: `${low ? 'Below' : 'Close to'} the Foundation's limit`, text: low ? `${had}. ${up(`${ahead}they have to be at least ${limit}%, or the Foundation takes its stake away until they are.`)}` : `${had}, and ${ahead}they have to be at least ${limit}%.`, short: `${low ? 'Below' : 'Close to'} the Foundation's limit: votes at ${share} of the median` };
}
/** told: the list for the operator above says what the program needs, so the strip does not repeat it. */
export function upgradeStripHtml(r, summary, told = false) {
  const u = summary?.metrics?.upgrades, x = readinessOf(r, u), program = told ? '' : programText(r, summary);
  if (!x) return '';
  const missing = new Set(x.misses.map(f => f.id)), client = displayClient(r.client_type, r.client_id_raw).label, floor = x.family && u.floor?.now?.[x.family];
  const text = !x.misses.length ? `Ready for all <b>${x.of}</b> upgrades that are next in line`
    : `Ready for <b>${x.ready} of ${x.of}</b> upgrades that are next in line. ${x.needs ? `For ${x.ready ? 'the others' : 'them'} it has to move to <b>${esc(FAMILY[x.family])} ${esc(x.needs)}</b> or newer` : `Its software does not know ${x.ready ? 'the others' : 'them'} yet`}`;
  return `<div class="us-head"><span class="v-card-tag">Software</span><span class="us-run">${esc([client, r.version].filter(t => t && !/^unknown$/i.test(t)).join(' '))}</span></div>
    <div class="us-squares" role="img" aria-label="${x.ready} of ${x.of} known">${u.queue.map(f => `<i class="${missing.has(f.id) ? 'is-no' : 'is-ok'}" data-tip="${esc(`${plainOf(f, u)[0]}${f.simds?.length ? `, ${simdText(f)}` : ''}\n${missing.has(f.id) ? 'Its software does not know it yet' : 'Its software knows it'}`)}"></i>`).join('')}</div>
    <p class="us-text">${text}${x.below && floor ? `. <span class="is-bad">Its version is older than the network supports: the oldest one is ${esc(FAMILY[x.family])} ${esc(floor)}</span>` : ''}</p>
    <a class="us-link" href="/upgrades/">What comes next &rarr;</a>${program ? `
    <p class="us-program"><span>${esc(program)}</span><a class="us-link" rel="nofollow" href="/sfdp/?id=${encodeURIComponent(r.vote_account)}">All rules &rarr;</a></p>` : ''}`;
}
