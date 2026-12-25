/**
 * How a cluster changed from epoch to epoch (backend automation/epochs.py, analyzer 3.15.0):
 *   trends.json  per epoch: share of stake and validators by country, provider, city and
 *                client, how concentrated they are, adoption of DoubleZero, BAM and Rakurai;
 *   moves.json   where every validator was, when it moved and with how much stake.
 *   past.json    mainnet only, the same as trends.json for the epochs from May 2024 to our first
 *                own snapshot: what the chain remembers of every validator (the ValidatorHistory
 *                program of Jito) with the tables of networks and places of those months.
 * One point is the state at the start of an epoch. A place is provider, country and city, a
 * city with its suburbs is one place. A move needs another address and at least two epochs
 * in both places, so short switches to a spare server are left out.
 */
import { loadIfAny } from './load.js';
import { fmt, plural } from './formatters.js';

const cache = new Map();
async function load(cluster, name) {
  const key = `${cluster}/${name}`;
  if (!cache.has(key)) {
    cache.set(key, loadIfAny(`/epochs/${key}.json`)
      .then(d => { if (!d?.epochs?.length) { cache.delete(key); return null; } return d; }));
  }
  return cache.get(key);
}
/** null when the cluster has no history (yet) or the file could not be read. */
export const fetchTrends = (cluster) => load(cluster, 'trends');
export const fetchMoves = (cluster) => load(cluster, 'moves');
/** The files change once per epoch; the next fetch reads them again. The past stays as it is. */
export const forgetHistory = () => { for (const key of cache.keys()) if (!key.endsWith('/past')) cache.delete(key); };

/** The epochs before our own snapshots, mainnet only; null when they could not be read. */
export const fetchPast = (cluster) => (cluster === 'mainnet-beta' ? load(cluster, 'past') : Promise.resolve(null));

/** trends.json with the epochs of past.json before it, in the same format; null when there is no past or it does not end where our own epochs begin. */
export async function fetchWhole(cluster) {
  const [trends, past] = await Promise.all([fetchTrends(cluster), fetchPast(cluster)]);
  return trends && past ? joinPast(past, trends) : null;
}
/** null when the past does not end where our own epochs begin. */
export function joinPast(past, trends) {
  if (past.epochs[past.epochs.length - 1] !== trends.epochs[0] - 1) return null;
  const a = past.epochs.length, b = trends.epochs.length, row = (xs, n, none) => xs || new Array(n).fill(none), by = {}, lines = {};
  for (const dim of Object.keys(trends.by)) {
    by[dim] = {};
    // a place that one of the files does not name had nobody in it
    for (const key of new Set([...Object.keys(trends.by[dim]), ...Object.keys(past.by[dim] || {})])) {
      const old = past.by[dim]?.[key], own = trends.by[dim][key];
      by[dim][key] = { stake_pct: [...row(old?.stake_pct, a, 0), ...row(own?.stake_pct, b, 0)], validators: [...row(old?.validators, a, 0), ...row(own?.validators, b, 0)] };
    }
  }
  for (const key of Object.keys(trends.lines)) lines[key] = [...row(past.lines[key], a, null), ...row(trends.lines[key], b, null)];
  return { ...trends, epochs: [...past.epochs, ...trends.epochs], dates: [...past.dates, ...trends.dates], by, lines, unsure: past.meta.unsure || null };
}

const DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "24 Apr", with the year when it is not the year of the newest data. */
export function dayText(t, now = Date.now()) {
  const d = new Date(t), y = d.getUTCFullYear();
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${y !== new Date(now).getUTCFullYear() ? ` ${y}` : ''}`;
}
export const monthText = (t) => MONTHS[new Date(t).getUTCMonth()];
/** "6 Feb 2024", "6 February 2024" */
export const dateText = (t) => `${new Date(t).getUTCDate()} ${monthText(t)} ${new Date(t).getUTCFullYear()}`;
export const longDate = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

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

export const CHANGE_DAYS = 30;
/**
 * Shares of stake CHANGE_DAYS ago in one dimension (provider, country, city): { day, of(key) },
 * a place that nobody was in counts as 0. null while the history of the cluster is shorter.
 */
export function sharesThen(trends, dim) {
  const by = trends?.by?.[dim];
  if (!by) return null;
  const times = timesOf(trends.dates), i = firstOf(times, CHANGE_DAYS);
  if (times[times.length - 1] - times[i] < (CHANGE_DAYS - 3) * DAY) return null;
  return { day: dayText(times[i]), of: (key) => by[key]?.stake_pct?.[i] ?? 0, knows: (key) => !!by[key] };
}
/** "+4.4" with the share it is counted from; coloured where a share is large enough to matter. */
export function changeHtml(now, then, key) {
  if (!then || now == null || !then.knows(key)) return '';
  const was = then.of(key), diff = Math.round(10 * now) / 10 - Math.round(10 * was) / 10;
  if (Math.abs(diff) < 0.05) return `<span class="chg" data-tip="As much as on ${then.day}">0</span>`;
  const tone = now >= 15 || was >= 15 ? (diff >= 0.5 ? ' is-up' : diff <= -0.5 ? ' is-down' : '') : '';
  return `<span class="chg${tone}" data-tip="Share of stake: ${was.toFixed(1)}% on ${then.day}, ${now.toFixed(1)}% now">${points(diff)}</span>`;
}
