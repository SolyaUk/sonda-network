/**
 * What followed the decisions of validators since May 2024 (contract R15.37, R15.38, R15.42), mainnet:
 *   epochs/mainnet-beta/after_move.json      what a validator earned by voting before and after a move,
 *                                            next to the validator in the middle, and those who stayed
 *   epochs/mainnet-beta/what_followed.json   its stake 30, 90 and 180 days after a move, another
 *                                            commission or an outage, next to peers of the same size
 *   epochs/mainnet-beta/block_income.json    what blocks made in a place bring, next to other places
 * Only numbers and strings here, no page.
 */
import { continentName, townName } from './countries.js';
import { byPlace } from './survival.js';

export const DAYS = [30, 90, 180];
export const GROUPS = [['move/', 'It moved'], ['commission/', 'It changed its commission'], ['mev/', 'It changed its commission on MEV'], ['dark/', 'It was offline']];

/** more, less or same: does the stake do better than that of peers; the range that is certain decides. */
export const verdict = (x) => (x.low > 50 ? 'more' : x.high < 50 ? 'less' : 'same');
export const SAYS = { more: 'better than its peers', less: 'worse than its peers', same: 'no clear difference' };

/** Rows of one period: [{ key, group, title, cases, own, peers, better, low, high, says }]. */
export function rowsAfter(doc, days) {
  return (doc?.rows || []).map(r => {
    const x = r.after?.[`${days}d`], group = GROUPS.findIndex(([k]) => r.key.startsWith(k));
    return x?.better_than_pct != null && group >= 0 ? { key: r.key, group, title: r.title, cases: x.cases, own: x.own_pct, peers: x.peers_pct, better: x.better_than_pct, low: x.low, high: x.high, says: verdict(x) } : null;
  }).filter(Boolean);
}
/** "+20%", "-3%", "0%" */
export const change = (v) => `${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.abs(v)}%`;

/** Of fewer validators nothing is said about the blocks of a place: one unusual server would decide it. */
export const FEW = 10;
/** Vote rewards that differ by less are the same, in points of 100. */
export const SAME_VOTES = 0.05;
/**
 * What a place changes for a validator: [{ kind, key, country_code, name, moves, votes, blocks, stake, stay }], continents
 * first, then cities. moves: how many came there from elsewhere since May 2024; votes: the middle change of their vote
 * rewards, points of 100; blocks: { pct, low, high, clear, validators }; stake: a row of rowsAfter(), 90 days later; stay: { by, low,
 * high, clear }, how many more of 100 are still there after a year (after half a year without that). What is not known is null.
 */
export function placeRows({ move, stake, blocks, survival }) {
  const rows = new Map(), last = byPlace(survival), at = (kind, key, cc) => { const id = `${kind}/${key}/${cc || ''}`, name = kind === 'city' ? townName(key) : continentName(key); if (!name) return {}; return rows.get(id) || rows.set(id, { kind, key, country_code: cc || null, name, moves: 0, votes: null, blocks: null, stake: null, stay: null }).get(id); };
  for (const r of move?.to_continent || []) Object.assign(at('continent', r.continent), { moves: r.cases, votes: r.median });
  for (const r of rowsAfter(stake, 90)) { const k = r.key.match(/^move\/([A-Z]{2})$/)?.[1]; if (k) at('continent', k).stake = r; }
  for (const r of move?.to_city || []) Object.assign(at('city', r.city, r.country_code), { moves: r.cases, votes: r.median });
  const bring = (r) => (r.all?.pct == null || r.validators < FEW ? null : { pct: r.all.pct, low: r.all.low, high: r.all.high, clear: r.all.low > 0 || r.all.high < 0, validators: r.validators });
  for (const r of blocks?.continents || []) at('continent', r.continent).blocks = bring(r);
  for (const r of blocks?.cities || []) at('city', r.city, r.country_code).blocks = bring(r);
  for (const r of last?.rows || []) if (r.kind !== 'country') at(r.kind, r.key, r.kind === 'city' ? r.country_code : null).stay = { by: r.by, low: r.low, high: r.high, clear: r.clear };
  return [...rows.values()].sort((a, b) => (a.kind === b.kind ? b.moves - a.moves : a.kind === 'continent' ? -1 : 1));
}

/** The bands of the drawing: how much better or worse a validator votes, in points of 100. */
export function bandNames(bins) {
  const t = (v) => String(Math.abs(v)), n = bins.length;
  return Array.from({ length: n + 1 }, (_, i) => (i === 0 ? `more than ${t(bins[0])} worse` : i === n ? `more than ${t(bins[n - 1])} better` : bins[i - 1] < 0 && bins[i] > 0 ? `the same, within ${t(bins[i])}` : bins[i] <= 0 ? `${t(bins[i])} to ${t(bins[i - 1])} worse` : `${t(bins[i - 1])} to ${t(bins[i])} better`));
}
export const minutesText = (m) => (m < 0.95 ? `${Math.round(m * 60)} seconds` : m < 90 ? `${m < 9.95 ? Number(m.toFixed(1)) : Math.round(m)} ${m === 1 ? 'minute' : 'minutes'}` : `${(m / 60).toFixed(1)} hours`);
