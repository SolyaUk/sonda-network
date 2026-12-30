import { splitFilterValues, applyListFilter } from './ui.js';
import { poolIdsOf, poolRankById, poolById, setPoolPlaces } from './pools.js';
import { missedPct, notAdmitted } from './votes.js';
import { jitoVerdict, setOutlook } from './jito-outlook.js';
import { CLUSTERS, DEFAULT_CLUSTER, getCluster, onlyCluster } from './clusters.js';
import { isFollowed } from './follow.js';
import { dropOldIbrl } from './ibrl.js';
import { asRecord, hasMore, readCards } from './cards.js';
import { hideNames } from './names.js';
import { filterRanges } from './ranges.js';
import { compareForNetwork, hasNetworkValue, lowersRisk, markAverage, neverRaised, noOutage, onlineOf, riskOf, setNetworkLimits, takesNothing } from './network-value.js';
import { loadJson, R2_BASE } from './load.js';
import { raisesAhead } from './commission-ahead.js';
export { R2_BASE };
export { getCluster };

// Validator universe shown on /validators and /validator: every vote account with
// stake in the current epoch. 'validator' = visible in gossip; 'validator-hidden' =
// voting but not visible in gossip (no IP, version or client data); 'validator-inactive' =
// delinquent and not visible in gossip. co-hosted records have no vote account and are
// not validators. This matches metrics.validators.total_all and stake_by_version in
// network_summary.json, so totals stay stable when a node drops out of gossip.
export const VALIDATOR_ROLES = ['validator', 'validator-hidden', 'validator-inactive'];
export function isValidatorRecord(r) {
  return !!r && VALIDATOR_ROLES.includes(r.role);
}
export function isInGossip(r) {
  return !!r && r.role === 'validator';
}

// Display label of a record's client: unmapped gossip ids arrive as "Unknown(N)" before
// analyzer v3.11 and as "Unknown" + client_id_raw after it; both read as "Unknown".
export function clientLabel(r) {
  const c = r?.client_type;
  if (!c) return '';
  return /^Unknown\(\d+\)$/.test(c) ? 'Unknown' : c;
}

// Sortable form of a version string: numeric segments zero-padded so "4.2.2" and
// "0.1105.40200" compare as numbers segment by segment. Unknown versions sort last.
export function versionSortKey(v) {
  if (!v || v === 'unknown') return '';
  return String(v).split(/[.-]/).map(seg => (/^\d+$/.test(seg) ? seg.padStart(6, '0') : seg)).join('.');
}

// Apply cluster to <html data-cluster=...> for global tinting
export function applyClusterToHtml(cluster) {
  if (typeof document === 'undefined') return;
  const c = cluster === 'mainnet-beta' ? 'mainnet' : cluster;
  document.documentElement.setAttribute('data-cluster', c);
}

export function getClusterFromUrl() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const c = params.get('cluster');
  // the years before 2024 are known of mainnet only: a link to them means mainnet, whatever was chosen on the last visit
  return CLUSTERS.includes(c) ? c : !c && params.get('days') === '2021' ? DEFAULT_CLUSTER : null;
}

export function syncClusterToUrl(cluster) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('cluster', cluster);
  window.history.replaceState(null, '', url.toString());
}

export function bootstrapCluster() {
  if (typeof window === 'undefined') return DEFAULT_CLUSTER;
  const only = onlyCluster();
  if (only) {
    // the page stays with its cluster, and what was chosen elsewhere is kept for the other pages
    const url = new URL(window.location.href);
    if (url.searchParams.has('cluster')) { url.searchParams.delete('cluster'); window.history.replaceState(window.history.state, '', url); }
    return only;
  }
  const fromUrl = getClusterFromUrl();
  let cluster;
  if (fromUrl) {
    localStorage.setItem('sonda-cluster', fromUrl);
    cluster = fromUrl;
  } else {
    const stored = localStorage.getItem('sonda-cluster');
    cluster = CLUSTERS.includes(stored) ? stored : DEFAULT_CLUSTER;
    syncClusterToUrl(cluster);
  }
  applyClusterToHtml(cluster);
  return cluster;
}

export function setCluster(cluster) {
  if (!CLUSTERS.includes(cluster)) return;
  localStorage.setItem('sonda-cluster', cluster);
  syncClusterToUrl(cluster);
  applyClusterToHtml(cluster);
  window.dispatchEvent(new CustomEvent('sonda:cluster-change', { detail: { cluster } }));
}

// Module-level cache for cross-cluster lookups
const _cache = new Map();

export async function fetchSummary(cluster = getCluster()) {
  const summary = await loadJson(`/current/${cluster}/network_summary.json`);
  if (summary && !summary.metrics) summary.metrics = {};   // half a file: each part of a page says that its figures are not there
  setPoolPlaces(summary);   // who has a place in a pool depends on how many places it pays for
  setOutlook(summary);
  setNetworkLimits(summary);
  return summary;
}

// Cached mainnet summary fetch for About epoch lookup (always uses mainnet epoch
// regardless of currently selected cluster).
export async function fetchMainnetSummaryCached(ttlMs = 60000) {
  const key = 'summary:mainnet-beta';
  const now = Date.now();
  const cached = _cache.get(key);
  if (cached && (now - cached.t) < ttlMs) return cached.data;
  const data = await fetchSummary('mainnet-beta');
  _cache.set(key, { data, t: now });
  return data;
}

/**
 * A large city and its suburbs are one place in everything counted by city (geolocation.metro,
 * analyzer 3.15.0: Eschborn and Offenbach belong to Frankfurt am Main). Records are read with
 * the metro as their city, so tables, filters and links agree with the counts; the name from
 * the geolocation databases stays in city_exact.
 */
function useMetro(data) {
  for (const r of data?.records || []) {
    const g = r.geolocation;
    if (g?.metro && g.metro !== g.city) { g.city_exact = g.city; g.city = g.metro; }
  }
  return data;
}

/**
 * The file rounds the share of missed votes: one vote lost of 400,000 would read as none, so such a share is counted from the votes.
 * A newcomer has no figure for the last epoch, by which all the others are judged: it is marked, so that it is not counted among them.
 */
function readVotes(records) {
  const full = (v) => v?.previous?.missed_own_pct != null && v.previous.admitted !== false, some = (records || []).some(r => full(r.votes));
  for (const { votes: v } of records || []) {
    for (const e of [v, v?.previous]) if (e?.missed_own_pct === 0 && e.missed_own > 0 && e.possible > 0) e.missed_own_pct = (100 * e.missed_own) / e.possible;
    if (v && some && !full(v)) v.only_now = true;
  }
}

export async function fetchValidators(cluster = getCluster()) {
  const data = await loadJson(`/current/${cluster}/validators.json`);
  hideNames(data?.records);
  dropOldIbrl(data?.records);
  markAverage(data?.records);
  readVotes(data?.records);
  return useMetro(data);
}

/** The same validators out of cards.json: enough for a page that needs their names, places, stake and software, and seven times lighter. more = only when the file has the columns of the homepage too. */
export async function fetchLight(cluster = getCluster(), more = false) {
  const file = await loadJson(`/current/${cluster}/cards.json`).catch(() => null);
  if (!file?.rows || (more && !hasMore(file))) return null;
  const records = readCards(file).map(asRecord);
  markAverage(records); readVotes(records);
  return useMetro({ timestamp: file.meta?.timestamp, epoch: file.meta?.epoch, records });
}

// Cached fetch with TTL — used for cross-cluster mainnet lookup on testnet
export async function fetchValidatorsCached(cluster, ttlMs = 60000) {
  const key = `validators:${cluster}`;
  const now = Date.now();
  const cached = _cache.get(key);
  if (cached && (now - cached.t) < ttlMs) return cached.data;
  const data = await fetchValidators(cluster);
  _cache.set(key, { data, t: now });
  return data;
}

/** Every NTP name of Jito leads to the same few time servers: each of them counts once. */
function onceEach(data) {
  const seen = new Set();
  if (Array.isArray(data?.records)) data.records = data.records.filter(r => r.role !== 'jito-ntp' || (!seen.has(r.ip_address) && seen.add(r.ip_address)));
  return data;
}
export async function fetchInfrastructure(cluster = getCluster()) {
  return onceEach(useMetro(await loadJson(`/current/${cluster}/infrastructure.json`)));
}

export async function fetchValidatorHistory(identity, cluster = getCluster()) {
  return loadJson(`/history/${cluster}/${identity}.json`);
}
// ============================================================================
// Phase 2 utilities — validators list/detail, datacenters list/detail
// All client-side, no backend dependency. Will be replaced by backend-derived
// views (validators/{cluster}/{vote_account}.json + datacenters.json) in v2.
// ============================================================================

/** Lamports → SOL with k/M/B suffix. 1 SOL = 1e9 lamports. */
export function fmtStakeShort(lamports) {
  if (lamports == null) return '—';
  const sol = lamports / 1e9;
  if (sol >= 1e9) return (sol / 1e9).toFixed(2) + 'B';
  if (sol >= 1e6) return (sol / 1e6).toFixed(1) + 'M';
  if (sol >= 1e3) return (sol / 1e3).toFixed(1) + 'k';
  if (sol >= 1)   return sol.toFixed(0);
  return sol.toFixed(2);
}

/**
 * Concentration risk level by stake percentage.
 * Multi-level: bad (≥25%), warn (15-25%), caution (5-15%), good (<5%).
 */
export function concentrationLevel(stakePct) {
  if (stakePct == null) return 'neutral';
  if (stakePct >= 25) return 'bad';
  if (stakePct >= 15) return 'warn';
  if (stakePct >= 5)  return 'caution';
  return 'good';
}

/** Apply URL query filters to validator records. Pure function. */
export function filterValidators(records, params) {
  if (!Array.isArray(records)) return [];
  let out = records.filter(isValidatorRecord);

  // List params (comma separated) combine as OR inside the key; different keys are AND.
  // A value with a "!" prefix excludes instead of including (client=Jito,!Agave).
  const list = (key) => (params.get(key) || '').split(',').map(v => v.trim()).filter(Boolean);
  const apply = (key, accessor, opts) => { const vals = list(key); if (vals.length) out = applyListFilter(out, vals, accessor, opts); };
  apply('continent', r => r.geolocation?.continent_code);

  apply('country', r => r.geolocation?.country_code);

  apply('asn', r => r.geolocation?.asn);

  // links from before the metros may still name a suburb or a district
  apply('city', r => (r.geolocation?.city_exact ? [r.geolocation.city, r.geolocation.city_exact] : r.geolocation?.city));

  // provider = the company the node is rented from (analyzer v3.11.1, R11.2); older
  // records fall back to the canonical ASN name, the same key providerOf() produces.
  apply('provider', r => providerOf(r));

  // client / version apply to gossip-visible records only: nodes outside gossip carry
  // placeholder values ("Unknown" / "unknown") that are not real observations.
  { const vals = list('client'); if (vals.length) { const { inc } = splitFilterValues(vals); if (inc.length) out = out.filter(isInGossip); out = applyListFilter(out, vals, r => clientLabel(r)); } }

  { const vals = list('version'); if (vals.length) { const { inc } = splitFilterValues(vals); if (inc.length) out = out.filter(isInGossip); out = applyListFilter(out, vals, r => r.version); } }

  // single-value keys: "!value" negates the predicate (dz=!connected = not on DoubleZero)
  const single = (key, preds) => {
    const raw = params.get(key);
    if (!raw) return;
    const neg = raw.startsWith('!');
    const val = neg ? raw.slice(1) : raw;
    const pred = preds[val];
    if (!pred) return;
    out = out.filter(r => (neg ? !pred(r) : pred(r)));
  };
  single('gossip', { no: r => !isInGossip(r), yes: r => isInGossip(r) });
  single('dz', { connected: r => !!r.dz_connected, multicast: r => !!r.dz_multicast_publisher, unicast: r => r.dz_connected && !r.dz_multicast_publisher, no: r => !r.dz_connected });
  single('bam', { true: r => !!r.bam_node, false: r => !r.bam_node });
  single('rakurai', { true: r => !!r.is_rakurai });
  // sfdp is a list: Approved,Retired,... (any of the selected states)
  apply('sfdp', r => r.sfdp_state);
  single('delinquent', { true: r => !!r.delinquent, false: r => !r.delinquent });
  single('admitted', { no: notAdmitted });
  single('superminority', { true: r => !!r.is_superminority });
  // for the network: no failed check; less shared risk than the average
  single('checks', { passed: r => r.checks?.failed === 0 });
  single('risk', { low: r => lowersRisk(r) });
  // for delegators: takes nothing, no outage in 90 days, never raised its commission
  single('fees', { none: takesNothing });
  single('outages', { none: noOutage });
  single('raised', { never: neverRaised });
  // the commission has gone up, and the rewards of a coming epoch are the first to pay it
  single('ahead', { up: raisesAhead });
  // the next scoring of the Jito pool would take the place away
  single('jito', { loses: r => jitoVerdict(r) === 'loses' });
  // those with a star, a list kept in the browser; vote=<account>,<account> names them in a link
  single('following', { yes: r => isFollowed(r.vote_account) });
  apply('vote', r => r.vote_account);
  // pool is a list over the performance pools a validator holds a place in (pool=jito,!xshin).
  // A validator can be in several pools at once, so several included pools narrow the list
  // to those with a place in every one of them (the other list keys hold one value per record).
  apply('pool', r => poolIdsOf(r), { all: true });
  // stake, commission, age and other numbers: key=from..to
  out = filterRanges(out, params);

  const q = (params.get('q') || '').trim().toLowerCase();
  if (q) {
    out = out.filter(r =>
      (r.name || '').toLowerCase().includes(q) ||
      (r.identity_pubkey || '').toLowerCase().includes(q) ||
      (r.vote_account || '').toLowerCase().includes(q)
    );
  }

  return out;
}

/**
 * Apply sort to validators. Null metrics sink to the bottom in both directions. Equal ones
 * stand as in the default table, best for the network first (compareForNetwork), so grouping
 * sorts (client, version, SFDP, delinquent) read as that table, grouped. Snapshots without
 * these figures fall back to IBRL, then the shorter average slot, then larger stake. The
 * identity comes last, so the order is stable between renders. There is no rank by vote
 * credits: under Alpenglow credits are stake-weighted rewards.
 */
export function sortValidators(records, sort = 'stake', dir = 'desc') {
  const out = [...records];
  const m = dir === 'asc' ? 1 : -1;
  const byId = (a, b) => ((a.identity_pubkey || '') < (b.identity_pubkey || '') ? -1 : 1);
  const valued = hasNetworkValue(out);
  if (sort === 'network') return out.sort((a, b) => (m * compareForNetwork(a, b)) || byId(a, b));
  const NULL_LO = -Infinity;
  const NULL_HI = Infinity;
  const nullSink = () => (dir === 'asc' ? NULL_HI : NULL_LO);
  const stakeOf = r => r.activated_stake_lamports || 0;
  const accessor = {
    stake: stakeOf,
    name: r => (r.name || '').toLowerCase(),
    city: r => (r.geolocation?.city || '').toLowerCase(),
    skip: r => r.skip_rate ?? nullSink(),
    missed: r => missedPct(r) ?? nullSink(),
    credits: r => r.epoch_credits ?? nullSink(),
    slot: r => r.slot_duration_median ?? nullSink(),
    vlat: r => r.mean_vote_latency ?? r.median_vote_latency ?? nullSink(),
    votes: r => r.vote_credits_ratio_prev ?? nullSink(),
    ibrl: r => r.ibrl?.ibrl_score ?? nullSink(),
    risk: r => riskOf(r) ?? nullSink(),
    online: r => onlineOf(r) ?? nullSink(),
    // validator age in epochs; records without an age method sink like other nulls
    age: r => (r.age_method != null && r.age_epochs != null ? r.age_epochs : nullSink()),
    commission: r => r.commission ?? -1,
    country: r => r.geolocation?.country_code || '',
    asn: r => r.geolocation?.asn || '',
    client: r => (isInGossip(r) ? clientLabel(r).toLowerCase() : '') || (dir === 'asc' ? '\uffff' : ''),
    version: r => (isInGossip(r) ? versionSortKey(r.version) : '') || (dir === 'desc' ? '' : '\uffff'),
    // SFDP: Approved first when asc; other states, then none
    sfdp: r => (r.sfdp_state === 'Approved' ? 0 : r.sfdp_state ? 1 : 2),
    // Delinquent first when desc
    delinquent: r => (r.delinquent ? 1 : 0),
    // rank in a performance pool (1 = best); validators the pool does not rank sink like nulls
  }[sort] || (poolById(sort) ? (r => poolRankById(r, sort) ?? nullSink()) : stakeOf);
  const ibrlOf = r => r.ibrl?.ibrl_score ?? null;
  // a score from a handful of leader windows does not outrank the same score from hundreds
  const slotOf = r => (r.ibrl?.avg_slot_time_ms ?? 1e6) + (r.ibrl?.low_sample ? 1000 : 0);
  out.sort((a, b) => {
    const va = accessor(a), vb = accessor(b);
    if (va < vb) return -1 * m;
    if (va > vb) return 1 * m;
    if (valued) return compareForNetwork(a, b) || byId(a, b);
    if (sort !== 'ibrl') {
      const ia = ibrlOf(a), ib = ibrlOf(b);
      if (ia !== ib) { if (ia == null) return 1; if (ib == null) return -1; return ib - ia; }
    }
    if (slotOf(a) !== slotOf(b)) return slotOf(a) - slotOf(b);
    const sa = stakeOf(a), sb = stakeOf(b);
    if (sa !== sb) return sb - sa;
    return byId(a, b);
  });
  return out;
}

/**
 * Provider key of a record: geolocation.provider (v3.11.1), else the canonical ASN
 * name, else the ASN number. Records without geolocation (outside gossip) give null.
 */
export function providerOf(r) {
  const g = r?.geolocation;
  if (!g) return null;
  return g.provider || g.asn_name || g.asn || null;
}

/**
 * Group validator records by provider (R11.2). Each entry lists the ASNs behind the
 * provider so the UI can show them on expand, and names its most common ASN for the
 * logo lookup (assets/dc/AS{n}.png, one file per ASN).
 * Returns entries sorted by stake desc:
 * { provider, count, delinquent, stake_lamports, stake_pct, asns: [{asn, name, count}], primary_asn }.
 */
export function aggregateByProvider(records) {
  const vals = (records || []).filter(isValidatorRecord);
  const totalStake = vals.reduce((s, r) => s + (r.activated_stake_lamports || 0), 0);
  const map = new Map();
  for (const r of vals) {
    const key = providerOf(r) || 'unknown';
    if (!map.has(key)) map.set(key, { provider: key, count: 0, delinquent: 0, stake_lamports: 0, stake_pct: 0, _asns: new Map() });
    const e = map.get(key);
    e.count++;
    if (r.delinquent) e.delinquent++;
    e.stake_lamports += r.activated_stake_lamports || 0;
    const asn = r.geolocation?.asn;
    if (asn) {
      const a = e._asns.get(asn) || { asn, name: r.geolocation.asn_name || asn, count: 0 };
      a.count++;
      e._asns.set(asn, a);
    }
  }
  const out = [...map.values()].map(e => {
    e.asns = [...e._asns.values()].sort((a, b) => b.count - a.count);
    e.primary_asn = e.asns.length ? e.asns[0].asn : null;
    e.stake_pct = totalStake > 0 ? (e.stake_lamports / totalStake) * 100 : 0;
    delete e._asns;
    return e;
  });
  out.sort((a, b) => b.stake_lamports - a.stake_lamports || b.count - a.count);
  return out;
}

/**
 * Group validator records by ASN number. Raw asn_name differs between geo providers
 * for the same ASN (DB-IP "TERASWITCH" vs ipinfo "TeraSwitch Networks Inc."), so the
 * label is the most frequent raw name for that ASN; ties prefer the DB-IP variant.
 * Records without geolocation are grouped under asn 'unknown'.
 * Returns entries sorted by stake desc: { asn, name, count, delinquent, stake_lamports, stake_pct }.
 */
export function aggregateByAsn(records) {
  const vals = (records || []).filter(isValidatorRecord);
  const totalStake = vals.reduce((s, r) => s + (r.activated_stake_lamports || 0), 0);
  const map = new Map();
  for (const r of vals) {
    const geo = r.geolocation || null;
    const asn = geo?.asn || 'unknown';
    if (!map.has(asn)) {
      map.set(asn, { asn, name: null, count: 0, delinquent: 0, stake_lamports: 0, stake_pct: 0, _names: new Map() });
    }
    const e = map.get(asn);
    e.count++;
    if (r.delinquent) e.delinquent++;
    e.stake_lamports += r.activated_stake_lamports || 0;
    const rawName = geo?.asn_name;
    if (rawName) {
      const n = e._names.get(rawName) || { count: 0, dbip: 0 };
      n.count++;
      if (geo.primary_source === 'dbip') n.dbip++;
      e._names.set(rawName, n);
    }
  }
  const out = [...map.values()].map(e => {
    let best = null;
    for (const [name, n] of e._names) {
      if (!best || n.count > best.n.count || (n.count === best.n.count && n.dbip > best.n.dbip)) best = { name, n };
    }
    e.name = best ? best.name : (e.asn === 'unknown' ? 'Unknown ASN' : e.asn);
    e.stake_pct = totalStake > 0 ? (e.stake_lamports / totalStake) * 100 : 0;
    delete e._names;
    return e;
  });
  out.sort((a, b) => b.stake_lamports - a.stake_lamports || b.count - a.count);
  return out;
}

/**
 * Provider metadata from metrics.providers (analyzer v3.12, dc_overrides v2):
 * { asns: [..], tags: [..], website, incidents, logo: "assets/dc/AS20326.png" | null }.
 * Returns null on older snapshots. Logo paths are relative to the data origin.
 */
export const DATA_ORIGIN = 'https://data.sonda.network';

// Registry lookup: exact name, then case-insensitive name, then an entry whose asns list
// contains the given ASN (a provider seen under a slightly different name on one cluster).
export function providerMeta(summary, name, asn = null) {
  const m = summary?.metrics?.providers;
  if (!m || typeof m !== 'object') return null;
  if (name && m[name]) return m[name];
  if (name) {
    const lower = String(name).toLowerCase();
    for (const [k, v] of Object.entries(m)) if (k.toLowerCase() === lower) return v;
  }
  if (asn) {
    const want = String(asn).replace(/^AS/i, '');
    for (const v of Object.values(m)) if (Array.isArray(v?.asns) && v.asns.some(a => String(a).replace(/^AS/i, '') === want)) return v;
  }
  return null;
}

// Logo lookup chain: providers[name].logo (v3.12) -> the provider's first registry ASN
// (providers[name].asns) -> the most common ASN of its validators on this cluster. The
// registry ASN comes before the cluster ASN so a provider seen on a different ASN on
// testnet (Monogon, backend 2026-09-24) still finds assets/dc/AS<registry>.png.
export function providerLogoUrl(summary, name, fallbackAsn) {
  const meta = providerMeta(summary, name, fallbackAsn);
  if (meta && meta.logo) return `${DATA_ORIGIN}/${String(meta.logo).replace(/^\/+/, '')}`;
  if (meta && meta.logo === null) return '';   // v3.18.1: the backend knows that there is no file
  const regAsn = Array.isArray(meta?.asns) && meta.asns.length ? String(meta.asns[0]).replace(/^(?!AS)/, 'AS') : null;
  const asn = regAsn || fallbackAsn;
  return asn ? `${DATA_ORIGIN}/assets/dc/${asn}.png` : '';
}

// Provider tags (F-E, pack 2026-09-12). No tag = a regular hosting provider, not labelled.
export const PROVIDER_TAG_TEXT = {
  'isp': 'Internet provider: validators here run on a home or office connection, not in a datacenter.',
  'transit': 'Transit network: it owns the addresses but rents out no servers, so the datacenter is not known.',
  'private': 'The network of the validator operator itself.',
  'solana-focused': 'A hosting provider made for Solana.',
  'DZ-partner': 'A partner of DoubleZero.',
  'banned': 'SFDP does not delegate to validators here.',
};

/** The same tags as a few words for a row or a badge. */
export const PROVIDER_TAG_NAME = { isp: 'Internet provider', transit: 'Transit network', private: 'Own network', 'solana-focused': 'Solana hosting', 'DZ-partner': 'DoubleZero partner', banned: 'Banned for SFDP' };
export const tagName = (tag) => PROVIDER_TAG_NAME[tag] || String(tag);
export const tagTip = (tag) => (PROVIDER_TAG_TEXT[tag] || String(tag)).replace(/\.$/, '');

export function providerTagsText(summary, name) {
  const meta = providerMeta(summary, name);
  const tags = Array.isArray(meta?.tags) ? meta.tags : [];
  return tags.map(t => PROVIDER_TAG_TEXT[t] ? tagTip(t) : String(t));
}
