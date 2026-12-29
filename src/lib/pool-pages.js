/**
 * The pages of three stake pools that choose their validators by rules of their own: Shinobi (xSHIN)
 * by the distance from other stake, SOL Strategies by the Wiz Score, JPool by the expected yield.
 * One shape for all of them: { key, at, epoch, pool, rows }, from current/mainnet-beta/pools/<key>.json,
 * and while that file is not there from the records of all validators. Who gave whom how much is not here.
 * Only strings and numbers, so that the functions of Cloudflare Pages can use it too.
 */
import { shinobiReasons } from './pool-reasons.js';

/** key of the page: the pool in the data, its names, who decides, the rules in its own words. */
export const POOL_PAGES = {
  xshin: { path: '/xshin/', data: 'shinobi', short: 'xSHIN', name: 'Shinobi stake pool', logo: '/pools/xshin.png', rules: 'https://xshin.fi/', score: 'Frontier Score' },
  'sol-strategies': { path: '/sol-strategies/', data: 'solstrategies', short: 'SOL Strategies', name: 'SOL Strategies', logo: '/pools/solstrategies.png', rules: 'https://support.solstrategies.io/stke-stake-pool/delegation-strategy', score: 'Wiz Score' },
  jpool: { path: '/jpool/', data: 'jpool_perf', short: 'JPool', name: 'JPool', logo: '/pools/jpool.svg', rules: 'https://docs.jpool.one/validator-docs/delegation-strategy/inclusion-and-removal-criteria', score: '' },
};

const round = (v, d = 1) => (v == null ? null : Math.round(v * 10 ** d) / 10 ** d);
export const median = (list) => { const a = list.filter(v => v != null).sort((x, y) => x - y), n = a.length; return n ? (a[(n - 1) >> 1] + a[n >> 1]) / 2 : null; };
/** Has it a place now? JPool names the part for performance with a zero too, where all of the stake is given for something else. */
const place = (e, key) => (key === 'shinobi' ? (e.status ? e.status === 'staked' || e.status === 'joining' : e.in_pool === true) : key === 'jpool_perf' ? e.has_perf_stake === true && e.perf_stake_sol > 0 : e.has_stake === true);

/** What the place costs in the Wiz Score: points taken off for its network, its city and the two together, as positive numbers. */
function costOf(e) {
  if (typeof e.location_penalty !== 'number') return null;
  const c = e.components || {}, off = (v) => (typeof v === 'number' ? Math.abs(v) : 0);
  return { all: off(e.location_penalty), network: off(c.asn_concentration_score), city: off(c.city_concentration_score), both: off(c.asncity_concentration_score) };
}

/**
 * SOL Strategies goes by the average of 30 days (rank_30d, score_30d; analyzer 3.41). Once every validator has it, rank and score of the
 * rows are those, score_now is the one of this moment and the pool says month. Until then both are of this moment, as before.
 */
const MONTH = 30;
function byMonth(key, rows, pool) {
  if (key !== 'sol-strategies' || !rows.some(r => r.rank_30d != null)) return pool;
  for (const r of rows) Object.assign(r, { score_now: r.score, rank: r.rank_30d, score: r.score_30d });
  return { ...pool, month: MONTH };
}

function whole(key, rows, given, at, epoch) {
  const pool = byMonth(key, rows, given);
  const inside = rows.filter(r => r.place), risky = inside.filter(r => r.shared_fate_pct != null);
  return {
    key, at, epoch, rows: rows.sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9)),
    pool: {
      ranked: rows.filter(r => r.rank != null).length, places: inside.length, countries: new Set(inside.map(r => r.country_code).filter(Boolean)).size,
      last: inside.length ? Math.max(...inside.map(r => r.rank ?? 0)) : null, lowest: inside.length ? Math.min(...inside.map(r => r.score ?? Infinity)) : null, own_risk_pct: risky.length ? risky.reduce((a, r) => a + r.shared_fate_pct, 0) / risky.length : null,
      ...Object.fromEntries(Object.entries(pool).filter(([, v]) => v != null)),
    },
  };
}

/** The score of the last place: xSHIN has it from 0 to 1, SOL Strategies the average of 30 days from 0 to 100. */
const cutOf = (m, data) => (m.cutoff_score == null ? null : round(m.cutoff_score * (data === 'shinobi' ? 100 : 1)));

/** The file of one pool; null for something else. */
export function poolFromFile(d, key) {
  if (!d?.fields || !d.rows?.length) return null;
  const rows = d.rows.map(r => Object.fromEntries(d.fields.map((f, i) => [f, r[i]])));
  // chosen, with its stake on the way: a place; its stake is being withdrawn: no place. The rest of the site says so too
  for (const r of rows) if (r.status === 'joining' || r.status === 'leaving') r.place = r.status === 'joining';
  return whole(key, rows, { ...d.pool, places: rows.filter(r => r.place).length }, d.meta?.timestamp || d.meta?.updated, d.meta?.epoch ?? null);
}

/** The same from the records of all validators and the summary of the network. */
export function poolFromRecords(records, s, key) {
  const data = POOL_PAGES[key].data, m = s?.metrics?.pools?.pools?.[data] || {};
  const rows = (records || []).filter(r => r.vote_account && r.pool_ranks?.[data]).map(r => {
    const e = r.pool_ranks[data], g = r.geolocation || {}, inside = place(e, data);
    return {
      vote: r.vote_account, identity: r.identity_pubkey, name: r.name, logo: r.logo, rank: e.rank ?? null, score: e.score == null ? null : round(data === 'shinobi' ? 100 * e.score : e.score), place: inside,
      seat: e.rank_eligible ?? null, status: e.status || null, member: e.has_stake === true, why: inside ? [] : shinobiReasons(e.noneligibility), cost: costOf(e), waits: inside && data === 'jpool_perf' && e.perf_stake_sol < 2,
      country_code: g.country_code || null, city: g.metro || g.city || null, provider: g.provider || null, lat: g.latitude ?? null, lon: g.longitude ?? null,
      rank_30d: e.rank_30d ?? null, score_30d: e.score_30d == null ? null : round(e.score_30d), shared_fate_pct: r.shared_fate?.pct ?? null, stake_sol: (r.activated_stake_lamports || 0) / 1e9, delinquent: !!r.delinquent, commission_pct: r.commission ?? null, mev_commission_pct: r.mev_commission == null ? null : r.mev_commission / 100, kept_pct: r.rewards?.kept_pct ?? null,
    };
  });
  if (!rows.length) return null;
  // what a place brings: the middle of those that have one; a pool leaves about 1 SOL where it takes its stake away
  const share = median(records.map(r => r.pool_ranks?.[data]).filter(e => e && place(e, data)).map(e => (data === 'jpool_perf' ? e.perf_stake_sol : e.stake_sol)).filter(v => v >= 1000));
  return whole(key, rows, { share_sol: share, stake_sol: m.pool_stake_sol, members: m.validators_with_stake, eligible: m.total_eligible, cut: cutOf(m, data), updated: m.updated, network_risk_pct: s?.metrics?.validators?.decentralization?.shared_fate?.pct }, s?.timestamp, s?.epoch ?? null);
}

/** The pool in a few figures from the summary alone, for the server while there is no file of the pool. */
export function poolInShort(s, key) {
  const m = s?.metrics?.pools?.pools?.[POOL_PAGES[key].data];
  if (!m?.pool_stake_sol) return null;
  return { key, at: s.timestamp, epoch: s.epoch ?? null, rows: null, pool: { stake_sol: m.pool_stake_sol, members: m.validators_with_stake, ranked: m.matched ?? m.total_ranked, places: m.places, eligible: m.total_eligible ?? null, cut: cutOf(m, POOL_PAGES[key].data), updated: m.updated } };
}

/** Validators by where they stand: [{ city, country_code, provider, n, places, score, cost }]; provider only where the pool looks at it too. */
export function placesOf(rows, { provider = false, least = 1 } = {}) {
  const by = new Map();
  for (const r of rows) {
    if (!r.city) continue;
    const k = `${r.city}|${r.country_code}${provider ? `|${r.provider}` : ''}`, p = by.get(k) || { city: r.city, country_code: r.country_code, provider: provider ? r.provider : null, lat: r.lat, lon: r.lon, rows: [] };
    p.rows.push(r); by.set(k, p);
  }
  return [...by.values()].filter(p => p.rows.length >= least).map(p => {
    const costs = p.rows.map(r => r.cost).filter(Boolean), part = (k) => median(costs.map(c => c[k]));
    // the best score of a place is what a newcomer would find there: the pool gives 0 to those that it does not take at all
    return { ...p, n: p.rows.length, places: p.rows.filter(r => r.place).length, score: median(p.rows.map(r => r.score).filter(v => v > 0)), cost: costs.length ? { all: part('all'), network: part('network'), city: part('city'), both: part('both') } : null };
  });
}
