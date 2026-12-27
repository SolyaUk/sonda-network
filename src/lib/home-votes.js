/**
 * Homepage section "Votes and finality" (every cluster, analyzer 3.13.7 and newer):
 *   - who finalizes: share of stake against share of signatures in the certificates that make
 *     blocks final, by continent, country, provider or city (summary.metrics.votes);
 *   - missed votes: how many validators lost none, some or all of them (record.votes).
 *
 * The section stays hidden while a snapshot carries no votes. At the start of an epoch there
 * are too few samples, then the figures of the last epoch stand in and the card says so;
 * without a last epoch (the watch has just begun) it says how far the count has come.
 */
import { continentMark } from './continent-mark.js';
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { providerLogoUrl } from './data.js';
import { circleFlagSvg, slugOf } from './validator-table.js';
import { notAdmitted, votesOf, votesScope } from './votes.js';
import { stakeOwner } from './clusters.js';
import { flagImage, loadImage, openShare, SHARE_ICON } from './share.js';
import { countryHref, countryName, inSentence } from './places.js';

const pct1 = (v) => (!v ? '0%' : v >= 99.95 ? '100%' : v < 0.05 ? '<0.1%' : `${Number(v).toFixed(1)}%`);

const ROWS = 8;
const MIN_SAMPLES = 100;   // the backend gives no shares over fewer samples
const TITLES = { 'mainnet-beta': 'Who finalizes Solana', testnet: 'Who finalizes testnet', devnet: 'Who finalizes devnet', 'alpenglow-community': 'Who finalizes the community cluster' };

let state = { summary: null, records: [], cluster: '', dim: 'by_continent', all: false };

/** The epoch whose certificates are shown: this one, or the last one while samples are few. */
function finalityOf(summary) {
  const v = summary?.metrics?.votes;
  if (v?.now?.finality) return { which: 'now', f: v.now.finality };
  if (v?.previous?.finality) return { which: 'previous', f: v.previous.finality };
  return null;
}

/** "Frankfurt am Main, DE" -> every spelling of that city in the records, districts included. */
function cityFilter(name, cc) {
  const base = (c) => String(c || '').replace(/\s*\(.*\)\s*$/, '');
  const found = new Set();
  for (const r of state.records) {
    const g = r.geolocation;
    if (g?.city && g.country_code === cc && base(g.city) === name) found.add(g.city);
  }
  return [...found].join(',');
}

/** Marker, label and link of one place. */
function placeOf(dim, key) {
  const c = encodeURIComponent(state.cluster);
  if (dim === 'by_country') {
    if (!/^[A-Z]{2}$/.test(key)) return { marker: '', label: 'Unresolved', href: null, hint: '' };
    const name = countryName(key);
    return { marker: circleFlagSvg(key.toLowerCase()), label: name, href: countryHref(key, state.cluster), hint: `Open the validators of ${inSentence(key)}` };
  }
  if (dim === 'by_provider') {
    const src = providerLogoUrl(state.summary, key, '');
    const logo = `<span class="dc-logo" data-initial="${esc((key || '?').charAt(0).toUpperCase())}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
    return { marker: logo, label: key, href: `/datacenter/?provider=${slugOf(key)}&cluster=${c}`, hint: 'Open the provider page' };
  }
  if (dim === 'by_city') {
    const at = key.lastIndexOf(', ');
    const name = at > 0 ? key.slice(0, at) : key, cc = at > 0 ? key.slice(at + 2) : '';
    const list = cityFilter(name, cc);
    return { marker: /^[A-Z]{2}$/.test(cc) ? circleFlagSvg(cc.toLowerCase()) : '', label: name, href: list ? `/validators/?cluster=${c}&city=${encodeURIComponent(list)}` : null, hint: `Open the validators of ${name}` };
  }
  return { marker: continentMark(key), label: key, href: null, hint: '' };
}

const finalityList = (f) => Object.entries(f[state.dim] || {}).map(([key, x]) => ({ key, ...x })).filter(x => x.stake_pct > 0 || x.signed_pct > 0);
function finalityRows(f) {
  const all = finalityList(f);
  const list = state.all ? all : all.slice(0, ROWS);
  const max = Math.max(1, ...all.map(x => Math.max(x.stake_pct, x.signed_pct)));
  const width = (v) => (v > 0 ? Math.max(0.4, 100 * v / max).toFixed(2) : 0);
  const html = list.map(x => {
    const p = placeOf(state.dim, x.key);
    const tip = [`${p.label}: ${plural(x.validators, 'validator')}`, `Stake: ${x.stake_pct.toFixed(2)}%`, `Signatures: ${x.signed_pct.toFixed(2)}%`, `Its stake is in ${pct1(x.finality_pct)} of certificates`, p.href ? p.hint : ''].filter(Boolean).join('\n');
    const tag = p.href ? 'a' : 'div';
    return `<${tag} class="fin-row"${p.href ? ` href="${esc(p.href)}"` : ''} data-tip="${esc(tip)}">
      <span class="fin-place">${p.marker}<span class="fin-name">${esc(p.label)}</span></span>
      <span class="fin-bars"><span class="fin-bar is-stake" style="width:${width(x.stake_pct)}%"></span><span class="fin-bar is-signed" style="width:${width(x.signed_pct)}%"></span></span>
      <span class="fin-nums"><span>${pct1(x.stake_pct)}</span><b>${pct1(x.signed_pct)}</b></span>
    </${tag}>`;
  }).join('');
  return { html, total: all.length, top: [...all].sort((a, b) => b.signed_pct - a.signed_pct)[0] };
}

function drawFinality() {
  const el = (id) => document.getElementById(id);
  if (!el('fin-rows')) return;
  el('fin-title').textContent = TITLES[state.cluster] || 'Who finalizes this cluster';
  const got = finalityOf(state.summary);
  el('fin-card').classList.toggle('is-waiting', !got);
  if (el('fin-share')) el('fin-share').hidden = !got;
  if (!got) {
    const n = state.summary.metrics.votes.now?.samples ?? 0;
    el('fin-headline').textContent = 'Collecting signatures';
    el('fin-wait').textContent = `Shares need ${MIN_SAMPLES} samples, one every 20 seconds. So far: ${fmt(n)}.`;
    return;
  }
  const { which, f } = got;
  if (!f[state.dim]) state.dim = 'by_continent';
  const rows = finalityRows(f);
  const top = rows.top;
  el('fin-headline').innerHTML = top ? `${esc(placeOf(state.dim, top.key).label)} holds <b>${pct1(top.stake_pct)}</b> of stake and makes <b>${pct1(top.signed_pct)}</b> of the signatures` : '';
  const tile = (value, label, tip) => `<div class="fin-tile" data-tip="${esc(tip)}"><b>${value}</b><span>${label}</span></div>`;
  const rare = f.rare || {};
  el('fin-tiles').innerHTML = tile(pct1(f.one_round_pct), 'of blocks final in one round', 'One round takes votes from 80% of stake at once.\nWith less, from 60% up, a block needs two rounds.')
    + tile(pct1(f.signed_stake_pct), 'of stake signs an average block', 'A certificate closes as soon as enough stake has signed.\nThe rest of the votes come later and are paid for as well.')
    + tile(fmt(rare.validators ?? 0), `${rare.validators === 1 ? 'validator rarely gets in' : 'validators rarely get in'}, ${pct1(rare.stake_pct)} of stake`, `Their votes are in fewer than ${rare.below_pct ?? 20}% of certificates.\nThis comes from distance and costs them no rewards.`);
  el('fin-rows').innerHTML = rows.html;
  const more = el('fin-more');
  more.hidden = rows.total <= ROWS;
  more.textContent = state.all ? `Show the first ${ROWS}` : `Show all ${rows.total}`;
  document.querySelectorAll('#fin-tabs [data-dim]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.dim === state.dim)); b.hidden = !f[b.dataset.dim] || !Object.keys(f[b.dataset.dim]).length; });
  el('fin-scope').textContent = `${votesScope(state.summary, which)}, ${plural(state.summary.metrics.votes[which].samples, 'sample')}`;
}

/** The rows of the open tab as a picture for openShare(). */
function finalityPicture() {
  const { which, f } = finalityOf(state.summary), all = finalityList(f), shown = all.slice(0, 6), top = [...all].sort((a, b) => b.signed_pct - a.signed_pct)[0], name = (x) => placeOf(state.dim, x.key).label;
  // the place whose stake is seen least in the certificates: the other half of the story
  const far = all.filter(x => x !== top && x.stake_pct >= 5).sort((a, b) => a.signed_pct / a.stake_pct - b.signed_pct / b.stake_pct)[0], whose = stakeOwner(state.cluster);
  return {
    title: `${name(top)} holds ${pct1(top.stake_pct)} of stake and makes ${pct1(top.signed_pct)} of the signatures`,
    subtitle: `${TITLES[state.cluster] || 'Who finalizes this cluster'}: stake against signatures in finality certificates`,
    footer: `${votesScope(state.summary, which).replace(/^./, c => c.toUpperCase())}, ${plural(state.summary.metrics.votes[which].samples, 'sample')}${all.length > shown.length ? `. The first ${shown.length} of ${fmt(all.length)}` : ''}`, file: 'sonda-finality',
    text: `${name(top)} holds ${pct1(top.stake_pct)} of ${whose} stake and makes ${pct1(top.signed_pct)} of the signatures that make blocks final.${far && far.signed_pct < far.stake_pct ? ` ${name(far)}: ${pct1(far.stake_pct)} of stake, ${pct1(far.signed_pct)} of signatures.` : ''}`,
    async draw(p, { w, h, pad }) {
      const cc = (x) => (state.dim === 'by_country' ? x.key : state.dim === 'by_city' ? x.key.slice(-2) : null), marks = state.dim !== 'by_continent';
      const images = await Promise.all(shown.map(x => (state.dim === 'by_provider' ? loadImage(providerLogoUrl(state.summary, x.key, '')) : cc(x) ? flagImage(cc(x)) : null)));
      const y0 = 268, step = Math.min(66, (h - 84 - y0) / shown.length), max = Math.max(...shown.map(x => Math.max(x.stake_pct, x.signed_pct))), x1 = pad + 320, x2 = w - pad - 250, head = { size: 16, weight: 500, face: 'mono', fill: 'text-muted', align: 'right' };
      p.text('STAKE', w - pad - 130, y0 - 6, head); p.text('SIGNATURES', w - pad, y0 - 6, { ...head, fill: 'cluster-accent' });
      shown.forEach((x, i) => {
        const mid = y0 + step * (i + 0.5) + 4, bar = (v) => (v > 0 ? Math.max(3, ((x2 - x1) * v) / max) : 0);
        if (marks) p.round(images[i], pad, mid - 16, 32, name(x)[0]);
        p.text(name(x), pad + (marks ? 46 : 0), mid + 8, { size: 24, weight: 500, max: marks ? 260 : 300 });
        p.box(x1, mid - 13, bar(x.stake_pct), 11, 3, 'text-muted', 0.55); p.box(x1, mid + 2, bar(x.signed_pct), 11, 3, 'cluster-accent');
        p.text(pct1(x.stake_pct), w - pad - 130, mid + 8, { size: 22, face: 'mono', fill: 'text-secondary', align: 'right' }); p.text(pct1(x.signed_pct), w - pad, mid + 8, { size: 22, weight: 600, face: 'mono', align: 'right' });
      });
    },
  };
}

/** Validators by the share of votes they lost, in the epoch votesOf() judges by. */
function drawMissed() {
  const box = document.getElementById('missed-card');
  if (!box) return;
  const m = state.summary?.metrics?.votes;
  const seen = state.records.filter(r => !r.votes?.only_now).map(votesOf).filter(Boolean);
  const out = state.records.filter(notAdmitted).length;   // of this epoch, like the filter of the list
  const known = seen.filter(v => v.pct != null);
  const n = (fn) => known.filter(fn).length;
  const none = n(v => v.pct === 0), all = n(v => v.pct >= 99.95);
  const groups = [
    ['none', none, 'good', 'Not one vote lost', 'missed=..0'],
    ['up to 1%', n(v => v.pct > 0 && v.pct < 1), 'info', 'Some votes lost, fewer than one in a hundred', 'missed=0.0001..0.9999'],
    ['1% and more', n(v => v.pct >= 1 && v.pct < 99.95), 'warn', 'At least one vote in a hundred lost: worth a look', 'missed=1..99.9499&sort=missed-desc'],
    ['all', all, 'crit', 'In the voting set of the epoch, but no vote arrived', 'missed=99.95..100'],
    ['not admitted', out, 'muted', 'Outside the voting set of this epoch: no 0.8 SOL for the epoch ticket or no BLS key', 'admitted=no'],
  ];
  const max = Math.max(1, ...groups.map(g => g[1]));
  const full = known.some(v => v.full);
  const lost = (full ? m?.previous : m?.now)?.missed_own_pct_by_stake;
  box.hidden = known.length === 0;
  if (box.hidden) return;
  box.querySelector('[data-part="big"]').innerHTML = `${fmt(none)} <span class="story-big-denom">/ ${fmt(known.length)}</span>`;
  box.querySelector('[data-part="rows"]').innerHTML = groups.map(([label, count, tone, tip, query]) => `<${count ? `a href="/validators/?cluster=${encodeURIComponent(state.cluster)}&amp;${query.replace('&', '&amp;')}"` : 'div'} class="bar-row" data-tip="${esc(`${tip}\n${plural(count, 'validator')}`)}">
      <span class="bar-row-label">${label}</span>
      <div class="bar-row-track"><div class="bar-row-fill ${tone}" style="width:${count ? Math.max(1.5, 100 * count / max).toFixed(1) : 0}%"></div></div>
      <span class="bar-row-num">${fmt(count)}</span>
    </${count ? 'a' : 'div'}>`).join('');
  box.querySelector('[data-part="lost"]').textContent = lost != null ? `${lost < 0.005 ? 'Under 0.01' : lost.toFixed(2)}% of all votes lost, weighted by stake` : '';
  box.querySelector('[data-part="scope"]').textContent = votesScope(state.summary, full ? 'previous' : 'now');
  const link = box.querySelector('[data-part="link"]'), own = state.cluster === 'mainnet-beta';   // mainnet has a page about them
  link.href = own ? '/missed-votes/' : `/validators/?cluster=${encodeURIComponent(state.cluster)}&sort=missed-desc`;
  link.innerHTML = `${own ? 'Look up any validator' : 'See who misses the most'} &rarr;`;
}

/**
 * Draw the section from a snapshot; hides it when the snapshot carries no votes. records =
 * null while validators.json is on its way: the ones of the same cluster stay in use.
 */
export function renderVotes(summary, records, cluster) {
  const section = document.getElementById('votes-section');
  if (!section) return;
  const same = cluster === state.cluster;
  state = {
    ...state, summary, cluster, all: same && state.all,
    records: records ? records.filter(r => r?.vote_account) : (same ? state.records : []),
  };
  const show = !!(summary?.metrics?.votes?.now || summary?.metrics?.votes?.previous);
  section.hidden = !show;
  if (!show) return;
  drawFinality();
  drawMissed();
}

/** Tabs and "Show all": wired once, the refresh redraws only what is inside the cards. */
export function initVotes() {
  document.getElementById('fin-tabs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dim]');
    if (!b) return;
    state.dim = b.dataset.dim; state.all = false;
    drawFinality();
  });
  const share = document.getElementById('fin-share');
  if (share) { share.innerHTML = `${SHARE_ICON}<span>Share</span>`; share.addEventListener('click', () => openShare({ ...finalityPicture(), url: `https://sonda.network/?cluster=${state.cluster}#votes-section` })); }
  document.getElementById('fin-more')?.addEventListener('click', () => { state.all = !state.all; drawFinality(); });
}
