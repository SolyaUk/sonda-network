/**
 * Who does not hear whom (collector 3.28.0 and newer, every cluster). Under Alpenglow a vote is paid
 * only when one leader, the one eight slots later, puts it into its block. A leader that does not
 * hear a validator leaves all of its votes out, although everybody else has them: to the operator
 * it looks like "2.5% of the votes missed", with no word about where.
 *
 * record.votes and record.votes.previous (the last epoch) carry
 *   unheard      leaders that its votes do not reach: { lost_pct, leaders, cost_sol, by: [{ vote, lost, of }] },
 *                null = everybody hears it
 *   leaves_out   whose votes its own blocks lack: { turns, pct, validators, cost_sol, whose: [{ vote, lost, of }] },
 *                null = none of its turns seen yet
 *   missed_sol   what all the votes it has missed in the epoch, for whatever reason, would have paid
 * by and whose: ten at most, the dearest first; since_epoch and since_exact tell how long it has been so
 * (false: it was so already when SONDA began to look); partners (3.29.0) = with how many servers the other one
 * has this trouble, on unheard and leaves_out the same of this one. cost_sol = in a whole epoch. summary.metrics.votes
 * has the sums of the cluster in now.on_the_way and previous.on_the_way.
 *
 * Which of the two servers is at fault the chain does not say: "do not hear each other", never
 * "ignores" or "blocks".
 */
import { COPY_ICON, copyButtonHtml, esc } from './ui.js';
import { fmt, plural } from './formatters.js';
import { CLUSTER_SHORT } from './clusters.js';
import { logoHtml, validatorHref } from './validator-table.js';
import { arcOf, mapPicture, mapPictureNames, pairMap, project } from './world-map.js';
import { countryName } from './places.js';
import { solText } from './earnings.js';
import { nameOf, saidName } from './share.js';
import { sideText, sinceText } from './pairs.js';
import { codeOf } from './clients.js';
import { BOTH, CHECKS, DOCS, FIREDANCER, LEVEL, LOG, LOG_ALL, logOf, RESTART, WHOSE } from '../data/lost-votes.js';

const isObj = (v) => !!v && typeof v === 'object';

/**
 * What a card says: about the last full epoch when the collector has looked at it, otherwise about
 * the current one. { epoch, full, out, back, heard, turns, now }: out = unheard, back = leaves_out, heard =
 * its votes were counted and none was lost on the way, turns = how many of its own turns were looked
 * at (0: nothing can be said about its blocks), now = how many it is so far in this epoch.
 */
export function waysOf(r) {
  const v = isObj(r?.votes) ? r.votes : null, p = isObj(v?.previous) ? v.previous : null, known = (e) => !!e && e.epoch != null && e.admitted !== false && e.unheard !== undefined;
  const full = known(p), e = full ? p : known(v) ? v : null;
  if (!e) return null;
  const pairs = (x, list) => (isObj(x) && x[list]?.length ? x : null), out = pairs(e.unheard, 'by'), back = pairs(e.leaves_out, 'whose');
  return {
    epoch: e.epoch, full, out, back, turns: e.leaves_out?.turns || 0, heard: !out && !!e.possible && e.missed_own_pct != null && e.missed_own_pct < 50,
    now: full && known(v) ? { epoch: v.epoch, leaders: v.unheard?.leaders || 0, validators: v.leaves_out?.validators || 0, turns: v.leaves_out?.turns || 0 } : null,
  };
}
export const aboutSol = (v) => (v >= 0.01 ? `about ${solText(v)} SOL` : 'less than 0.01 SOL');
/** 2.516 -> "2.5%", 0.0042 -> "<0.01%" */
export const lostText = (v) => (v < 0.01 ? '<0.01%' : `${v.toFixed(v < 0.995 ? 2 : 1)}%`);
/** The votes of one pair: "all 6,528" or "1,320 of 1,496" */
export const pairText = ({ lost, of }) => (lost >= of ? `all ${fmt(of)}` : `${fmt(lost)} of ${fmt(of)}`);

const YES = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>';
const NO = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>';
/** One line among its votes: does every leader hear it. '' while nobody knows. */
export function heardLine(r) {
  const x = waysOf(r);
  if (!x || (!x.out && !x.heard)) return '';
  const tip = `A vote is paid only when one leader, the one eight slots later, has it in its block${x.full ? `\nEpoch ${x.epoch}` : ''}`;
  return `<p class="wk-heard ${x.out ? 'is-no' : 'is-ok'}" data-tip="${esc(tip)}">${x.out ? `${NO}<span><b>${plural(x.out.leaders, 'leader')}</b> ${x.out.leaders === 1 ? 'does' : 'do'} not hear it, and <b>${lostText(x.out.lost_pct)}</b> of its votes are lost there</span>` : `${YES}<span>Every leader hears it</span>`}</p>`;
}

/** The command that lists all peers a node cannot reach, as a button, and what the lines of the log mean. */
export const logHtml = () => `<button type="button" class="uh-copy" data-copy="${esc(LOG_ALL)}" data-copy-label="the command">${COPY_ICON}<span>Copy the command</span></button><details class="uh-log"><summary>What the lines mean</summary><dl>${LOG.map(([line, means]) => `<dt>${esc(line)}</dt><dd>${esc(means)}</dd>`).join('')}</dl><p>${esc(LEVEL)}</p></details>`;

/** One side of the card: [{ r, vote, lost, of }], with the record of the other one where it is known. */
const ends = (list, at) => (list || []).map(x => ({ ...x, r: at.get(x.vote) || null }));
/** Rows of pairs; when there are more than `few`, the rest is folded. How long it has been so is in the words above them and in the tip of each number. */
export function rowsHtml(list, more, cluster, what, log = false, few = list.length) {
  const rows = list.map(x => {
    const g = x.r?.geolocation || {}, name = x.r ? nameOf(x.r) : `${x.vote.slice(0, 6)}\u2026${x.vote.slice(-4)}`, where = [g.city, g.provider].filter(Boolean).join(', '), since = sinceText(x);
    return `<li><a href="${x.r ? validatorHref(x.r, cluster) : `/validator/?id=${encodeURIComponent(x.vote)}&cluster=${encodeURIComponent(cluster)}`}">${x.r ? logoHtml(x.r, 26) : '<i class="uh-gone"></i>'}<span><b>${esc(name)}</b>${where ? `<small>${esc(where)}</small>` : ''}</span></a><em class="${x.lost >= x.of ? 'is-all' : ''}" data-tip="${esc(`${what}: ${fmt(x.lost)} of ${fmt(x.of)} since the first one that was lost${since ? `\n${since[0].toUpperCase()}${since.slice(1)}` : ''}`)}">${pairText(x)}</em>${log && x.r?.identity_pubkey ? copyButtonHtml(logOf(x.r.identity_pubkey), 'Copy the command that looks for it in the log of this validator', 'the command') : ''}</li>`;
  }), shown = rows.length > few + 1 ? few : rows.length, rest = rows.slice(shown), tail = more > 0 ? `<p class="wk-dim">And ${fmt(more)} more</p>` : '';
  return `<ul class="uh-rows">${rows.slice(0, shown).join('')}</ul>${rest.length ? `<details class="uh-fold"><summary>${fmt(rest.length + Math.max(0, more))} more</summary><ul class="uh-rows">${rest.join('')}</ul>${tail}</details>` : tail}`;
}
/** ", since epoch 1128", ", the first of them at least since epoch 1125", ", all of them since epoch 1128"; '' while nothing is known. */
export function sinceWords(list) {
  const known = list.filter(x => x.since_epoch != null);
  if (!known.length) return '';
  const first = known.reduce((a, b) => (b.since_epoch < a.since_epoch || (b.since_epoch === a.since_epoch && b.since_exact === false) ? b : a)), same = known.length === list.length && known.every(x => x.since_epoch === first.since_epoch && (x.since_exact === false) === (first.since_exact === false));
  return `,${list.length === 1 ? '' : same ? ` ${list.length === 2 ? 'both' : 'all'} of them` : ' the first of them'} ${sinceText(first)}`;
}
/** The same as a sentence of its own, with a space before it. */
export const sinceSentence = (list) => { const s = sinceWords(list).slice(1).trim(); return s && ` ${s[0].toUpperCase()}${s.slice(1)}.`; };

/** Where its operator should look first, by the counts on its record; '' without them. */
export function firstLook(x) {
  const theirs = new Map([...(x?.out?.by || []), ...(x?.back?.whose || [])].map(p => [p.vote, p.partners]));
  return [...theirs.values()].every(n => n > 0) ? sideText(x?.out?.partners || x?.back?.partners, [...theirs.values()]) : '';
}
/** What to look at, as items of a list. */
/** What else to check, folded on the page of a validator: the first two steps find most of it. */
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'], MORE = CHECKS.length + 1;
export const checksHtml = (list = [...CHECKS, RESTART]) => list.map(([q, a, more]) => `<li><b>${esc(q)}</b> ${esc(a)}${more ? ` <a href="${esc(more[1])}" target="_blank" rel="noopener">${esc(more[0])}</a>` : ''}</li>`).join('');

/** Cities of the pairs of one validator and the lines between them: [places, lines]; no lines when all of them stand next to each other. */
export function onMap(r, out, back) {
  const places = new Map(), lines = new Map(), put = (x, now) => {
    const g = x?.geolocation;
    if (g?.latitude == null || g.longitude == null) return null;
    const key = g.city ? `${g.city}|${g.country_code}` : `${g.latitude.toFixed(1)}|${g.longitude.toFixed(1)}`, p = places.get(key) || { key, name: g.city || countryName(g.country_code), lat: g.latitude, lon: g.longitude, n: 0, color: 'var(--status-critical)' };
    if (now) { p.now = true; p.color = 'var(--cluster-accent)'; } else p.n++;
    places.set(key, p);
    return key;
  };
  const own = put(r, true);
  if (!own) return [[], []];
  const seen = new Set();
  for (const x of [...out, ...back]) {
    if (!x.r || seen.has(x.vote)) continue;
    seen.add(x.vote);
    const k = put(x.r, false);
    if (k) lines.set(k, (lines.get(k) || 0) + 1);
  }
  const top = Math.max(1, ...lines.values()), here = places.get(own), at = (p) => project(p.lon, p.lat), [hx, hy] = at(here);
  if (![...places.values()].some(p => { const [x, y] = at(p); return Math.hypot(x - hx, y - hy) > 14; })) return [[], []];
  for (const p of places.values()) { p.size = p.n / top; p.tip = p === here ? `${p.name}: this validator${p.n ? `, and ${plural(p.n, 'server')} that it has lost` : ''}` : `${p.name}: ${plural(p.n, 'server')}`; }
  return [[...places.values()], [...lines].map(([k, n]) => ({ a: own, b: k, n: top > 1 ? n / top : 0.3, tip: k === own ? `${plural(n, 'server')} in the same city` : `${here.name} and ${places.get(k).name}` }))];
}

/** Fills the card; false when it has lost nobody. */
export function renderUnheard(el, r, records, cluster) {
  const x = waysOf(r);
  el.shared = null;
  if (!x || (!x.out && !x.back)) { el.innerHTML = ''; return false; }
  const at = new Map(records.map(q => [q.vote_account, q])), out = ends(x.out?.by, at), back = ends(x.back?.whose, at), [places, lines] = onMap(r, out, back), main = cluster === 'mainnet-beta';
  const when = x.full ? `epoch ${x.epoch}` : `epoch ${x.epoch}, so far`, cost = (v) => (main && v != null ? ` It costs ${aboutSol(v)} in every epoch.` : '');
  const blocks = [
    x.out && { label: `Its votes, ${when}`, big: lostText(x.out.lost_pct), unit: 'lost on the way', say: `<b>${plural(x.out.leaders, 'leader')}</b> ${x.out.leaders === 1 ? 'does' : 'do'} not hear this validator${sinceWords(out)}. A vote is paid only when the leader of the slot has it, so these are lost.${cost(x.out.cost_sol)}`, list: out, more: x.out.leaders - out.length, what: 'Its votes that this leader does not have' },
    x.back && { label: `Its blocks, ${when}`, big: lostText(x.back.pct), unit: 'of votes missing', say: `It does not hear <b>${plural(x.back.validators, 'validator')}</b>${sinceWords(back)}. A leader is paid for every vote in its block.${cost(x.back.cost_sol)}`, list: back, more: x.back.validators - back.length, what: 'Votes of this validator that its blocks do not have' },
  ].filter(Boolean);
  const first = firstLook(x), agave = codeOf(r.client_type) !== 'firedancer', look = !agave ? `<li><b>Look into the logs</b> ${FIREDANCER} An operator who runs Agave or a client built on it finds more in the log there.</li>`
    : `<li><b>Its log says why</b> ${x.out ? 'This validator tries to reach every leader once a second, and writes a line when that fails.' : 'Each of them tries to reach this validator once a second, and writes a line in its own log when that fails.'} ${logHtml()}</li>`;
  const now = x.now && `In epoch ${x.now.epoch} so far: ${x.now.leaders || x.now.validators ? [x.now.leaders && `${plural(x.now.leaders, 'leader')} ${x.now.leaders === 1 ? 'does' : 'do'} not hear it`, x.now.validators && `it does not hear ${plural(x.now.validators, 'validator')}`].filter(Boolean).join(', ') : `every leader hears it${x.now.turns ? ', and it hears everybody' : ''}`}.`;
  el.innerHTML = `${lines.length ? `<div class="vh-map uh-map">${pairMap(places, lines, el.clientWidth && el.clientWidth < 620 ? { w: 400, h: 230, count: 6 } : { w: 1080, h: window.innerHeight >= 800 ? 250 : out.length > 2 || back.length > 2 ? 160 : 190 })}</div>` : ''}
    <div class="nv uh">${blocks.map(b => `<div class="nv-block"><div class="nv-label">${b.label}</div><div class="nv-big is-bad">${b.big}<small>${b.unit}</small></div><p>${b.say}</p>${rowsHtml(b.list, b.more, cluster, b.what, agave, 3)}</div>`).join('')}
    <div class="nv-block uh-help"><div class="nv-label">How to find the reason</div><ol>${first ? `<li><b>Where to look first</b> ${esc(first)}</li>` : checksHtml([WHOSE])}${look}</ol><details class="uh-more"><summary>${WORDS[MORE]} more to check</summary><ol style="counter-reset: uh 2">${checksHtml()}</ol></details><p>${BOTH} <a href="${DOCS}" target="_blank" rel="noopener">The ports of a validator</a></p></div></div>${now ? `<p class="uh-now">${now} <a href="/who-hears-whom/?cluster=${encodeURIComponent(cluster)}">All pairs of the network</a></p>` : ''}`;
  el.shared = { x, blocks, places, lines };
  return true;
}

/** The broken lines on the canvas of a picture; map: what mapPicture() gave back. */
export function drawLost(p, { X, Y }, places, lines, thin = 1) {
  const { ctx } = p, spot = new Map(places.map(q => { const [a, b] = project(q.lon, q.lat); return [q.key, [X(a), Y(b)]]; }));
  const cross = ([a, b], k) => { ctx.setLineDash([]); ctx.lineWidth = 3.4 * thin; ctx.beginPath(); ctx.moveTo(a - k, b - k); ctx.lineTo(a + k, b + k); ctx.moveTo(a + k, b - k); ctx.lineTo(a - k, b + k); ctx.stroke(); };
  ctx.save(); ctx.strokeStyle = p.color('status-critical'); ctx.lineCap = 'round';
  for (const l of lines) {
    const a = spot.get(l.a), b = spot.get(l.b);
    if (!a || !b) continue;
    ctx.lineWidth = (2.2 + 3 * l.n) * thin; ctx.setLineDash([9, 8]); ctx.beginPath();
    if (l.a === l.b) { ctx.arc(a[0], a[1], 30 * thin, 0, 2 * Math.PI); ctx.stroke(); cross([a[0] + 21 * thin, a[1] - 21 * thin], 6 * thin); } else { const { c, mid } = arcOf(a, b); ctx.moveTo(...a); ctx.quadraticCurveTo(...c, ...b); ctx.stroke(); cross(mid, 7 * thin); }
  }
  ctx.restore();
}

/** The same as a picture for openShare(): cities, but no names of other validators. */
export function unheardPicture(el, r, cluster) {
  const { x, blocks, places, lines } = el.shared, name = saidName(r), says = [x.out && `${plural(x.out.leaders, 'leader')} ${x.out.leaders === 1 ? 'does' : 'do'} not hear it`, x.back && `it does not hear ${plural(x.back.validators, 'validator')}`].filter(Boolean);
  return {
    record: r, subtitle: 'Servers that do not hear each other', footer: '', text: `${name}${cluster === 'mainnet-beta' ? '' : ` on ${CLUSTER_SHORT[cluster] || cluster}`}: ${says.join(', ')}`,
    async draw(p, pic) {
      const { w, h, pad } = pic, cw = 330, room = { x: pad + cw + 40, y: 176, w: w - 2 * pad - cw - 40, h: h - 262 };
      const cities = places.map(q => ({ city: q.name, lat: q.lat, lon: q.lon, pct: q.now ? 12 : 3 + 6 * q.size, now: q.now })), map = await mapPicture(p, { cities, view: 'fit', colorOf: (c) => (c.now ? 'cluster-accent' : 'status-critical') }, room, pic);
      drawLost(p, map, places, lines); mapPictureNames(p, { ...map, names: map.names.map(n => ({ ...n, share: '' })) });
      let y = 214;
      for (const b of blocks) {
        p.text(b.label.toUpperCase(), pad, y, { size: 16, weight: 500, face: 'mono', fill: 'text-muted', max: cw });
        const wide = p.text(b.big, pad, y + 62, { size: 58, weight: 700, face: 'display', fill: 'status-critical' }); p.text(b.unit, pad + wide + 12, y + 62, { size: 20, fill: 'text-muted', max: cw - wide - 12 });
        y = p.lines(b.say.replace(/<[^>]+>/g, '').replace(/ A vote is paid.*lost\.| A leader is paid.*block\./, ''), pad, y + 100, cw, 27, { size: 20, fill: 'text-secondary' }) + 44;
      }
    },
  };
}
