/**
 * Validators that a visitor follows. The list is kept in this browser and nowhere else: there is
 * no account and nothing is sent. With each of them goes what it was like at the last visit, so
 * the homepage can say what has changed since (following.js).
 *
 * localStorage "sonda-follow": { v: 1, by: { <cluster>: { <vote account>: { name, base, last } } } }.
 * last is the newest state seen; it becomes base when the visitor comes back after a break.
 */
import { CLUSTERS, getCluster } from './clusters.js';
import { jitoVerdict } from './jito-outlook.js';
import { nameOf } from './formatters.js';
import { poolsOf } from './pools.js';
import { esc, showToast } from './ui.js';

const KEY = 'sonda-follow', BREAK = 6 * 3600e3, FRESH = 10 * 60e3;

let memo = null;
function read() {
  if (memo) return memo;
  try { memo = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { memo = null; }
  if (memo?.v !== 1 || !memo.by || typeof memo.by !== 'object') memo = { v: 1, by: {} };
  return memo;
}
function write(data) {
  memo = data;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* no room or no storage: the list lives until the page is left */ }
}
const tell = () => document.dispatchEvent(new CustomEvent('sonda-follow'));

/** Followed validators of a cluster in the order they were added: [[vote account, { name, base, last }]]. */
export const followedIn = (cluster = getCluster()) => Object.entries(read().by[cluster] || {});
export const isFollowed = (vote, cluster = getCluster()) => !!(vote && read().by[cluster]?.[vote]);
/** How many on each cluster: { testnet: 2 }. */
export const followedCounts = () => Object.fromEntries(CLUSTERS.map(c => [c, followedIn(c).length]).filter(([, n]) => n));

/** What is worth comparing later, in few letters: it is kept for every validator twice. */
export function stateOf(r, t = Date.now()) {
  const g = r.geolocation || {};
  return {
    t, stake: Math.round((r.activated_stake_lamports || 0) / 1e9), fee: r.commission ?? null, mev: r.mev_commission ?? null,
    ip: r.ip_address || null, city: g.city || null, provider: g.provider || null, asn: g.asn || null, version: r.version || null,
    outages: r.uptime?.outages ?? null, offline: r.uptime?.offline_min ?? null, pools: poolsOf(r), jito: jitoVerdict(r),
  };
}

function setFollowed(cluster, vote, r) {
  const data = read(), list = { ...(data.by[cluster] || {}) };
  if (r) { const s = stateOf(r); list[vote] = { name: nameOf(r), base: s, last: s }; } else delete list[vote];
  const by = { ...data.by, [cluster]: list };
  if (!Object.keys(list).length) delete by[cluster];
  write({ v: 1, by });
}
/** Follows all of these records at once. */
export function followAll(records, cluster = getCluster()) {
  for (const r of records) if (r.vote_account && !isFollowed(r.vote_account, cluster)) setFollowed(cluster, r.vote_account, r);
  paint(); tell();
}

/**
 * Called with the records of a fresh snapshot. A visitor who comes back after a break of six
 * hours compares with the state seen last; while the page stays in use the base stays too.
 */
export function noteVisit(records, cluster = getCluster(), now = Date.now()) {
  const mine = followedIn(cluster);
  if (!mine.length) return;
  const at = new Map(records.map(r => [r.vote_account, r])), list = {};
  let changed = false;
  for (const [vote, x] of mine) {
    const r = at.get(vote), old = now - x.last.t;
    if (!r || old < FRESH) { list[vote] = x; continue; }
    list[vote] = { name: nameOf(r), base: old > BREAK ? x.last : x.base, last: stateOf(r, now) };
    changed = true;
  }
  if (changed) { const data = read(); write({ v: 1, by: { ...data.by, [cluster]: list } }); }
}

const STAR = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.4l2.65 5.4 5.95.86-4.3 4.2 1.02 5.93L12 17l-5.32 2.8L7.7 13.86 3.4 9.66l5.95-.86z"/></svg>';
const TIP = { true: 'You follow it: the homepage shows what changes\nClick to stop', false: 'Follow: the homepage will show what changes' };

/** A star for a row, or with words for the page of a validator. Works after initFollow(). */
export function followButton(r, { wide = false } = {}) {
  if (!r.vote_account) return '';
  const on = isFollowed(r.vote_account);
  return `<button type="button" class="follow-btn${wide ? ' is-wide' : ''}" data-follow="${esc(r.vote_account)}" aria-pressed="${on}"${wide ? '' : ` aria-label="Follow ${esc(nameOf(r))}"`} data-tip="${esc(TIP[on])}">${STAR}${wide ? `<span>${on ? 'Following' : 'Follow'}</span>` : ''}</button>`;
}
/** Every star on the page says what the list says. */
function paint() {
  document.querySelectorAll('[data-follow]').forEach(b => {
    const on = isFollowed(b.dataset.follow), words = b.querySelector('span');
    if (b.getAttribute('aria-pressed') === String(on)) return;
    b.setAttribute('aria-pressed', String(on));
    b.dataset.tip = TIP[on];
    if (words) words.textContent = on ? 'Following' : 'Follow';
    // the open tooltip says the new words
    if (b.matches(':hover')) for (const type of ['mouseout', 'mouseover']) b.dispatchEvent(new MouseEvent(type, { bubbles: true }));
  });
}

/** lookup(vote account) gives the record that the page shows. */
export function initFollow(lookup) {
  // in the capture phase, as the copy buttons: the row under the star opens a page on a click
  document.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('[data-follow]') : null;
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const vote = b.dataset.follow, r = lookup(vote), was = isFollowed(vote), name = r ? nameOf(r) : read().by[getCluster()]?.[vote]?.name || 'it';
    if (!was && !r) return;
    setFollowed(getCluster(), vote, was ? null : r);
    paint(); tell();
    showToast(was ? `No longer following ${name}` : `Following ${name}. What changes is shown on the homepage`);
  }, true);
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { memo = null; paint(); tell(); } });
}

/** A link that shows these validators to anyone, and lets another device follow them. */
export const followLink = (cluster = getCluster()) => `https://sonda.network/validators/?${new URLSearchParams({ cluster, vote: followedIn(cluster).map(([v]) => v).join(',') }).toString().replace(/%2C/g, ',')}`;
