/**
 * How a cluster changed from epoch to epoch (backend automation/epochs.py, analyzer 3.15.0):
 *   trends.json  per epoch: share of stake and validators by country, provider, city and
 *                client, how concentrated they are, adoption of DoubleZero, BAM and Rakurai;
 *   moves.json   where every validator was, when it moved and with how much stake.
 * One point is the state at the start of an epoch. A place is provider, country and city, a
 * city with its suburbs is one place. A move needs another address and at least two epochs
 * in both places, so short switches to a spare server are left out.
 */
import { R2_BASE } from './data.js';
import { fmt, plural } from './formatters.js';

const cache = new Map();
async function load(cluster, name) {
  const key = `${cluster}/${name}`;
  if (!cache.has(key)) {
    cache.set(key, fetch(`${R2_BASE}/epochs/${key}.json`, { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(d => { if (!d?.epochs?.length) { cache.delete(key); return null; } return d; }));
  }
  return cache.get(key);
}
/** null when the cluster has no history (yet) or the file could not be read. */
export const fetchTrends = (cluster) => load(cluster, 'trends');
export const fetchMoves = (cluster) => load(cluster, 'moves');
/** The files change once per epoch; the next fetch reads them again. */
export const forgetHistory = () => cache.clear();

const DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "24 Apr", with the year when it is not the year of the newest data. */
export function dayText(t, now = Date.now()) {
  const d = new Date(t), y = d.getUTCFullYear();
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${y !== new Date(now).getUTCFullYear() ? ` ${y}` : ''}`;
}
export const monthText = (t) => MONTHS[new Date(t).getUTCMonth()];

/** Dates (days) as time stamps; several epochs of one day are spread over that day. */
export function timesOf(dates) {
  const n = {};
  for (const d of dates) n[d] = (n[d] || 0) + 1;
  const seen = {};
  return dates.map(d => { const k = seen[d] = (seen[d] ?? -1) + 1; return Date.parse(`${d}T00:00:00Z`) + (DAY * k) / n[d]; });
}

/** Position of the first epoch of the period; days = 0 means everything. */
export function firstOf(times, days) {
  if (!days) return 0;
  const from = times[times.length - 1] - days * DAY;
  const i = times.findIndex(t => t >= from);
  return i < 0 ? 0 : Math.min(i, Math.max(0, times.length - 2));
}

/** Key of a place in one dimension, the same key as in trends.by. */
export const placeKey = (p, dim) => (dim === 'provider' ? p.provider : dim === 'country' ? p.country_code : `${p.city}, ${p.country_code}`);

/**
 * Moves of the period, newest first, with both places: {epoch, time, vote, identity, a, b,
 * stake, back}. back = the validator had been in the new place before.
 */
export function movesSince(data, days) {
  const times = timesOf(data.dates), from = times[firstOf(times, days)];
  const at = new Map(data.epochs.map((e, i) => [e, times[i]]));
  return data.moves.filter(m => at.get(m.epoch) >= from).map(m => ({
    epoch: m.epoch, time: at.get(m.epoch), vote: m.vote, identity: m.identity, a: data.places[m.from], b: data.places[m.to], stake: m.stake_pct, back: m.returns,
  }));
}

/**
 * One change per validator: from where it was before the period to where it is at its end. A
 * validator that went away and came back has not changed, however often it did so.
 */
export function endToEnd(moves) {
  const by = new Map();
  for (const m of moves) {          // newest first, so the last one seen is the earliest
    const x = by.get(m.vote);
    if (x) x.a = m.a; else by.set(m.vote, { ...m });
  }
  return [...by.values()];
}

/** Stake and validators that came and left, by place: Map key -> {in, out, stakeIn, stakeOut}. Moves inside one place do not count. */
export function flows(moves, dim) {
  const out = new Map();
  const add = (key, dir, m) => {
    const x = out.get(key) || { in: 0, out: 0, stakeIn: 0, stakeOut: 0 };
    x[dir]++; x[dir === 'in' ? 'stakeIn' : 'stakeOut'] += m.stake;
    out.set(key, x);
  };
  for (const m of moves) {
    const a = placeKey(m.a, dim), b = placeKey(m.b, dim);
    if (a !== b) { add(b, 'in', m); add(a, 'out', m); }
  }
  return out;
}

/** Where the validators of one place came from and where those that left went: Map other place -> {in, out, stakeIn, stakeOut}. */
export function partners(moves, dim, key) {
  const touching = moves.filter(m => (placeKey(m.a, dim) === key) !== (placeKey(m.b, dim) === key));
  const out = new Map();
  for (const m of touching) {
    const arrived = placeKey(m.b, dim) === key, other = placeKey(arrived ? m.a : m.b, dim);
    const x = out.get(other) || { in: 0, out: 0, stakeIn: 0, stakeOut: 0 };
    x[arrived ? 'in' : 'out']++; x[arrived ? 'stakeIn' : 'stakeOut'] += m.stake;
    out.set(other, x);
  }
  return out;
}

/**
 * Validators that came to one provider, country or city during the period and that left it,
 * as a sentence: "2 validators came with 0.1% of stake, 36 left with 7.1%". '' when none did.
 */
export function cameAndLeft(moves, dim, key) {
  const net = endToEnd(moves), at = (p) => placeKey(p, dim) === key;
  const came = net.filter(m => at(m.b) && !at(m.a)), left = net.filter(m => at(m.a) && !at(m.b));
  if (!came.length && !left.length) return '';
  const part = (list, verb, first) => {
    if (!list.length) return `nobody ${verb}`;
    const stake = list.reduce((s, m) => s + m.stake, 0);
    return `<b>${first ? plural(list.length, 'validator') : fmt(list.length)}</b> ${verb} with ${stake < 0.05 ? 'less than 0.1' : stake.toFixed(1)}%${first ? ' of stake' : ''}`;
  };
  return came.length ? `${part(came, 'came', true)}, ${part(left, 'left', false)}` : `${part(left, 'left', true)}, nobody came`;
}

/** "+5.3", "-0.8", "0": change of a share in points. */
export function points(v, digits = 1) {
  if (v == null || Number.isNaN(v)) return '\u2014';
  const s = Math.abs(v).toFixed(digits);
  return Number(s) === 0 ? '0' : `${v > 0 ? '+' : '-'}${s}`;
}
