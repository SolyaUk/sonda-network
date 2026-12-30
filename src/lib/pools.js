/**
 * Performance pool ranks (analyzer v3.13 step 3, mainnet only): the stake pools that pick
 * validators by performance or by decentralization. A validator record carries
 * pool_ranks: { jito, shinobi, solstrategies, jpool_perf, jagpool } with only the pools where it is
 * ranked or holds pool stake; {} when nowhere; null outside mainnet and when the backend's
 * pool cache is unavailable. network_summary.json carries metrics.pools with the totals.
 *
 * Rank 1 is the best in every pool. "Has a place" means the pool pays for the validator by
 * its own selection right now: Jito `in_set` (before analyzer 3.18.0 `eligible` and ranked
 * inside the steward's number of places), xSHIN `status` staked or joining, SOL Strategies `has_stake`, JPool
 * `has_perf_stake`, JagPool (analyzer 3.18.1) a stake target above zero. JagPool ranks in two
 * regions only and ranks each of them apart.
 *
 * Everything here is driven by the data: no pool_ranks on the records means no pool UI.
 */
import { JAG_GROUPS, JAG_PARTS } from './jagpool.js';
import { fmt, plural } from './formatters.js';
import { esc, EXT_ICON } from './ui.js';
import { jitoVerdict, outlookLine } from './jito-outlook.js';
import { shinobiReasons as shinobiReasonText } from './pool-reasons.js';

/** One switch for every pool element on the site (chips, sort, filter, validator card, penalty). */
export const POOLS_ENABLED = true;

// key = field in pool_ranks; id = value in URLs (pool=..., sort=...), letters only;
// kind = the short note next to the name on a validator page tile: it shares one line with the
// name and the external-link mark, so it stays short (full carries the whole wording);
// member / out = status of one validator, many = the same for a count of validators;
// bare = the mark has a shape of its own and wants no circle around it
export const POOLS = [
  { key: 'jito', id: 'jito', name: 'Jito', kind: 'JitoSOL steward', full: 'Jito (JitoSOL steward)', url: 'https://www.jito.network/stakenet/steward/', wide: true, member: 'has a place', out: 'not eligible', many: 'with a place' },
  { key: 'shinobi', id: 'xshin', name: 'xSHIN', kind: 'Frontier Pool', full: 'xSHIN (Shinobi Frontier Pool)', url: 'https://xshin.fi/', logo: 'xshin.png', member: 'in the pool', out: 'not in the pool', many: 'with a place' },
  { key: 'solstrategies', id: 'solstrategies', name: 'SOL Strategies', kind: 'StakeWiz', full: 'SOL Strategies (StakeWiz score)', url: 'https://stakewiz.com/', logo: 'solstrategies.png', member: 'has pool stake', out: 'no pool stake', many: 'with pool stake' },
  { key: 'jpool_perf', id: 'jpool', name: 'JPool', kind: 'performance rank', full: 'JPool performance', url: 'https://jpool.one/', logo: 'jpool.svg', bare: true, member: 'performance stake', out: 'no performance stake', many: 'with performance stake' },
  { key: 'jagpool', id: 'jagpool', name: 'JagPool', kind: 'APAC and LATAM', full: 'JagPool (Asia-Pacific and Latin America)', url: 'https://www.jagpool.xyz/', logo: 'jagpool.png', member: 'gets stake', out: 'no stake planned', many: 'with stake' },
];
const BY_ID = new Map(POOLS.map(p => [p.id, p]));
export function poolById(id) { return BY_ID.get(id) || null; }

export function poolEntry(r, key) {
  const p = r?.pool_ranks;
  return p && typeof p === 'object' ? (p[key] || null) : null;
}

/**
 * What xSHIN does with a validator now (pool_ranks.shinobi.status, analyzer 3.13.6). The
 * pool's own file also lists validators it is taking stake away from, so `in_pool` alone
 * would count them as members. place = the pool has a stake target for the validator.
 */
const SHINOBI_STATUS = {
  staked: { place: true, text: 'staked' },
  joining: { place: true, text: 'joining, stake on the way' },
  leaving: { place: false, text: 'leaving, stake is being withdrawn' },
  eligible: { place: false, text: 'eligible, no place' },
  not_eligible: { place: false, text: 'not eligible' },
};
const shinobiStatus = (e) => SHINOBI_STATUS[e?.status] || null;

// Number of places the Jito steward pays for (metrics.pools, set by fetchSummary). Eligible
// validators are ranked ahead of the rest, so an eligible rank beyond it holds no place.
let jitoPlaces = null;
export function setPoolPlaces(summary) {
  const n = summary?.metrics?.pools?.pools?.jito?.places;
  if (typeof n === 'number' && n > 0) jitoPlaces = n;
}

export function inPool(r, key) {
  const e = poolEntry(r, key);
  if (!e) return false;
  if (key === 'jito' && typeof e.in_set === 'boolean') return e.in_set;
  if (key === 'jito') return e.eligible === true && (jitoPlaces == null || (typeof e.rank === 'number' && e.rank <= jitoPlaces));
  if (key === 'shinobi') return shinobiStatus(e) ? shinobiStatus(e).place : e.in_pool === true;
  if (key === 'jpool_perf') return e.has_perf_stake === true && !(e.perf_stake_sol <= 0);   // a zero is stake for something else
  if (key === 'jagpool' && typeof e.target_sol === 'number') return e.target_sol > 0;
  return e.has_stake === true;
}
/** The pool is taking its stake away from this validator: no place any more, but still a chip. */
const isLeaving = (e, key) => (key === 'shinobi' && e?.status === 'leaving') || (key === 'jagpool' && e?.has_stake === true && e.target_sol === 0);

/** Ids of the pools the validator holds a place in (accessor for the pool= filter). */
export function poolIdsOf(r) {
  if (!POOLS_ENABLED) return [];
  return POOLS.filter(p => inPool(r, p.key)).map(p => p.id);
}

/** { jito: true, xshin: false }: only the pools that have the validator in their figures; null without any. */
export function poolsOf(r) {
  const known = POOLS_ENABLED && r.pool_ranks ? POOLS.filter(p => poolEntry(r, p.key)) : [];
  return known.length ? Object.fromEntries(known.map(p => [p.id, inPool(r, p.key)])) : null;
}

/** The rank by which a pool chooses: SOL Strategies goes by the average of 30 days (rank_30d since analyzer 3.41), the others by the figure of now. */
const rankOf = (e) => (typeof e?.rank_30d === 'number' ? e.rank_30d : typeof e?.rank === 'number' ? e.rank : null);
/** Rank in a pool by pool id, or null: the sort accessor. */
export function poolRankById(r, id) {
  const p = BY_ID.get(id);
  return p ? rankOf(poolEntry(r, p.key)) : null;
}

/**
 * Which pools the cluster's records have: { pools: bool, pool_<id>: bool }. Merged into
 * tableAvailability(), so sort items and chips appear only where the data exists.
 */
export function poolAvailability(records) {
  const out = { pools: false };
  for (const p of POOLS) out[`pool_${p.id}`] = false;
  if (!POOLS_ENABLED) return out;
  for (const r of records || []) {
    const pr = r?.pool_ranks;
    if (!pr || typeof pr !== 'object') continue;
    for (const p of POOLS) if (pr[p.key]) { out[`pool_${p.id}`] = true; out.pools = true; }
  }
  return out;
}

export function poolMeta(summary, key) {
  return summary?.metrics?.pools?.pools?.[key] || null;
}

/**
 * Stale pool data is dimmed, with the reason in the tooltip. Limits from the backend
 * (2026-10-04): Jito scores once per 10 epochs, so up to 12 epochs behind is normal; xSHIN
 * refreshes several times per epoch (6 hours); StakeWiz every 30 minutes (3 hours); JPool
 * once per epoch (2 epochs). The clock is the snapshot's own timestamp, not the browser's.
 */
const HOUR = 3600 * 1000;
export function poolStaleReason(key, summary, entry = null) {
  const block = summary?.metrics?.pools;
  const meta = block?.pools?.[key] || null;
  if (meta?.error) return 'The pool source failed on the last run: these are the numbers of the last good one';
  if (block?.stale) return 'Pool data in this snapshot is more than 4 hours old';
  const source = key === 'jagpool' ? summary?.metrics?.sources?.jagpool : null;   // it names no epoch: judged by its last change
  if (source?.stale) return `The pool has published nothing new for more than ${plural(source.max_days || 7, 'day')}`;
  const epoch = summary?.epoch;
  const srcEpoch = meta?.source_epoch ?? entry?.source_epoch;
  const updated = Date.parse(meta?.updated ?? entry?.updated ?? '');
  const now = Date.parse(summary?.timestamp ?? '');
  const behind = epoch != null && srcEpoch != null ? epoch - srcEpoch : null;
  const hours = Number.isFinite(updated) && Number.isFinite(now) ? (now - updated) / HOUR : null;
  if (key === 'jito' && behind != null && behind > 12) return `Scored ${behind} epochs ago`;
  if (key === 'jpool_perf' && behind != null && behind > 2) return `Ranked ${behind} epochs ago`;
  if (key === 'shinobi' && hours != null && hours > 6) return `Pool data is ${Math.round(hours)} hours old`;
  if (key === 'solstrategies' && hours != null && hours > 6) return `Pool data is ${Math.round(hours)} hours old`;
  return null;
}

// Jito steward binary criteria (jito.network/docs/stakenet/jito-steward): one failed
// criterion zeroes the score. Limits are set by governance, so the texts carry no numbers.
const JITO_FAILED = {
  delinquency: 'low vote credits in a recent epoch',
  commission: 'commission above the limit',
  historical_commission: 'commission was above the limit in the past',
  mev_commission: 'MEV commission above the limit',
  blacklisted: 'blacklisted by Jito governance',
  superminority: 'in the superminority',
  running_bam: 'not enough BAM connection',
  merkle_root_upload_authority: 'MEV upload authority is not TipRouter',
  priority_fee_commission: 'priority fee commission above the limit',
  priority_fee_merkle_root_upload_authority: 'priority fee upload authority is not TipRouter',
};
export function jitoFailedText(codes) {
  return (Array.isArray(codes) ? codes : []).map(c => JITO_FAILED[c] || String(c).replace(/_/g, ' '));
}


const solText = (v) => `${fmt(Math.round(v || 0))} SOL`;

/** An xSHIN score (a share of 1) as a percent: 0.760797 is 76.08%. */
export function fmtScorePct(v) {
  if (typeof v !== 'number' || Number.isNaN(v)) return '';
  return v >= 0 && v <= 1.0001 ? `${(v * 100).toFixed(2)}%` : v.toFixed(2);
}

/**
 * Everything the site says about one validator in one pool:
 * { pool, entry, rank, total, member, leaving, stakeSol, status, reasons[], why, facts[],
 *   poolFacts[], penalty, penaltyParts[], stale }, or null when the record has no entry.
 * facts are the validator's own numbers in the pool: { label, value, note?, tone?, parts? };
 * why explains a missing place when the pool lists no reason; poolFacts are plain sentences
 * about the pool itself.
 */
export function poolInfo(r, pool, summary) {
  const e = poolEntry(r, pool.key);
  if (!e) return null;
  const meta = poolMeta(summary, pool.key) || {};
  const member = inPool(r, pool.key);
  const rank = rankOf(e);
  // A pool's own list can hold validators that are no longer in the cluster (StakeWiz ranks
  // about 1,200 with under 700 of them here): "rank 5 of 1,215" then reads as a wrong count
  // of validators. The total is given only while it stays close to the number matched here.
  const total = pool.key === 'jagpool' ? e.region_validators ?? null : meta.total_ranked != null && (meta.matched == null || meta.total_ranked <= meta.matched * 1.25) ? meta.total_ranked : null;
  const region = pool.key === 'jagpool' ? e.region || '' : '', area = region ? ` in ${region}` : '';   // a rank within a region
  const stakeSol = typeof e.stake_sol === 'number' ? e.stake_sol : 0;
  const reasons = [];
  const facts = [];
  const poolFacts = [], wide = [];   // wide: only for the tooltip, the tile has no room for it
  let status = member ? pool.member : pool.out;
  let why = '';
  if (pool.key === 'jito') {
    if (e.eligible == null) status = 'not ranked';
    else if (e.eligible && !member) {
      status = 'eligible, no place';
      if (meta.places != null) why = `Ranked outside the ${fmt(meta.places)} places`;
    } else if (!e.eligible) reasons.push(...jitoFailedText(e.failed));
    if (typeof e.in_set === 'boolean' && meta.places != null) poolFacts.push(`${fmt(meta.places)} validators have a place now${meta.steward?.next_places && meta.steward.next_places !== meta.places ? `, ${fmt(meta.steward.next_places)} from epoch ${meta.steward.next_cycle_epoch}` : ''}`);
    else if (meta.eligible != null) poolFacts.push(`${fmt(meta.eligible)} validators eligible${meta.places != null ? `, ${fmt(meta.places)} places` : ''}`);
    if (meta.source_epoch != null) poolFacts.push(`Scored in epoch ${meta.source_epoch}${meta.steward?.epoch_credits_range ? ` by the ${meta.steward.epoch_credits_range} epochs before it` : ''}`);
  } else if (pool.key === 'shinobi') {
    const st = shinobiStatus(e);
    if (st) status = st.text;
    if (!member) reasons.push(...shinobiReasonText(e.noneligibility));
    // Two different figures: the rank counts every validator, the rejected ones too, and says
    // how good the location is; the place among the eligible says how close a seat is.
    if (typeof e.rank_eligible === 'number') facts.push({ label: 'Among eligible', value: `#${fmt(e.rank_eligible)}${meta.total_eligible != null ? ` of ${fmt(meta.total_eligible)}` : ''}` });
    if (typeof e.score === 'number') {
      const cut = typeof meta.cutoff_score === 'number' ? meta.cutoff_score : null;
      const enough = cut != null ? e.score >= cut : null;
      facts.push({ label: 'Location score', value: fmtScorePct(e.score), note: cut == null ? '' : `${enough ? 'above' : 'below'} the cutoff, ${fmtScorePct(cut)}`, tone: cut == null || e.status === 'not_eligible' ? '' : (enough ? 'good' : 'bad') });
      // a score high enough, no place and no reason given: the pool caps places per provider
      // and per location, which its file does not repeat for every validator
      if (e.status === 'eligible' && enough) why = 'The pool limits places per provider and per location';
    }
    if (e.status === 'joining' && e.target_sol > 0) facts.push({ label: 'Planned stake', value: solText(e.target_sol) });
    if (meta.places != null) poolFacts.push(`${fmt(meta.places)} places`);
    if (meta.ranked_by && Object.keys(meta.ranked_by).join() === 'frontier') poolFacts.push('Ranked only by distance from the rest of the stake, as it is now');
  } else if (pool.key === 'solstrategies') {
    const last = typeof meta.cutoff_score === 'number' ? meta.cutoff_score : null;   // the average of the last one with a share
    if (typeof e.score_30d === 'number') facts.push({ label: 'Average of 30 days', value: e.score_30d.toFixed(2), note: last == null ? '' : `the last share goes at ${last.toFixed(2)}`, tone: last == null ? '' : e.score_30d >= last ? 'good' : 'bad' });
    if (typeof e.score === 'number') facts.push({ label: 'StakeWiz score now', value: e.score.toFixed(2) });
    // the average of 30 days: its own rules, read on 29 December 2026
    poolFacts.push(meta.places != null ? `${fmt(meta.places)} have stake, 30-day average` : 'The pool takes the average of 30 days');
  } else if (pool.key === 'jpool_perf') {
    if (typeof e.perf_stake_sol === 'number' && e.perf_stake_sol > 0) facts.push({ label: 'For performance', value: solText(e.perf_stake_sol) });
    if (e.rank != null) poolFacts.push('Ranked by expected yield, anew every epoch');
    if (meta.places != null) poolFacts.push(`${fmt(meta.places)} validators receive performance stake`);
  } else if (pool.key === 'jagpool') {
    if (isLeaving(e, pool.key)) status = 'leaving, stake is being withdrawn';
    if (typeof e.score === 'number') { facts.push({ label: 'Performance score', value: e.score.toFixed(2) }); poolFacts.push('Counts the last 15 epochs'); }
    if (e.target_sol > 0) facts.push({ label: 'Planned stake', value: solText(e.target_sol), parts: Object.entries(e.parts || {}).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => [JAG_PARTS[k]?.[1] || k.replace(/_/g, ' '), solText(v)]) });
    const regions = Object.entries(meta.regions || {}).filter(([, n]) => n > 0).map(([k, n]) => `${JAG_GROUPS[k] || k} (${fmt(n)})`);
    if (regions.length) wide.push(`Ranked in ${regions.length > 1 ? 'two groups' : 'one group'}: ${regions.join(' and ')}`);
  }
  // where the rank stands among the places that get stake; xSHIN gives them to the eligible only
  const at = pool.key === 'shinobi' ? (e.rank_eligible ?? null) : rank, of = pool.key === 'shinobi' ? meta.total_eligible : total, places = pool.key === 'jagpool' ? of : meta.places;
  const scale = at != null && of > 1 && places > 0 && at <= of ? { at, of, places: Math.min(places, of) } : null;
  // the StakeWiz location penalty travels on the SOL Strategies entry
  const penalty = pool.key === 'solstrategies' && typeof e.location_penalty === 'number' ? e.location_penalty : null;
  return { pool, entry: e, rank, total, region, area, scale, member, leaving: isLeaving(e, pool.key), losing: pool.key === 'jito' && jitoVerdict(r) === 'loses', outlook: pool.key === 'jito' ? outlookLine(r, summary) : '', stakeSol, status, reasons, why, facts, poolFacts, wide, penalty, penaltyParts: penalty != null ? penaltyParts(e) : [], stale: poolStaleReason(pool.key, summary, e) };
}

const capFirst = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

/** StakeWiz location penalty: 0 is no penalty, negative is points taken off the StakeWiz score. */
export function fmtPenalty(v) {
  if (v == null || Number.isNaN(v)) return '';
  const n = Math.abs(v) < 0.005 ? 0 : v;
  return n === 0 ? '0' : n.toFixed(Math.abs(n) >= 10 ? 1 : 2);
}
export const PENALTY_TIP = 'StakeWiz takes these points off a validator\'s score for stake concentration in its network (ASN), in its city and in the two together. SOL Strategies delegates by that score.';

/** The parts of a location penalty that are not zero: [['network', -0.22], ['city', -0.22]]. */
export function penaltyParts(entry) {
  const c = entry?.components;
  if (!c || typeof c !== 'object') return [];
  return [
    ['network', c.asn_concentration_score],
    ['city', c.city_concentration_score],
    ['both', c.asncity_concentration_score],
    ['TPU address', c.tpu_ip_concentration_score],
  ].filter(([, v]) => typeof v === 'number' && Math.abs(v) >= 0.005);
}

/** The rank as a mark on a line, green up to the last place that gets stake. */
function scaleHtml(s) {
  if (!s) return '';
  const pos = (n) => ((100 * (n - 0.5)) / s.of).toFixed(1), tip = `Number ${fmt(s.at)} of ${fmt(s.of)}\n${s.places < s.of ? `The places with stake end at ${fmt(s.places)}` : 'All of them get stake'}`;
  return `<div class="v-pool-scale" data-tip="${esc(tip)}" role="img" aria-label="${esc(tip.replace('\n', '. '))}"><s style="width:${((100 * s.places) / s.of).toFixed(1)}%"></s><i style="left:clamp(4px, ${pos(s.at)}%, calc(100% - 4px))"></i></div>`;
}

/**
 * One tile of the "Performance pools" card on the validator page: logo and name (a link to
 * the pool's own site, marked as external like every link that leaves SONDA), rank, status
 * and pool stake, then a zone of rows: the pool's reasons, the validator's numbers as
 * "label ... value", and what the pool itself looks like.
 */
export function poolTileHtml(info) {
  const { pool } = info;
  const rank = info.rank != null ? `<b>#${fmt(info.rank)}</b>${info.total != null ? `<span>of ${fmt(info.total)}${esc(info.area)}</span>` : ''}` : '<b>\u2013</b><span>no rank</span>';
  const stake = info.stakeSol >= 0.5 ? `${solText(info.stakeSol)} <small>pool stake</small>` : '<small>no pool stake</small>';
  const kv = (label, value, cls = '', attrs = '') => `<div class="v-pool-kv${cls}"${attrs}><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
  const rows = [];
  for (const t of info.reasons) rows.push(`<div class="v-pool-note is-bad">${esc(capFirst(t))}</div>`);
  if (info.why) rows.push(`<div class="v-pool-note">${esc(info.why)}</div>`);
  for (const f of info.facts) {
    rows.push(kv(f.label, f.value));
    for (const [label, v] of f.parts || []) rows.push(kv(label, v, ' is-sub'));
    if (f.note) rows.push(`<div class="v-pool-note is-right${f.tone ? ` is-${f.tone}` : ''}">${esc(capFirst(f.note))}</div>`);
  }
  if (info.penalty != null) {
    rows.push(kv('Location penalty', fmtPenalty(info.penalty), '', ` data-tip="${esc(PENALTY_TIP)}"`));
    if (info.penaltyParts.length) rows.push(`<div class="v-pool-note is-right">${esc(info.penaltyParts.map(([label, v]) => `${label}\u00a0${fmtPenalty(v)}`).join(', '))}</div>`);
  }
  for (const t of info.poolFacts) rows.push(`<div class="v-pool-note">${esc(t)}</div>`);
  if (info.stale) rows.push(`<div class="v-pool-note is-warn">${esc(info.stale)}</div>`);
  // the logo keeps its colour while the pool stakes here at all (JPool outside the performance
  // pot, a Jito position being unstaked); 1 SOL is the minimum a pool leaves on a stake account
  const state = info.member ? 'is-in' : (info.stakeSol > 1.5 ? 'is-staked' : 'is-out');
  return `<div class="v-pool ${state}${info.leaving ? ' is-leaving' : ''}${info.stale ? ' is-stale' : ''}">
    <div class="v-pool-head"><a class="v-pool-name" href="${pool.url}" target="_blank" rel="noopener" data-tip="Pool website, opens in a new tab">${poolLogoHtml(pool, '', true)}${pool.wide ? '' : esc(pool.name)}${EXT_ICON}</a><span class="v-pool-kind" data-tip-ellipsis>${esc(pool.kind)}</span></div>
    <div class="v-pool-rank">${rank}</div>
    ${scaleHtml(info.scale)}
    <span class="v-pool-pill">${esc(info.status)}</span>
    <div class="v-pool-stake">${stake}</div>
    ${rows.length ? `<div class="v-pool-rows">${rows.join('')}</div>` : ''}
  </div>`;
}

/**
 * Tooltip of a pool chip: one fact per line, for an anchor with data-tip-rich. A line may
 * open with a tone of the tooltip engine: {head}, {good}, {bad}, {sub}, {dim}, {warn}.
 */
export function poolTip(info) {
  const lines = [`{head}${info.pool.full}`];
  const rankTxt = info.rank != null ? `Rank ${fmt(info.rank)}${info.total != null ? ` of ${fmt(info.total)}${info.area}` : ''}` : 'No rank';
  lines.push(`${info.member ? '{good}' : info.leaving ? '{warn}' : ''}${rankTxt} \u00b7 ${info.status}`);
  for (const t of info.reasons) lines.push(`{bad}${capFirst(t)}`);
  if (info.why) lines.push(`{dim}${info.why}`);
  if (info.outlook) lines.push(info.outlook);
  if (info.stakeSol >= 0.5) lines.push(`Pool stake here: ${solText(info.stakeSol)}`);
  for (const f of info.facts) lines.push(`${f.tone ? `{${f.tone}}` : ''}${f.label}: ${f.value}${f.note ? ` \u00b7 ${f.note}` : ''}`, ...(f.parts || []).map(([label, v]) => `{sub}${label}: ${v}`));
  if (info.penalty != null) {
    lines.push(`Location penalty: ${fmtPenalty(info.penalty)}`);
    for (const [label, v] of info.penaltyParts) lines.push(`{sub}${label}: ${fmtPenalty(v)}`);
  }
  for (const t of [...info.poolFacts, ...info.wide]) lines.push(`{dim}${t}`);
  if (info.stale) lines.push(`{warn}${info.stale}`);
  return lines.join('\n');
}

/** Pool logo: a round mark, or the Jito wordmark in its dark-theme and light-theme versions. */
// named: the name stands next to the logo, so the picture says nothing new to a screen reader
export function poolLogoHtml(pool, cls = '', named = false) {
  if (pool.wide) {
    return `<span class="plogo plogo-wide ${cls}"><img class="plogo-dark" src="/pools/jito-dark.png" alt="${esc(pool.name)}" width="182" height="72" loading="lazy"><img class="plogo-light" src="/pools/jito-light.png" alt="${esc(pool.name)}" width="182" height="72" loading="lazy"></span>`;
  }
  return `<span class="plogo ${cls}"><img src="/pools/${pool.logo}" alt="${named ? '' : esc(pool.name)}" width="96" height="96" loading="lazy"></span>`;
}

/** The mark of a pool for a place as small as an icon; of the wordmark of Jito the first letter fits. */
export function poolMark(id) {
  const pool = poolById(id);
  if (!pool) return '';
  const img = (file, cls = '') => `<img${cls} src="/pools/${file}" alt="" width="16" height="16" loading="lazy">`;
  return `<span class="pool-mark${pool.wide ? ' is-word' : ''}">${pool.wide ? img('jito-dark.png', ' class="plogo-dark"') + img('jito-light.png', ' class="plogo-light"') : img(pool.logo)}</span>`;
}

function chipHtml(info, extra = '') {
  const cls = `vpool${info.member ? (info.losing ? ' is-leaving' : '') : info.leaving ? ' is-leaving' : ' is-out'}${info.stale ? ' is-stale' : ''}${extra}`;
  return `<span class="${cls}" data-tip="${esc(poolTip(info))}" data-tip-rich>${poolLogoHtml(info.pool)}<b>${info.rank != null ? `#${fmt(info.rank)}` : '\u2013'}</b>${info.region ? `<small>${esc(info.region)}</small>` : ''}</span>`;
}

/**
 * Pool chips of a table row or a mobile card: the pools where the validator holds a place
 * (and xSHIN while it withdraws its stake, marked as leaving), in the fixed pool order. When
 * the list is sorted by a pool rank (ctx.sortKey), that pool's chip goes first and is shown
 * for every ranked validator, dimmed when it has no place.
 */
export function poolChips(r, ctx = {}) {
  if (!POOLS_ENABLED || !ctx.avail?.pools) return '';
  const pr = r?.pool_ranks;
  if (!pr || typeof pr !== 'object') return '';
  const sorted = poolById(ctx.sortKey);
  const out = [];
  if (sorted) {
    const info = poolInfo(r, sorted, ctx.summary);
    if (info && (info.member || info.rank != null)) out.push(chipHtml(info, ' is-sorted'));
  }
  for (const p of POOLS) {
    if (sorted && p.id === sorted.id) continue;
    if (!inPool(r, p.key) && !isLeaving(poolEntry(r, p.key), p.key)) continue;
    const info = poolInfo(r, p, ctx.summary);
    if (info) out.push(chipHtml(info));
  }
  return out.length ? `<span class="vpools">${out.join('')}</span>` : '';
}

/**
 * How many validators of a provider have a place in each pool: chips with the mark of the
 * pool and the number, only pools with somebody in. counts: { <pool id>: n }; losing = how
 * many would lose the place at the next scoring of Jito; the pool the list is sorted by
 * goes first and stays even with a zero.
 */
export function poolCountChips(counts, total, { losing = 0, sortKey = null } = {}) {
  if (!POOLS_ENABLED || !counts) return '';
  return [...POOLS].sort((a, b) => (b.id === sortKey) - (a.id === sortKey)).filter(p => counts[p.id] || p.id === sortKey).map(p => {
    const n = counts[p.id] || 0;
    const tip = `{head}${p.full}\n${fmt(n)} of ${plural(total, 'validator')} here ${p.many}${p.id === 'jito' && losing ? `\n{warn}${n === 1 ? 'It' : `${fmt(losing)} of them`} would lose it at the next scoring` : ''}`;
    return `<span class="vpool${n ? '' : ' is-out'}${p.id === sortKey ? ' is-sorted' : ''}" data-tip="${esc(tip)}" data-tip-rich>${poolLogoHtml(p)}<b>${fmt(n)}</b></span>`;
  }).join('');
}

/** StakeWiz location penalty of a record (0 = none, negative = points off), or null. */
export function locationPenaltyOf(r) {
  if (!POOLS_ENABLED) return null;
  const v = r?.pool_ranks?.solstrategies?.location_penalty;
  return typeof v === 'number' && !Number.isNaN(v) ? v : null;
}

/** Median of a list of penalties (null when the list is empty). */
export function medianPenalty(values) {
  const xs = (values || []).filter(v => typeof v === 'number' && !Number.isNaN(v)).sort((a, b) => a - b);
  if (xs.length === 0) return null;
  const m = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
}

/** Tooltip (rich, see poolTip) of a "median location penalty" figure over n validators. */
export function penaltyTip(value, n) {
  const who = n === 1 ? 'One validator here' : `Median of ${fmt(n)} validators here`;
  return `{head}SOL Strategies location penalty\n${who}: ${fmtPenalty(value)}\n{dim}${PENALTY_TIP}`;
}

/**
 * Badge of a median location penalty (provider row, city card): the SOL Strategies mark,
 * the word and the figure. cls is the performance band class of the figure, if any.
 */
/** The penalty as a fact of a row: the figure over its name. */
export const penaltyFactHtml = (value, n, cls = '') => `<span class="vperf${cls}" data-tip="${esc(penaltyTip(value, n))}" data-tip-rich><b>${fmtPenalty(value)}</b><i>location</i></span>`;
export function penaltyBadgeHtml(value, n, cls = '') {
  if (value == null || Number.isNaN(value)) return '';
  return `<span class="vbadge vbadge-pen${cls}" data-tip="${esc(penaltyTip(value, n))}" data-tip-rich>${poolLogoHtml(BY_ID.get('solstrategies'))}penalty ${fmtPenalty(value)}</span>`;
}
