/**
 * The days on which blocks brought validators the most, and what happened then: /best-days and its words. Only numbers and
 * strings here. income.json has the fees of all blocks for every epoch since May 2024 (blocks, contract R17.40), axis.json
 * the start of every epoch. An epoch took two days until August 2026, so everything is counted for one day.
 */
import { EVENTS } from '../data/best-days.js';
import { aDay, daily } from './all-earnings.js';

const NOW = 10, BEFORE = 10, LATELY = 90 * 86400000;   // epochs of now, epochs before a day that are the usual ones, how long "lately" is
const middle = (list) => { const a = [...list].sort((x, y) => x - y), n = a.length; return n ? (a[(n - 1) >> 1] + a[n >> 1]) / 2 : null; };
const monthOf = (t) => new Date(t).toISOString().slice(0, 7);

/**
 * { days: [{ epoch, t, end, sol }], now, top, fits, events: [{ ...EVENTS, t, end, sol, usual, times, place }], months: [{ month, sol }],
 *   two: { months, epochs }, lately }; null while the file has no figure for every epoch.
 * fits: how many days of now the best one is; place: 1 for the best epoch of all; two: the best two months and how many epochs from
 * the best one down lie in them, before the first that does not.
 */
export function bestDays(income, axis) {
  const list = income?.blocks ? daily(income, axis) : [];
  if (list.length < 100) return null;
  const days = list.map(x => ({ epoch: x.epoch, t: x.t, end: x.t + x.days * 86400000, sol: x.sol / x.days })), down = [...days].sort((a, b) => b.sol - a.sol), top = down[0], now = aDay(list.slice(-NOW));
  const usual = (i) => (i >= BEFORE ? middle(days.slice(i - BEFORE, i).map(x => x.sol)) : null), whole = (x) => { const u = usual(days.indexOf(x)); return { ...x, usual: u, times: u ? x.sol / u : null, place: down.indexOf(x) + 1 }; };
  const by = new Map(days.map(x => [x.epoch, x])), events = EVENTS.filter(e => by.has(e.epoch)).map(e => ({ ...e, ...whole(by.get(e.epoch)) }));
  const parts = {};
  for (const x of list) (parts[monthOf(x.t)] ||= []).push(x);
  const months = Object.entries(parts).map(([month, part]) => ({ month, sol: aDay(part) })), best = [...months].sort((a, b) => b.sol - a.sol).slice(0, 2).map(m => m.month).sort();
  const out = down.findIndex(x => !best.includes(monthOf(x.t))), end = days[days.length - 1].t;
  return { days, now, top: whole(top), fits: top.sol / now, events, months, two: { months: best, epochs: out }, lately: whole(down.find(x => x.t > end - LATELY)) };
}

/** Pins over a chart: as near to what they point at as they can be, none closer to the next one than gap, all of them between lo and hi. */
export function spread(xs, gap, lo, hi) {
  const parts = [];   // [mean of where they would like to stand, how many], neighbours that would touch are one part
  xs.forEach((x, i) => { let p = [x - i * gap, 1]; while (parts.length && parts[parts.length - 1][0] >= p[0]) { const q = parts.pop(); p = [(q[0] * q[1] + p[0] * p[1]) / (q[1] + p[1]), q[1] + p[1]]; } parts.push(p); });
  const room = Math.max(lo, hi - (xs.length - 1) * gap);
  return parts.flatMap(([m, n]) => Array(n).fill(Math.min(Math.max(m, lo), room))).map((x, i) => x + i * gap);
}
