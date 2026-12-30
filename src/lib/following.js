/**
 * "You follow" on the homepage: how the validators that a visitor follows (follow.js) are doing
 * now and what has changed with each since the last visit. Nobody who follows none sees it.
 */
import { clusterInText } from './clusters.js';
import { followButton, followedCounts, followedIn, followLink, noteVisit, stateOf } from './follow.js';
import { fmtMissed, missedPct, notAdmitted, NOT_ADMITTED_TIP } from './votes.js';
import { lowersRisk, minutesText, riskOf, riskText, riskTip } from './network-value.js';
import { poolById } from './pools.js';
import { fmtStakeSol, logoHtml, validatorHref } from './validator-table.js';
import { plural } from './formatters.js';
import { ticketOf } from './ticket.js';
import { FAMILY, readinessOf } from './upgrades.js';
import { updateOf } from './sfdp.js';
import { programText, votesNote } from './upgrade-strip.js';
import { todoFor, toneOf } from './todo.js';
import { esc, showToast } from './ui.js';

const SHOWN = 8, KEPT = 'The list is kept in this browser only.';
const DOWN = 'bad', UP = 'good', PLAIN = '', TODO = 'todo';

/** "a", "a and b", "a, b and c" */
const inWords = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

/** What is different from a state kept earlier: [{ tone, text }], the bad news first. */
export function changesOf(was, r) {
  const now = stateOf(r), out = [], add = (tone, text) => out.push({ tone, text });
  const both = (k) => now[k] != null && was?.[k] != null;
  if (both('outages') && now.outages > was.outages) {
    const n = now.outages - was.outages, min = both('offline') ? now.offline - was.offline : 0;
    add(DOWN, `${n === 1 ? 'Was offline' : n === 2 ? 'Was offline twice' : `Was offline ${n} times`}${min > 0 ? `, ${minutesText(min)}` : ''}`);
  }
  const fee = (name, a, b) => add(b > a ? DOWN : UP, `${name} ${b > a ? 'raised' : 'lowered'} from ${+a.toFixed(2)}% to ${+b.toFixed(2)}%`);
  if (both('fee') && now.fee !== was.fee) fee('Commission', was.fee, now.fee);
  // On MEV a zero may last for the one epoch that a validator spends on a spare server with other
  // settings, so a raise is told only when the record of the validator has it too.
  const raise = r.commission_record?.mev_last_raise;
  if (both('mev') && now.mev !== was.mev && (now.mev < was.mev || (raise && raise[2] * 100 === now.mev))) fee('Commission on MEV', was.mev / 100, now.mev / 100);
  if (both('pools')) {
    // only pools that were in the figures both times: a pool that SONDA has just learned to read is no news
    const names = (into) => Object.keys(now.pools).filter(id => now.pools[id] === into && was.pools[id] === !into).map(id => poolById(id).name);
    for (const [tone, verb, list] of [[DOWN, 'Left', names(false)], [UP, 'Entered', names(true)]]) {
      if (list.length) add(tone, `${verb} the ${inWords(list)} pool${list.length > 1 ? 's' : ''}`);
    }
  }
  if (both('jito') && now.jito !== was.jito && now.pools?.jito) {
    if (now.jito === 'loses') add(DOWN, 'Would lose its Jito place at the next scoring');
    if (was.jito === 'loses' && now.jito === 'keeps') add(UP, 'Would keep its Jito place again');
  }
  // a move is another address in another city or network: otherwise only our name of the place is new
  if (both('ip') && now.ip !== was.ip && both('city') && both('provider') && (now.city !== was.city || (both('asn') && now.asn !== was.asn && now.provider !== was.provider))) add(PLAIN, `Moved to ${now.city}, ${now.provider}`);
  if (both('version') && now.version !== was.version) add(PLAIN, `Now runs ${now.version}`);
  return out.sort((a, b) => (b.tone === DOWN) - (a.tone === DOWN));
}

const MORE = new Set(['provider', 'votes', 'pool', 'maintenance']);   // of the kinds of todo.json those that are not told from the record
/** What the operator has to do soon, whether it is news or not: SOL for the next epochs, software for the next upgrades, and what the file for operators adds. [{ tone, text, tip }] */
export function todoOf(r, summary, file = null) {
  const out = [], t = ticketOf(r, summary), x = readinessOf(r, summary?.metrics?.upgrades);
  if (t?.state === 'out') out.push({ tone: DOWN, text: 'No SOL to vote in this epoch', tip: t.text });
  else if (t?.state === 'last') out.push({ tone: DOWN, text: 'No SOL to vote in the next epoch', tip: t.text });
  else if (t?.state === 'low') out.push({ tone: TODO, text: `SOL to vote for ${plural(t.epochs, 'more epoch')}`, tip: `${t.text}. ${t.more}` });
  if (x?.misses.length && !r.delinquent) out.push({ tone: TODO, text: x.needs ? `Has to move to ${FAMILY[x.family]} ${x.needs}` : 'Has to update its software', tip: `Its software knows ${x.ready} of the ${x.of} upgrades that are next in line` });
  // the Foundation's program: every rule from the file for operators; from the record, while there is no such file, only the software
  const program = programText(r, summary), told = r.delinquent ? [] : (todoFor(file, r.vote_account) || []).filter(x => x.kind === 'program'), tip = 'Without it the Foundation takes its stake away until the validator is updated';
  if (told.length) for (const x of told) { const soft = !!r.sfdp?.version_needed && x.text.includes(r.sfdp.version_needed); out.push({ tone: soft && updateOf(r, summary)?.now ? DOWN : TODO, text: x.text, tip: soft ? tip : '' }); }
  else if (program) out.push({ tone: updateOf(r, summary).now ? DOWN : TODO, text: program, tip });
  const votes = votesNote(r, summary);
  if (votes) out.push({ tone: votes.low ? DOWN : TODO, text: votes.short, tip: votes.text });
  if (!r.delinquent) for (const x of todoFor(file, r.vote_account) || []) if (MORE.has(x.kind)) out.push({ tone: toneOf(x.kind), text: x.text, tip: '' });
  return out;
}

/** Change of stake in percent, or null when it is too small to speak of. */
function stakeChange(was, now) {
  if (!was?.stake || !now.stake) return null;
  const p = (now.stake / was.stake - 1) * 100;
  return Math.abs(p) >= 0.5 ? `${p > 0 ? '+' : '-'}${Math.abs(p).toFixed(Math.abs(p) < 10 ? 1 : 0)}%` : null;
}

const timeText = (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function rowHtml([vote, x], r, cluster, has, summary, file) {
  if (!r) {
    return `<li class="fw-row is-gone"><span class="fw-who"><span class="fw-name">${esc(x.name)}</span></span><span class="fw-news"><i>Not among the validators of ${clusterInText(cluster)} now: no stake</i></span>${followButton({ vote_account: vote, name: x.name })}</li>`;
  }
  const g = r.geolocation || {}, place = [g.city, g.provider].filter(Boolean).join(', '), delta = stakeChange(x.base, stateOf(r)), news = changesOf(x.base, r);
  const state = r.delinquent ? ['bad', 'Not voting', 'Its last vote is more than 128 slots behind'] : notAdmitted(r) ? ['off', 'Not admitted', NOT_ADMITTED_TIP] : ['good', 'Voting', ''];
  const missed = missedPct(r);
  return `<li class="fw-row" data-href="${validatorHref(r, cluster)}">
    <a class="fw-who" href="${validatorHref(r, cluster)}">${logoHtml(r, 32)}<span class="fw-id"><span class="fw-name">${esc(r.name || x.name)}</span>${place ? `<small>${esc(place)}</small>` : ''}</span></a>
    <span class="fw-state is-${state[0]}"${state[2] ? ` data-tip="${esc(state[2])}"` : ''}>${state[1]}</span>
    <span class="fw-figs"><span class="fw-fig"><b>${fmtStakeSol(r.activated_stake_lamports)}</b><small>SOL${delta ? `, <i class="${delta[0] === '+' ? UP : DOWN}">${delta}</i>` : ''}</small></span>
    ${has.missed ? `<span class="fw-fig"><b class="${missed >= 1 ? DOWN : ''}">${fmtMissed(missed)}</b><small>missed<span> votes</span></small></span>` : ''}
    ${has.risk ? `<span class="fw-fig" data-tip="${esc(riskTip(r))}" data-tip-rich><b class="${lowersRisk(r) ? UP : ''}">${riskText(riskOf(r))}</b><small><span>shared </span>risk</small></span>` : ''}</span>
    <span class="fw-news">${news.map(n => `<i class="${n.tone}">${esc(n.text)}</i>`).join('')}${todoOf(r, summary, file).map(n => `<i class="${n.tone} is-todo"${n.tip ? ` data-tip="${esc(n.tip)}"` : ''}>${esc(n.text)}</i>`).join('')}</span>
    ${followButton(r)}
  </li>`;
}

/** Draws the card into el with the validators of a fresh snapshot; hides it when there is nobody. */
export function drawFollowing(el, records, cluster, summary = null, file = null) {
  if (records.length) noteVisit(records, cluster);
  const mine = followedIn(cluster);
  el.hidden = !mine.length;
  if (!mine.length) { el.innerHTML = el.lastHtml = ''; return; }
  if (!records.length) {   // the data are on their way: the card takes its place with the names it knows
    el.innerHTML = el.lastHtml = `<div class="fw-head"><h2 class="fw-title">You follow ${plural(mine.length, 'validator')}</h2></div><ol class="fw-rows">${mine.slice(0, SHOWN).map(([, x]) => `<li class="fw-row is-wait"><span class="fw-name">${esc(x.name)}</span></li>`).join('')}</ol><p class="fw-note">${KEPT}</p>`;
    return;
  }
  const at = new Map(records.map(r => [r.vote_account, r]));
  const has = { missed: records.some(r => missedPct(r) != null), risk: records.some(r => riskOf(r) != null) };
  const known = mine.filter(([v]) => at.has(v)), since = Math.max(...mine.map(([, x]) => x.base.t)), first = mine.every(([, x]) => x.base.t === x.last.t || Date.now() - x.base.t < 3600e3);
  const noted = known.map(([v, x]) => ({ v, n: changesOf(x.base, at.get(v)), bad: !!at.get(v).delinquent, todo: todoOf(at.get(v), summary, file) })), any = noted.some(x => x.n.length || x.bad);
  // those that need a look come first, the others stay in the order they were added
  const weight = new Map(noted.map(x => [x.v, x.bad ? 3 : [...x.n, ...x.todo].some(n => n.tone === DOWN) ? 2 : x.n.length || x.todo.length ? 1 : 0]));
  const rows = [...mine].sort((a, b) => (weight.get(b[0]) || 0) - (weight.get(a[0]) || 0));
  const all = `/validators/?cluster=${encodeURIComponent(cluster)}&following=yes`, elsewhere = Object.entries(followedCounts()).filter(([c]) => c !== cluster);
  const text = first ? 'What changes with them from now on will be shown here' : any ? `What has changed since ${timeText(since)}` : `Nothing has changed since ${timeText(since)}`;
  const html = `<div class="fw-head"><h2 class="fw-title">You follow ${plural(mine.length, 'validator')}</h2><p class="fw-since">${text}</p>
      <span class="fw-links"><a href="${all}">In the list</a>${known.length > 1 ? `<a rel="nofollow" href="/compare/?ids=${rows.filter(([v]) => at.has(v)).slice(0, 4).map(([v]) => encodeURIComponent(v)).join(',')}${cluster === 'mainnet-beta' ? '' : `&cluster=${encodeURIComponent(cluster)}`}">Side by side</a>` : ''}<button type="button" class="fw-copy" data-tip="Opens this list on another device: there you can follow all of them at once">Copy a link</button></span></div>
    <ol class="fw-rows" style="--figs:${1 + has.missed + has.risk}">${rows.slice(0, SHOWN).map(x => rowHtml(x, at.get(x[0]), cluster, has, summary, file)).join('')}</ol>
    <p class="fw-note">${rows.length > SHOWN ? `<a href="${all}">${plural(rows.length - SHOWN, 'more validator')} in the list</a>. ` : ''}${elsewhere.length ? `You also follow ${inWords(elsewhere.map(([c, n]) => `<a href="/?cluster=${encodeURIComponent(c)}">${n} on ${clusterInText(c)}</a>`))}. ` : ''}${KEPT}</p>`;
  if (el.lastHtml !== html) { el.innerHTML = html; el.lastHtml = html; }
}

/** redraw() is called when the list changes, on this page or in another tab. */
export function initFollowing(el, redraw) {
  redraw();
  document.addEventListener('sonda-follow', redraw);
  el.addEventListener('click', async (e) => {
    if (!(e.target instanceof Element)) return;
    const row = e.target.closest('.fw-row[data-href]');
    if (row && !e.target.closest('a, button')) { window.location.href = row.dataset.href; return; }
    if (!e.target.closest('.fw-copy')) return;
    try { const link = followLink(); await navigator.clipboard.writeText(link); showToast('Link copied. Open it on another device', link); } catch { showToast('The browser did not allow to copy'); }
  });
}
