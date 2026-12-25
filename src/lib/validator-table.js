/**
 * Shared validator table (F-16, mock v5 2026-09-15): row renderer, mobile card renderer,
 * header with click-to-sort, stake tiers. Used by /validators and /datacenter so both
 * tables look and behave the same (sticky header, copy buttons, badges, identicon).
 *
 * Columns (table-layout: fixed, widths in vtable.css): logo+pos | Identity | Version |
 * Stake | Location | Connections | Performance | Flags. Below 1200px Connections and the
 * secondary performance badges hide; below 1000px the page shows mobile cards instead.
 *
 * Row context (ctx): cluster, pos, tiers, summary, avail, bands, from, and sortKey (the
 * active sort key: a pool-rank sort shows that pool's chip on every ranked row).
 */
import { fmt, fmtCompact, shortenIdentity, clientColor, displayClient } from './formatters.js';
import { isInGossip, providerOf, providerLogoUrl, providerTagsText } from './data.js';
import { followButton } from './follow.js';
import { copyButtonHtml, esc, logoUrl } from './ui.js';
import { whyHidden } from './names.js';
import { identiconSvg } from './charts.js';
import { poolAvailability, poolChips, locationPenaltyOf } from './pools.js';
import { missedPct, fmtMissed, missedTip, notAdmitted, NOT_ADMITTED_TIP } from './votes.js';
import { fmtIbrl, ibrlTip, IBRL_POOR } from './ibrl.js';
import { checksHtml, hasNetworkValue, lowersRisk, NETWORK_FIRST, onlineOf, onlineText, onlineTip, riskOf, riskText, riskTip } from './network-value.js';

export const SITE_ORIGIN = 'https://sonda.network';

// ---------- stake tiers: relative to the cluster (p25 / p75 / p90 of validator stake) ----------
export function computeStakeTiers(records) {
  const st = (records || []).map(r => r.activated_stake_lamports || 0).sort((a, b) => a - b);
  const n = st.length;
  if (n === 0) return { p25: 0, p75: 0, p90: 0 };
  const q = p => st[Math.min(n - 1, Math.floor(p * n))];
  return { p25: q(0.25), p75: q(0.75), p90: q(0.9) };
}

export function stakeTier(r, tiers) {
  const l = r?.activated_stake_lamports || 0;
  if (!tiers) return { level: 2, cls: 't2', label: 'Mid stake', hint: '' };
  if (l >= tiers.p90) return { level: 4, cls: 't4', label: 'Top stake', hint: 'top 10% of this cluster' };
  if (l >= tiers.p75) return { level: 3, cls: 't3', label: 'High stake', hint: 'upper quarter of this cluster' };
  if (l >= tiers.p25) return { level: 2, cls: 't2', label: 'Mid stake', hint: 'middle half of this cluster' };
  return { level: 1, cls: 't1', label: 'Low stake', hint: 'lower quarter of this cluster' };
}

export function stakeMeterHtml(r, tiers, extraClass = '') {
  const t = stakeTier(r, tiers);
  const bars = [1, 2, 3, 4].map(k => `<i class="${k <= t.level ? 'on' : ''}"></i>`).join('');
  return `<span class="stake-meter ${t.cls} ${extraClass}" data-tip="${t.label}">${bars}</span>`;
}

// ---------- formatting helpers ----------
export function fmtStakeSol(lamports) {
  const sol = (lamports || 0) / 1e9;
  if (sol >= 1e6) return `${(sol / 1e6).toFixed(1)}M`;
  if (sol >= 1e3) return `${(sol / 1e3).toFixed(1)}k`;
  return `${Math.round(sol)}`;
}

function pctPlain(v) {
  if (v == null) return null;
  const n = Number(v);
  return Number.isInteger(n) ? `${n}%` : `${n.toFixed(1)}%`;
}

function versionStatusCls(r) {
  if (r.version_status === 'outdated') return ' ver-outdated';
  if (r.version_status === 'ancient') return ' ver-ancient';
  return '';
}
function versionStatusTip(r) {
  if (r.version_status === 'outdated') return 'Outdated: a newer release of this client family is current';
  if (r.version_status === 'ancient') return 'Ancient: two or more releases behind the current one for this client';
  return '';
}

export function validatorHref(r, cluster, from = null) {
  return `/validator?id=${r.vote_account || r.identity_pubkey}&cluster=${cluster}${from ? `&from=${encodeURIComponent(from)}` : ''}`;
}
export function slugOf(name) {
  return String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'unknown';
}
/** Provider page (the datacenter page is keyed by provider since round 6 part 2). */
export function providerHref(name, cluster, absolute = false, city = null) {
  return `${absolute ? SITE_ORIGIN : ''}/datacenter?provider=${slugOf(name)}${city ? `&city=${encodeURIComponent(city)}` : ''}&cluster=${cluster}`;
}

// ---------- validator age (analyzer v3.13 step 2) ----------
// age_epochs counts epochs with vote credits (the JIP-25 validator age). Only some methods
// are exact; the others are lower bounds and read as "N+". Records the backend has not
// aged carry age_method null and show nothing, whatever the other age fields say.
// "history" (testnet, from svt.one) is exact since the backend patch of 2026-10: accounts
// older than the source are marked lower_bound there instead (checked on 2026-10-08 data).
export const EXACT_AGE_METHODS = ['jip25', 'history'];

export function ageInfo(r) {
  if (!r || r.age_method == null || r.age_epochs == null) return null;
  // A vote account that exists but has never earned vote credits (analyzer v3.13 step 5:
  // age_epochs 0, method lower_bound, no first epoch). A plain zero: "0+" would say nothing.
  if (r.age_epochs === 0) {
    return { exact: true, never: true, value: '0', label: '0 epochs', first: null, tip: 'No vote credits yet: this vote account has not voted in any epoch' };
  }
  const exact = EXACT_AGE_METHODS.includes(r.age_method);
  const n = fmt(r.age_epochs);
  const unit = exact && r.age_epochs === 1 ? 'epoch' : 'epochs';
  const first = r.first_seen_epoch ?? null;
  const tip = exact
    ? `Voted in ${n} ${unit}${r.age_method === 'jip25' ? ', the JIP-25 validator age' : ''}${first != null ? `\nFirst vote in epoch ${first}` : ''}`
    : `Voted in at least ${n} epochs: earlier history of this vote account is not available${first != null ? `\nFirst seen voting in epoch ${first}` : ''}`;
  const value = exact ? n : `${n}+`;
  return { exact, value, label: `${value} ${unit}`, first, tip };
}

/**
 * Age goes into tables and sorting only where the cluster's method is exact for most
 * records (decision 2026-10-04): mainnet and testnet today. Elsewhere it lives on the
 * validator page as "N+".
 */
export function ageIsExact(records) {
  const rs = records || [];
  if (rs.length === 0) return false;
  const exact = rs.filter(r => r.age_epochs != null && EXACT_AGE_METHODS.includes(r.age_method)).length;
  return exact / rs.length >= 0.5;
}

// ---------- pieces ----------
export function logoHtml(r, size = 48, extraClass = '') {
  const seed = r.identity_pubkey || r.vote_account || r.name || 'sonda';
  const icon = logoUrl(r);
  if (icon) {
    return `<span class="vlogo-wrap ${extraClass}" style="width:${size}px;height:${size}px"><img class="vlogo" src="${esc(icon)}" alt="" width="${size}" height="${size}" loading="lazy" referrerpolicy="no-referrer" data-seed="${esc(seed)}" onerror="this.replaceWith(window.sondaIdenticon ? window.sondaIdenticon(this.dataset.seed, ${size}) : document.createTextNode(''))"></span>`;
  }
  return `<span class="vlogo-wrap ${extraClass}" style="width:${size}px;height:${size}px">${identiconSvg(seed, size)}</span>`;
}
if (typeof window !== 'undefined') {
  window.sondaIdenticon = (seed, size) => {
    const el = document.createElement('span');
    el.innerHTML = identiconSvg(seed, size);
    return el.firstChild;
  };
}

function keysHtml(r, layout = 'stack', opts = {}) {
  const keys = [];
  if (r.name && r.identity_pubkey) keys.push(['id', r.identity_pubkey, 'identity']);
  if (r.vote_account) keys.push(['vt', r.vote_account, 'vote account']);
  if (r.bls_pubkey) keys.push(['bls', r.bls_pubkey, 'BLS pubkey']);
  const n = layout === 'stack' ? 6 : 4;   // wider column on desktop: show more of each key
  const items = keys.map(([k, v, what]) => `<span class="vkey"><span class="vkey-l">${k}</span><span class="vkey-v">${shortenIdentity(v, n, n)}</span>${copyButtonHtml(v, `Copy ${what}`)}</span>`);
  // validator age closes the key list, only where the cluster's age method is exact
  const age = opts.age ? ageInfo(r) : null;
  if (age) items.push(`<span class="vkey vkey-age" data-tip="${esc(age.tip)}"><span class="vkey-l">age</span><span class="vkey-v">${age.label}</span></span>`);
  return `<div class="vkeys vkeys-${layout}">${items.join('')}</div>`;
}

function linksHtml(r) {
  // Linked nodes on other clusters arrive with links.json (F-X3); until then records may
  // carry linked_nodes[] from v6.10. Nothing is drawn when there are none.
  const links = Array.isArray(r.linked_nodes) ? r.linked_nodes : [];
  if (links.length === 0) return '';
  const dots = links.map(l => `<i class="vlink vlink-${esc(l.cluster || '').replace(/[^a-z-]/g, '')}"></i>`).join('');
  const tip = 'Linked nodes: ' + links.map(l => l.cluster).join(', ');
  return `<div class="vlinks" data-tip="${esc(tip)}">${dots}</div>`;
}

/** A name may break before a bracket or a sign, and never between a word and the flag or emoji that touches it. */
const breakable = (name) => esc(name).replace(/(\S)([([|+@_])/g, '$1<wbr>$2').replace(/([\p{L}\p{N}])(?=\p{Extended_Pictographic}|\p{RI})/gu, '$1\u2060');
function nameHtml(r, opts = {}) {
  const size = opts.size || '';
  // a long name takes a second line in a smaller size; what does not fit there either is in the tooltip
  if (r.name) return `<span class="vname ${size}${[...r.name].length > 13 ? ' is-long' : ''}" data-tip-ellipsis>${breakable(r.name)}</span>${copyButtonHtml(r.name, 'Copy name')}`;
  return `<span class="vname vname-id ${size}" data-tip="${whyHidden(r) ? `Its published name is not shown\n${whyHidden(r)}` : 'No name registered on-chain; this is the identity pubkey'}">${shortenIdentity(r.identity_pubkey, 6, 6)}</span>${copyButtonHtml(r.identity_pubkey, 'Copy identity')}`;
}

function versionHtml(r) {
  const inG = isInGossip(r);
  const ver = inG ? (r.version || '—') : '—';
  const cl = inG ? displayClient(r.client_type, r.client_id_raw) : { label: '', tip: null };
  const tip = versionStatusTip(r);
  return `<div class="vver${versionStatusCls(r)}"${tip ? ` data-tip="${tip}"` : ''}>${esc(ver)}</div>` +
    (cl.label ? `<div class="vcli ink" style="--c:${clientColor(r.client_type)}"${cl.tip ? ` data-tip="${esc(cl.tip)}"` : ''}>${clientNameHtml(cl.label)}</div>` : '');
}
// Two-part client names (HarmonicFiredancer, MithrilHarmonic) are wider than the column on
// most screens: they may break between the parts, and only there.
const clientNameHtml = (label) => esc(label).replace(/^(Harmonic|Mithril|Franken)(?=[A-Z])/, '$1<wbr>');

function commissionBadges(r) {
  const out = [];
  const c = pctPlain(r.commission);
  if (c != null) out.push(`<span class="vbadge vbadge-comm" data-tip="Inflation commission: share of staking rewards kept by the validator">comm ${c}</span>`);
  if (r.mev_commission != null) out.push(`<span class="vbadge vbadge-comm" data-tip="MEV commission: share of Jito tips kept by the validator">mev ${pctPlain(r.mev_commission / 100)}</span>`);
  return out.join('');
}

// Flags inside a pin or a circle: the flag is sliced into a SQUARE the size of the head, so
// centred emblems (JP, BR, HK) stay centred and the side crop is 12.5% per side (all three
// stripes of FR / IE / IT visible). The pin tail is filled by a second, lower copy of the
// same flag drawn underneath the head, so the whole shape is covered.
let flagClipSeq = 0;
export function pinFlagSvg(cc, opts = {}) {
  const id = `pin${++flagClipSeq}`;
  const cls = `vpin${opts.unsure ? ' vpin-unsure' : ''}${opts.extraClass ? ` ${opts.extraClass}` : ''}`;
  const tip = opts.tip ? ` data-tip="${esc(opts.tip)}"` : '';
  return `<svg class="${cls}"${tip} viewBox="0 0 20 24" width="18" height="22" aria-hidden="true">
    <clipPath id="${id}"><path d="M10 23.2 C5.2 17.4 1.5 13.4 1.5 9.5 a8.5 8.5 0 1 1 17 0 c0 3.9-3.7 7.9-8.5 13.7z"/></clipPath>
    <path d="M10 23.2 C5.2 17.4 1.5 13.4 1.5 9.5 a8.5 8.5 0 1 1 17 0 c0 3.9-3.7 7.9-8.5 13.7z" class="vpin-bg"/>
    <image href="https://flagcdn.com/w80/${cc}.png" x="1.5" y="6.2" width="17" height="17" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>
    <image href="https://flagcdn.com/w80/${cc}.png" x="1.5" y="1" width="17" height="17" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>
    <path d="M10 23.2 C5.2 17.4 1.5 13.4 1.5 9.5 a8.5 8.5 0 1 1 17 0 c0 3.9-3.7 7.9-8.5 13.7z" class="vpin-ring"/>
  </svg>`;
}
export function circleFlagSvg(cc, opts = {}) {
  const id = `cfl${++flagClipSeq}`;
  const size = opts.size || 18;
  const tip = opts.tip ? ` data-tip="${esc(opts.tip)}"` : '';
  return `<svg class="vflag-circle${opts.extraClass ? ` ${opts.extraClass}` : ''}"${tip} viewBox="0 0 20 20" width="${size}" height="${size}" aria-hidden="true">
    <clipPath id="${id}"><circle cx="10" cy="10" r="9.5"/></clipPath>
    <circle cx="10" cy="10" r="9.5" class="vpin-bg"/>
    <image href="https://flagcdn.com/w80/${cc}.png" x="0.5" y="0.5" width="19" height="19" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>
    <circle cx="10" cy="10" r="9.5" class="vpin-ring"/>
  </svg>`;
}

function pinHtml(r) {
  const g = r.geolocation || {};
  const cc = (g.country_code || '').toLowerCase();
  if (!isInGossip(r) || !cc || cc === '??') return `<span class="vpin vpin-none">?</span>`;
  const medium = g.confidence === 'medium' || g.confidence === 'low';
  const tip = medium
    ? `Location confidence: ${g.confidence}\nSources disagree: ${g.discrepancy_details || 'see the validator page'}`
    : [g.city_exact, g.city, g.country || g.country_code].filter(Boolean).join(', ');
  return pinFlagSvg(cc, { unsure: medium, tip });
}

function locationHtml(r, ctx) {
  const g = r.geolocation || {};
  const inG = isInGossip(r);
  const city = inG ? (g.city || 'Unknown') : 'Not in gossip';
  const medium = inG && (g.confidence === 'medium' || g.confidence === 'low');
  const unsure = medium ? `<span class="vunsure" data-tip="${esc(`Location confidence: ${g.confidence}\nSources disagree: ${g.discrepancy_details || ''}`)}">?</span>` : '';
  let prov = '';
  if (inG) {
    const name = providerOf(r) || '';
    const src = providerLogoUrl(ctx.summary, name, g.asn);
    const tags = providerTagsText(ctx.summary, name);
    const logo = `<span class="dc-logo" data-initial="${esc((name || '?').charAt(0).toUpperCase())}">${src ? `<img src="${src}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
    const link = name ? copyButtonHtml(providerHref(name, ctx.cluster, true), 'Copy link to this provider on SONDA', 'provider link') : '';
    prov = `<div class="vprov">${logo}<span class="vprov-name" ${tags.length ? `data-tip="${esc([name, ...tags].join('\n'))}"` : 'data-tip-ellipsis'}>${esc(name)}</span>${link}</div>` +
      (g.asn ? `<div class="vasn">${esc(g.asn)}${copyButtonHtml(g.asn, 'Copy ASN')}</div>` : '');
  }
  return `<div class="vcity">${pinHtml(r)}<span class="vcity-name" data-tip-ellipsis>${esc(city)}</span>${unsure}</div>${prov}`;
}

export function connectionBadges(r) {
  const out = [];
  if (r.dz_connected) {
    const metro = (r.dz_metro_code || '').toUpperCase();
    out.push(`<span class="vbadge vbadge-dz" data-tip="${esc(`DoubleZero device ${r.dz_device_name || ''}${r.dz_location ? ` (${r.dz_location})` : ''}`)}">DZ${metro ? ` ${esc(metro)}` : ''}</span>`);
    if (r.dz_multicast_publisher) out.push(`<span class="vbadge vbadge-mc" data-tip="Publishes shreds via DoubleZero multicast">Multicast</span>`);
  }
  if (r.bam_node) {
    const region = (r.bam_region || '').toUpperCase().split('-')[0];
    out.push(`<span class="vbadge vbadge-bam" data-tip="${esc(`Jito BAM node ${r.bam_node}`)}">BAM${region ? ` ${esc(region)}` : ''}</span>`);
  }
  return out.join('');
}

export function flagBadges(r) {
  const out = [];
  if (r.delinquent) out.push(`<span class="vbadge vbadge-del" data-tip="Delinquent right now: the last vote is more than 128 slots (about a minute) behind the tip in this snapshot">Delinquent</span>`);
  if (r.is_superminority) out.push(`<span class="vbadge vbadge-sm" data-tip="Superminority: among the fewest validators that together hold a third of stake">SM</span>`);
  if (r.sfdp_state === 'Approved') out.push(`<span class="vbadge vbadge-sfdp" data-tip="Solana Foundation Delegation Program: approved">SFDP</span>`);
  if (!isInGossip(r)) out.push(`<span class="vbadge vbadge-muted" data-tip="Vote account has stake but the node is not visible in gossip">No gossip</span>`);
  if (notAdmitted(r)) out.push(`<span class="vbadge vbadge-muted" data-tip="${NOT_ADMITTED_TIP}">Not admitted</span>`);
  return out.join('');
}

// Metrics no validator in the cluster has (slot time on alpenglow, IBRL on devnet) are not
// drawn at all, not even as dashes: a badge that never has a value is noise (principle 11.36).
// Up to two badges stay visible everywhere (narrow tables, mobile cards): IBRL where the
// cluster has it (the default sort of the table), then the share of missed votes. Snapshots
// without vote counts (analyzer before 3.13.7) show vote credits there, or skip rate when
// credits follow stake (Alpenglow): stake-weighted rewards do not compare validators, so on
// such a cluster credits are left out of the row altogether once missed votes are known.
export function perfBadges(r, opts = {}) {
  const avail = opts.avail || {};
  const bands = opts.bands || null;
  const pb = (cls, b, i, tip, bandKey = null, value = null) => `<span class="vperf ${cls}${bandKey ? perfBandClass(bands, bandKey, value) : ''}" data-tip="${tip}"><b>${b}</b><i>${i}</i></span>`;
  const byStake = !!avail.creditsByStake;
  const skipFirst = byStake && !!avail.skip;
  const creditsTip = `Vote credits this epoch${r.epoch_credits != null ? `: ${fmt(r.epoch_credits)}` : ''}${byStake ? '\nOn this cluster credits scale with stake, so they do not compare validators' : ''}`;
  const credits = cls => pb(cls, r.epoch_credits != null ? fmtCompact(r.epoch_credits) : '\u2014', opts.short ? 'cr' : 'credits', creditsTip);
  const skip = cls => pb(cls, r.skip_rate != null ? `${r.skip_rate.toFixed(2)}%` : '\u2014', 'skip', 'Skip rate: leader slots skipped this epoch', 'skip', r.skip_rate);
  const missed = cls => pb(cls, fmtMissed(missedPct(r)), 'missed', missedTip(r), 'missed', missedPct(r));
  const out = [];
  const slot = cls => pb(cls, r.slot_duration_median != null ? r.slot_duration_median.toFixed(0) : '\u2014', 'ms', 'Median slot time', 'slot', r.slot_duration_median);
  // vote performance (v3.13): credits vs the best validator, last full epoch; latencies in the tooltip
  const votes = cls => {
    const vcr = r.vote_credits_ratio_prev, lat = r.mean_vote_latency != null ? `Average vote latency ${r.mean_vote_latency.toFixed(2)} slots` : '';
    return pb(cls, vcr != null ? `${(vcr * 100).toFixed(2)}%` : '\u2014', 'votes', `Vote credits vs the best validator, last full epoch${lat ? `\n${lat}` : ''}`, 'votes', vcr);
  };
  const vlat = cls => pb(cls, r.mean_vote_latency != null ? r.mean_vote_latency.toFixed(2) : (r.median_vote_latency != null ? r.median_vote_latency.toFixed(1) : '\u2014'), 'vlat', 'Vote latency, slots', 'vlat', r.mean_vote_latency ?? r.median_vote_latency);
  const ibrl = cls => pb(`${cls} vperf-ibrl`, fmtIbrl(r.ibrl?.ibrl_score), 'ibrl', ibrlTip(r), 'ibrl', r.ibrl?.ibrl_score);

  // What the validator does for the network leads (analyzer 3.16.0): five checks, shared risk,
  // time online; then its votes and IBRL. Skip rate shows when a slot was skipped, nine in ten
  // have none. The figure the list is sorted by always shows, next to the first two.
  if (avail.network) {
    const online = cls => `<span class="vperf ${cls}" data-tip="${esc(onlineTip(r))}" data-tip-rich><b>${onlineText(onlineOf(r))}</b><i>online</i></span>`;
    const rest = [['online', avail.online, online], ['missed', avail.missed, missed], ['ibrl', avail.ibrl, ibrl], ['skip', avail.skip && r.skip_rate > 0, skip], ['slot', false, slot], ['votes', false, votes], ['vlat', false, vlat], ['credits', false, credits]];
    const sorted = rest.find(([key]) => key === opts.sortKey);
    out.push(checksHtml(r), `<span class="vperf vperf-lead${lowersRisk(r) ? ' is-good' : ''}" data-tip="${esc(riskTip(r))}" data-tip-rich><b>${riskText(riskOf(r))}</b><i>${opts.short ? 'risk' : 'shared risk'}</i></span>`);
    if (sorted) out.push(sorted[2]('vperf-main'));
    for (const x of rest) if (x !== sorted && x[1] && (!opts.short || (x[0] === 'missed' && !sorted))) out.push(x[2](x[0] === 'missed' && !sorted ? 'vperf-main' : 'vperf-sec'));
    return out.join('');
  }
  if (avail.ibrl) out.push(ibrl('vperf-lead'));
  if (avail.missed) out.push(missed('vperf-main'));
  else if (skipFirst) out.push(skip('vperf-main'));
  else if (!(opts.short && byStake)) out.push(credits('vperf-main'));
  if (!opts.short) {
    if (avail.missed) { if (avail.skip) out.push(skip('vperf-sec')); if (!byStake) out.push(credits('vperf-sec')); }
    else if (skipFirst) out.push(credits('vperf-sec'));
    else if (avail.skip) out.push(skip('vperf-sec'));
    if (avail.slot) out.push(slot('vperf-sec'));
    if (avail.votes) out.push(votes('vperf-sec'));
    else if (avail.vlat) out.push(vlat('vperf-sec'));
  }
  return out.join('');
}

/**
 * Performance bands: each secondary metric is compared with the whole cluster. The best
 * fifth gets a pale green tint, the worst fifth a pale rose, the middle stays neutral, so a
 * number inside a small filtered set still reads as good or poor for the cluster.
 */
// [key, accessor, better direction, minimum spread between the 20th and 80th percentile for
// the bands to mean anything: slot times 253 / 254 / 255 ms are not three verdicts]
const PERF_METRICS = [
  ['skip', r => r.skip_rate, 'low', 0.5],
  ['slot', r => r.slot_duration_median, 'low', 15],
  ['vlat', r => r.mean_vote_latency ?? r.median_vote_latency, 'low', 0.1],
  ['votes', r => r.vote_credits_ratio_prev, 'high', 0.003],
  // StakeWiz location penalty (mainnet): 0 is the best, the scale goes down to -30
  ['penalty', r => locationPenaltyOf(r), 'high', 2],
];
/**
 * True when epoch credits follow stake (Alpenglow): credit-based verdicts are meaningless
 * then. Checked on the current epoch and on the previous one, so the answer does not flip
 * in the first minutes of an epoch, when there are few credits to correlate.
 */
export function creditsFollowStake(records) {
  const linked = (field) => {
    const pts = (records || []).filter(r => !r.delinquent && (r[field] || 0) > 0 && (r.activated_stake_lamports || 0) > 0);
    if (pts.length < 8) return false;
    const xs = pts.map(r => r.activated_stake_lamports), ys = pts.map(r => r[field]);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < xs.length; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
    return sxx && syy ? sxy / Math.sqrt(sxx * syy) >= 0.9 : false;
  };
  return linked('epoch_credits') || linked('epoch_credits_prev');
}
export function computePerfBands(records) {
  const bands = {};
  const linked = creditsFollowStake(records);
  for (const [key, get, better, minSpread] of PERF_METRICS) {
    if (key === 'votes' && linked) continue;   // credits scale with stake under Alpenglow
    const vals = (records || []).map(get).filter(v => v != null && !Number.isNaN(v)).sort((a, b) => a - b);
    if (vals.length < 10) continue;
    const q = p => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))];
    const lo = q(0.2), hi = q(0.8);
    if (hi - lo < minSpread) continue;   // tight distribution: no verdicts
    bands[key] = { lo, hi, better };
  }
  // Missed votes: most validators miss none, so fifths say nothing. Losing one vote in a
  // hundred is a problem on any cluster; a clean record is the norm and gets no tint.
  bands.missed = { lo: -1, hi: 1, better: 'low' };
  // IBRL: more than half have the full score, so only a poor one is marked
  bands.ibrl = { lo: IBRL_POOR, hi: Infinity, better: 'high' };
  return bands;
}
export function perfBandClass(bands, key, value) {
  const b = bands?.[key];
  if (!b || value == null) return '';
  if (b.hi === b.lo) return '';
  if (b.better === 'low') return value <= b.lo ? ' is-good' : value >= b.hi ? ' is-poor' : '';
  return value >= b.hi ? ' is-good' : value <= b.lo ? ' is-poor' : '';
}

/** Which optional columns/badges have data anywhere in the cluster. */
export function tableAvailability(records) {
  const rs = records || [];
  // Under Alpenglow epoch credits are stake-weighted rewards: "credits vs the best validator"
  // then measures stake, not voting, so that badge and its sort are not offered.
  const creditsByStake = creditsFollowStake(rs);
  return {
    network: hasNetworkValue(rs),
    online: rs.some(r => onlineOf(r) != null),
    fees: rs.some(r => r.checks?.fees != null),
    raises: rs.some(r => r.checks?.fees != null && r.commission_record),
    missed: rs.some(r => missedPct(r) != null),
    credits: !creditsByStake,
    skip: rs.some(r => r.skip_rate != null),
    slot: rs.some(r => r.slot_duration_median != null),
    vlat: rs.some(r => r.mean_vote_latency != null || r.median_vote_latency != null),
    votes: !creditsByStake && rs.some(r => r.vote_credits_ratio_prev != null),
    ibrl: rs.some(r => r.ibrl?.ibrl_score != null),
    sfdp: rs.some(r => r.sfdp_state),
    connections: rs.some(r => r.dz_connected || r.bam_node || r.dz_multicast_publisher),
    age: ageIsExact(rs),
    creditsByStake,
    // performance pool ranks (mainnet): pools, pool_jito, pool_xshin, ...
    ...poolAvailability(rs),
  };
}

/** What a click on the Performance header sorts by: good for the network, else IBRL, missed votes or skip rate, the first that the cluster has. */
export function perfSortFor(avail) {
  if (avail?.network && NETWORK_FIRST) return { key: 'network', dir: 'asc', hint: 'for the network', label: 'what is good for the network' };
  if (avail?.ibrl) return { key: 'ibrl', dir: 'desc', hint: 'IBRL', label: 'IBRL score' };
  if (avail?.missed) return { key: 'missed', dir: 'asc', hint: 'missed votes', label: 'missed votes' };
  if (avail?.skip) return { key: 'skip', dir: 'asc', hint: 'skip rate', label: 'skip rate' };
  return null;
}

/** Default sort of a validator list: good for the network first; on snapshots without these figures IBRL, else stake. */
export function defaultSortFor(avail) {
  if (avail?.network && NETWORK_FIRST) return 'network-asc';
  return avail?.ibrl ? 'ibrl-desc' : 'stake-desc';
}

/** Apply cluster availability to a table wrap: Connections column and the Performance header sort. */
export function applyAvailability(wrapEl, avail) {
  if (!wrapEl) return;
  const th = wrapEl.querySelector('th.c-perf');
  if (th) {
    const ps = perfSortFor(avail);
    th.classList.toggle('th-sort', !!ps);
    if (ps) { th.dataset.sort = ps.key; th.dataset.dir = ps.dir; th.setAttribute('data-tip', `Sort by ${ps.label}`); }
    else { delete th.dataset.sort; delete th.dataset.dir; th.removeAttribute('data-tip'); th.classList.remove('is-active'); }
    const hint = th.querySelector('.th-hint');
    if (hint) hint.textContent = ps ? ps.hint : '';
    const arrow = th.querySelector('.th-arrow');
    if (arrow && !ps) arrow.textContent = '';
  }
  wrapEl.classList.toggle('hide-connections', !avail.connections);
}

// One record with something unexpected in it must not take the list with it: its row stays out
// and the console names it.
const kept = (draw) => (r, ctx) => {
  try { return draw(r, ctx); } catch (e) { console.error(`[SONDA] row of ${r?.vote_account}:`, e); return ''; }
};
export const renderRow = kept(rowHtml), renderCard = kept(cardHtml);

// under the logo: the place in the list and the star that follows
const placeHtml = (r, ctx) => `<div class="vpos-row">${ctx.pos != null ? `<span class="vpos" data-tip="#${ctx.pos} in this list with the current sort and filters">#${ctx.pos}</span>` : ''}${followButton(r)}</div>`;

// ---------- row ----------
function rowHtml(r, ctx) {
  const href = validatorHref(r, ctx.cluster, ctx.from || null);
  const conn = connectionBadges(r);
  return `<tr data-href="${href}" data-id="${esc(r.identity_pubkey)}">
    <td class="c-pos"><div class="logo-wrap">${logoHtml(r, 48)}</div>${placeHtml(r, ctx)}</td>
    <td class="c-id"><div class="vname-row">${nameHtml(r)}</div>${keysHtml(r, 'stack', { age: ctx.avail?.age })}${linksHtml(r)}</td>
    <td class="c-ver">${versionHtml(r)}</td>
    <td class="c-stake">${stakeMeterHtml(r, ctx.tiers)}<div class="vstake">${fmtStakeSol(r.activated_stake_lamports)} <small>SOL</small></div><div class="vbadges">${commissionBadges(r)}</div></td>
    <td class="c-loc">${locationHtml(r, ctx)}</td>
    <td class="c-conn"><div class="vbadges">${conn || '<span class="vdash">—</span>'}</div></td>
    <td class="c-perf"><div class="vbadges">${perfBadges(r, { avail: ctx.avail, bands: ctx.bands, sortKey: ctx.sortKey })}${poolChips(r, ctx)}</div></td>
    <td class="c-flags"><div class="vbadges">${flagBadges(r)}</div></td>
  </tr>`;
}

// ---------- mobile card ----------
function cardHtml(r, ctx) {
  const href = validatorHref(r, ctx.cluster, ctx.from || null);
  const g = r.geolocation || {};
  const inG = isInGossip(r);
  const cl = inG ? displayClient(r.client_type, r.client_id_raw) : { label: '' };
  const prov = inG ? providerOf(r) : '';
  const provLogo = prov ? providerLogoUrl(ctx.summary, prov, g.asn) : '';
  // Grid: logo column (full height) | content | side (go button + perf). The logo is the
  // validator's face in the card, larger on tablets and smaller on phones (vtable.css).
  return `<div class="vcard" data-vote="${esc(r.vote_account || r.identity_pubkey)}" data-id="${esc(r.identity_pubkey)}">
    <div class="vcard-logo">${logoHtml(r, 56, 'vcard-face')}${placeHtml(r, ctx)}</div>
    <div class="vcard-main">
      <div class="vname-row">${nameHtml(r, { size: 'is-card' })}${linksHtml(r).replace('class="vlinks"', 'class="vlinks is-inline"')}</div>
      <div class="vcard-line"><span class="vstake">${fmtStakeSol(r.activated_stake_lamports)} <small>SOL</small></span>${stakeMeterHtml(r, ctx.tiers, 'is-small')}<span class="vcard-sep"></span><span class="vver${versionStatusCls(r)}">${esc(inG ? (r.version || '—') : '—')}</span>${cl.label ? `<span class="vcli ink" style="--c:${clientColor(r.client_type)}">${esc(cl.label)}</span>` : ''}</div>
      <div class="vcard-line">${pinHtml(r)}<span class="vcity-name">${esc(inG ? (g.city || 'Unknown') : 'Not in gossip')}</span>${prov ? `<span class="vcard-sep"></span><span class="dc-logo" data-initial="${esc(prov.charAt(0).toUpperCase())}">${provLogo ? `<img src="${provLogo}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span><span class="vprov-name">${esc(prov)}</span>` : ''}</div>
      <div class="vbadges vcard-badges"><span class="vcard-perf-inline">${perfBadges(r, { short: true, avail: ctx.avail, bands: ctx.bands, sortKey: ctx.sortKey })}</span>${connectionBadges(r)}${flagBadges(r)}${commissionBadges(r)}${poolChips(r, ctx)}</div>
      ${keysHtml(r, 'row', { age: ctx.avail?.age })}
    </div>
    <div class="vcard-side">
      <a class="vcard-go" href="${href}" data-tip="Open validator page" aria-label="Open validator page"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></a>
      <div class="vbadges vcard-perf">${perfBadges(r, { short: true, avail: ctx.avail, bands: ctx.bands, sortKey: ctx.sortKey })}</div>
    </div>
  </div>`;
}

// ---------- header ----------
// Sortable columns map to sort keys of sortValidators(); dir is the default direction.
// The Performance column sorts by whatever the cluster offers (perfSortFor).
export const HEADER_COLUMNS = [
  { cls: 'c-pos', label: '<span class="sr-only">Place in the list</span>' },
  { cls: 'c-id', label: 'Validator', sort: 'name', dir: 'asc' },
  { cls: 'c-ver', label: 'Version', sort: 'version', dir: 'desc' },
  { cls: 'c-stake', label: 'Stake', sort: 'stake', dir: 'desc' },
  { cls: 'c-loc', label: 'Location', sort: 'city', dir: 'asc' },
  { cls: 'c-conn', label: 'Connections' },
  { cls: 'c-perf', label: 'Performance', perf: true },
  { cls: 'c-flags', label: 'Flags' },
];

export function tableHeadHtml(avail = null) {
  const ps = perfSortFor(avail);
  const cell = (c) => {
    if (c.perf) {
      const inner = `${c.label}<span class="th-arrow" aria-hidden="true"></span><span class="th-hint">${ps ? ps.hint : ''}</span>`;
      return ps
        ? `<th class="${c.cls} th-sort" data-sort="${ps.key}" data-dir="${ps.dir}" data-tip="Sort by ${ps.label}">${inner}</th>`
        : `<th class="${c.cls}">${inner}</th>`;
    }
    return c.sort
      ? `<th class="${c.cls} th-sort" data-sort="${c.sort}" data-dir="${c.dir}" data-tip="Sort by ${c.label.toLowerCase()}">${c.label}<span class="th-arrow" aria-hidden="true"></span></th>`
      : `<th class="${c.cls}">${c.label}</th>`;
  };
  return `<colgroup>${HEADER_COLUMNS.map(c => `<col class="${c.cls}">`).join('')}</colgroup><thead><tr>${HEADER_COLUMNS.map(cell).join('')}</tr></thead>`;
}

/** Reflect the active sort (key + dir) in the header. */
export function markSortedHeader(table, key, dir) {
  table.querySelectorAll('th.th-sort').forEach(th => {
    const active = th.dataset.sort === key;
    th.classList.toggle('is-active', active);
    if (active) th.setAttribute('aria-sort', dir === 'asc' ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort');
    const arrow = th.querySelector('.th-arrow');
    if (arrow) arrow.textContent = active ? (dir === 'asc' ? '\u2191' : '\u2193') : '\u2195';
  });
}

/** Header clicks: first click = column default direction, second click flips it. */
export function initHeaderSort(table, getCurrent, onChange) {
  table.addEventListener('click', (e) => {
    const th = e.target instanceof Element ? e.target.closest('th.th-sort') : null;
    if (!th) return;
    const key = th.dataset.sort;
    const cur = getCurrent();
    const dir = cur.key === key ? (cur.dir === 'asc' ? 'desc' : 'asc') : th.dataset.dir;
    onChange(key, dir);
  });
}
