/**
 * JagPool: its validators with rank, stake and place. From current/mainnet-beta/jagpool.json,
 * and while that file is not there from the records of all validators, in the same shape.
 * Only strings and numbers here, so that the function of Cloudflare Pages can use it too.
 */
import { continentOf } from './countries.js';
import { order } from './plain.js';

/** The groups in which the pool ranks validators, by their names. */
export const JAG_GROUPS = { APAC: 'Asia-Pacific', LATAM: 'Latin America' };
/** What the stake is given for: [name, how it reads after an amount, short name for a picture]; a part that is not here is shown by its own name. */
export const JAG_PARTS = {
  perf: ['Performance', 'for performance'], goods: ['Community goods', 'for community goods'], partners: ['Partners', 'for partners'], directed: ['Directed by jagSOL holders', 'directed by jagSOL holders', 'Directed by holders'],
  snapshot: ['Serving snapshots', 'for serving snapshots', 'Snapshots'], grant: ['Grants', 'grant'], baseline: ['Everybody in the pool', 'for everyone in the pool'], shred: ['Shreds', 'for shreds'],
};
const PART_KEYS = Object.keys(JAG_PARTS);
/** A part has one colour everywhere, however large it is. */
export const partColor = (key) => (PART_KEYS.includes(key) ? `line-${PART_KEYS.indexOf(key) + 1}` : 'text-muted');
export const partOrder = (a, b) => PART_KEYS.indexOf(a) - PART_KEYS.indexOf(b);
export const partName = (key, short = false) => (short && JAG_PARTS[key]?.[2]) || JAG_PARTS[key]?.[0] || key.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());

const sum = (list, f) => list.reduce((a, x) => a + (f(x) || 0), 0);
const byRank = (a, b) => order(a.group, b.group) || (a.rank ?? 1e9) - (b.rank ?? 1e9);
function whole(rows, updated, net) {
  const parts = {}, groups = {}, stake = sum(rows, r => r.stake_sol), risky = rows.filter(r => r.shared_fate_pct != null && r.stake_sol > 0);
  for (const r of rows) { groups[r.group] = (groups[r.group] || 0) + 1; for (const [k, v] of Object.entries(r.parts || {})) parts[k] = (parts[k] || 0) + v; }
  return { rows, updated, pool: { stake_sol: stake, target_sol: sum(rows, r => r.target_sol), validators: rows.length, groups, parts, shared_fate_pct: risky.length ? sum(risky, r => r.shared_fate_pct * r.stake_sol) / sum(risky, r => r.stake_sol) : null, network_shared_fate_pct: net ?? null } };
}
/** The file as { rows: [objects], pool, updated }; null for something else. */
export function jagFromFile(d) {
  if (!d?.fields || !d.rows?.length) return null;
  const x = whole(d.rows.map(r => Object.fromEntries(d.fields.map((f, i) => [f, r[i]]))).sort(byRank), d.updated || d.meta?.updated, d.pool?.network_shared_fate_pct);
  return { ...x, at: d.meta?.timestamp || d.updated, pool: { ...x.pool, ...Object.fromEntries(Object.entries(d.pool || {}).filter(([, v]) => v != null)) } };
}
/** The same from the records of validators and the summary of the network. */
export function jagFromRecords(records, s) {
  const rows = (records || []).filter(r => r.vote_account && r.pool_ranks?.jagpool).map(r => {
    const e = r.pool_ranks.jagpool, g = r.geolocation || {}, m = g.measured || {};
    return {
      vote: r.vote_account, identity: r.identity_pubkey, name: r.name, group: e.region, rank: e.rank, score: e.score, stake_sol: e.stake_sol, target_sol: e.target_sol, parts: e.parts || {},
      country_code: g.country_code, city: g.city, metro: g.metro || g.city, provider: g.provider, asn: g.asn, basis: g.basis || (m.rtt_ms != null ? 'ping' : 'databases'), rtt_ms: m.rtt_ms ?? null, from: m.from || null, checked: m.checked || null, lat: g.latitude ?? null, lon: g.longitude ?? null,
      since: g.since || null, since_exact: g.since_exact, shared_fate_pct: r.shared_fate?.pct ?? null, total_stake_sol: (r.activated_stake_lamports || 0) / 1e9, delinquent: !!r.delinquent, logo: r.logo, finality_pct: r.votes?.finality_pct ?? null,
    };
  }).sort(byRank);
  return rows.length ? { ...whole(rows, records.find(r => r.pool_ranks?.jagpool)?.pool_ranks.jagpool.updated, s?.metrics?.validators?.decentralization?.shared_fate?.pct), at: s?.timestamp } : null;
}

/** The record of places on mainnet begins on this day: who stood there already has been there for longer. */
export const RECORD_FROM = '2024-05-09';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Since when a node is where it is: { text: '8 Dec', long: 'since 8 December 2026' }; null when that is not known. */
export function sinceOf(r, now = Date.now()) {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(r.since || '');
  if (!m) return null;
  const day = +m[3], month = MONTHS[+m[2] - 1], year = m[1], whole = `${day} ${month} ${year}`, today = new Date(now).toISOString().slice(0, 10);
  if (r.since.slice(0, 10) <= RECORD_FROM) return { text: 'before May 2024', long: 'since before May 2024, when the record begins' };
  if (r.since_exact === false) return { text: `before ${day} ${month.slice(0, 3)}`, long: `since before ${whole}, when the record begins` };
  if (r.since.slice(0, 10) >= today) return { text: 'today', long: `since today, ${whole}` };
  return { text: `${day} ${month.slice(0, 3)}${year === today.slice(0, 4) ? '' : ` ${year}`}`, long: `since ${whole}` };
}
/**
 * The same day from the record of every epoch, for a file without the field: a visit to another
 * server for two epochs at most is not a move, and neither is another address in the same place.
 */
export function addSince(rows, moves, past) {
  if (!moves?.stays || rows.every(r => r.since)) return rows;
  const same = (a, b) => a && b && a.provider === b.provider && a.city === b.city && a.country_code === b.country_code, first = moves.epochs[0], when = (f, e) => f.dates[f.epochs.indexOf(e)] || null;
  /** The epoch from which the last stay of a list goes on; the list ends with the present one. */
  const begin = (list, places) => { let i = list.length - 1; const here = places[list[i][2]]; while (i > 0) { if (same(places[list[i - 1][2]], here)) i -= 1; else if (i > 1 && same(places[list[i - 2][2]], here) && list[i - 1][1] - list[i - 1][0] < 2) i -= 2; else break; } return list[i][0]; };
  for (const r of rows) {
    const list = moves.stays[r.vote], last = list?.at(-1), here = last && moves.places[last[2]];
    if (r.since || !last || last[1] != null) continue;
    if (here.provider !== r.provider || here.country_code !== r.country_code || here.city !== (r.metro || r.city)) { r.since = moves.meta?.updated?.slice(0, 10) || new Date().toISOString().slice(0, 10); continue; }   // it has moved in this epoch
    const from = begin(list, moves.places), old = past?.stays?.[r.vote], before = old?.at(-1);
    if (from > first) r.since = when(moves, from);
    else if (before && same(past.places[before[2]], here)) r.since = when(past, begin(old, past.places));
    else { r.since = when(moves, first); r.since_exact = false; }
  }
  return rows;
}

/**
 * The break-in at Latitude.sh on 7 December 2026: those of the Latin American group that are in
 * Europe now and stood there, in Brazil and Argentina, until the days after it. { n, all }: how many, and
 * whether that is every one of the group in Europe; null when the record does not say so.
 */
export const BREAK_IN = 'https://status.latitude.sh/incidents/a723910e3e094c11b727e16b53f2265f';
export function leftAfterBreakIn(rows, moves) {
  const abroad = rows.filter(r => r.group === 'LATAM' && continentOf(r.country_code) === 'EU');
  const left = abroad.filter(r => (moves?.stays?.[r.vote] || []).some(([, to, k]) => { const p = moves.places[k], end = to == null ? '' : moves.dates[moves.epochs.indexOf(to)] || ''; return p.provider === 'Latitude.sh' && ['BR', 'AR'].includes(p.country_code) && end >= '2026-12-06' && end <= '2026-12-20'; }));
  return left.length ? { n: left.length, all: left.length === abroad.length } : null;
}

/** On what a place rests: { sure, text } in a few words. */
export function proofOf(r) {
  if (r.basis === 'ping') return { sure: true, text: r.rtt_ms != null ? `ping ${r.rtt_ms < 0.1 ? '<0.1' : r.rtt_ms.toFixed(1)} ms${r.from ? ` from ${r.from}` : ''}` : 'by ping' };
  if (r.basis === 'neighbours') return { sure: true, text: 'by its neighbours' };
  if (r.basis === 'route') return { sure: true, text: 'by the routers before it' };
  if (r.basis === 'only_site') return { sure: true, text: 'by the list of its provider' };
  return { sure: false, text: 'by address databases' };
}
/** The second proof: a certificate closes as soon as enough stake has signed, so who is far from most of the stake is seldom in it. */
export const SIGNED = 'Its votes are in so many of the certificates that make blocks final. A certificate closes as soon as enough stake has signed, and most stake is in Europe: a node far from there is seldom in it, whatever its address says.';
export const provenOf = (rows) => rows.filter(r => proofOf(r).sure).length;
