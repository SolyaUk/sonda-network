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
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { providerLogoUrl } from './data.js';
import { circleFlagSvg, slugOf } from './validator-table.js';
import { votesOf, votesScope } from './votes.js';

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

let regionNames = null;
function countryName(cc) {
  try {
    regionNames = regionNames || new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(cc) || cc;
  } catch { return cc; }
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
    return { marker: circleFlagSvg(key.toLowerCase()), label: name, href: `/validators?cluster=${c}&country=${key}`, hint: `Open the validators of ${name}` };
  }
  if (dim === 'by_provider') {
    const src = providerLogoUrl(state.summary, key, '');
    const logo = `<span class="dc-logo" data-initial="${esc((key || '?').charAt(0).toUpperCase())}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
    return { marker: logo, label: key, href: `/datacenter?provider=${slugOf(key)}&cluster=${c}`, hint: 'Open the provider page' };
  }
  if (dim === 'by_city') {
    const at = key.lastIndexOf(', ');
    const name = at > 0 ? key.slice(0, at) : key, cc = at > 0 ? key.slice(at + 2) : '';
    const list = cityFilter(name, cc);
    return { marker: /^[A-Z]{2}$/.test(cc) ? circleFlagSvg(cc.toLowerCase()) : '', label: name, href: list ? `/validators?cluster=${c}&city=${encodeURIComponent(list)}` : null, hint: `Open the validators of ${name}` };
  }
  return { marker: '', label: key, href: null, hint: '' };
}

function finalityRows(f) {
  const all = Object.entries(f[state.dim] || {}).map(([key, x]) => ({ key, ...x })).filter(x => x.stake_pct > 0 || x.signed_pct > 0);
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

/** Validators by the share of votes they lost, in the epoch votesOf() judges by. */
function drawMissed() {
  const box = document.getElementById('missed-card');
  if (!box) return;
  const m = state.summary?.metrics?.votes;
  const seen = state.records.map(votesOf).filter(Boolean);
  const out = seen.filter(v => !v.admitted).length;
  const known = seen.filter(v => v.pct != null);
  const n = (fn) => known.filter(fn).length;
  const none = n(v => v.pct === 0), all = n(v => v.pct >= 99.95);
  const groups = [
    ['none', none, 'good', 'Not one vote lost'],
    ['up to 1%', n(v => v.pct > 0 && v.pct < 1), 'info', 'Some votes lost, fewer than one in a hundred'],
    ['1% and more', n(v => v.pct >= 1 && v.pct < 99.95), 'warn', 'At least one vote in a hundred lost: worth a look'],
    ['all', all, 'crit', 'In the voting set of the epoch, but no vote arrived'],
    ['not admitted', out, 'muted', 'Outside the voting set of this epoch: no 0.8 SOL for the epoch ticket or no BLS key'],
  ];
  const max = Math.max(1, ...groups.map(g => g[1]));
  const full = known.some(v => v.full);
  const lost = (full ? m?.previous : m?.now)?.missed_own_pct_by_stake;
  box.hidden = known.length === 0;
  if (box.hidden) return;
  box.querySelector('[data-part="big"]').innerHTML = `${fmt(none)} <span class="story-big-denom">/ ${fmt(known.length)}</span>`;
  box.querySelector('[data-part="rows"]').innerHTML = groups.map(([label, count, tone, tip]) => `<div class="bar-row" data-tip="${esc(`${tip}\n${plural(count, 'validator')}`)}">
      <span class="bar-row-label">${label}</span>
      <div class="bar-row-track"><div class="bar-row-fill ${tone}" style="width:${count ? Math.max(1.5, 100 * count / max).toFixed(1) : 0}%"></div></div>
      <span class="bar-row-num">${fmt(count)}</span>
    </div>`).join('');
  box.querySelector('[data-part="lost"]').textContent = lost != null ? `${lost < 0.005 ? 'Under 0.01' : lost.toFixed(2)}% of all votes lost, weighted by stake` : '';
  box.querySelector('[data-part="scope"]').textContent = votesScope(state.summary, full ? 'previous' : 'now');
  box.querySelector('[data-part="link"]').href = `/validators?cluster=${encodeURIComponent(state.cluster)}&sort=missed-desc`;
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
  document.getElementById('fin-more')?.addEventListener('click', () => { state.all = !state.all; drawFinality(); });
}
