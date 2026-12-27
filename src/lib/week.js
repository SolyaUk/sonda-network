/**
 * What has changed on mainnet in a week: /week/ for the last seven days, /week/<year>-W<nn>/ for every
 * finished week since April 2026. The files are made by the backend at the start of every epoch:
 *   epochs/mainnet-beta/week.json              the last seven days
 *   epochs/mainnet-beta/weeks/<id>.json        a week from Monday to Monday, or a day longer or shorter
 *   epochs/mainnet-beta/weeks/index.json       their list with the main numbers, the newest first
 * Only numbers and strings here, no page: the page, its words and the tools for assistants use it.
 */
import { hideNames } from './names.js';
import { order } from './plain.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEK_ID = /^20\d\d-W\d\d$/;
export const weekPath = (id) => (id ? `/week/${id}/` : '/week/');

/** "17 to 24 December 2026", "30 November to 7 December 2026", "28 December 2026 to 4 January 2027" */
export function weekRange(from, to) {
  const [y0, m0, d0] = from.split('-').map(Number), [y1, m1, d1] = to.split('-').map(Number), end = `${d1} ${MONTHS[m1 - 1]} ${y1}`;
  return y0 !== y1 ? `${d0} ${MONTHS[m0 - 1]} ${y0} to ${end}` : m0 !== m1 ? `${d0} ${MONTHS[m0 - 1]} to ${end}` : `${d0} to ${end}`;
}

/** The file as the page needs it: names that are not shown are taken out, returns to a place used before stand apart. */
export function weekOf(doc) {
  if (!doc?.meta?.to || !doc.numbers) return null;
  const lists = ['came', 'left', 'moved', 'commission', 'mev_commission'];
  for (const key of lists) hideNames(doc[key] ||= []);
  const moved = doc.moved.filter(m => !m.returns), up = (list) => list.filter(c => c.to > c.from), down = (list) => list.filter(c => c.to < c.from);
  return {
    ...doc, range: weekRange(doc.meta.from, doc.meta.to), validators: doc.numbers.there?.[1] ?? doc.numbers.validators?.[1] ?? null, there: doc.numbers.there || null, moved, back: doc.moved.length - moved.length,
    raised: up(doc.commission).sort((a, b) => b.to - a.to), lowered: down(doc.commission), mevRaised: up(doc.mev_commission), mevLowered: down(doc.mev_commission),
    outages: doc.outages || [], opened: doc.opened || [], shares: doc.shares || {},
  };
}
/** Raises that a staker feels: above ten percent. */
export const steep = (w) => w.raised.filter(c => c.to > 10);

/** Everything that happened, one row for each event, the newest first. */
export function weekEvents(w) {
  const at = (p) => (p ? `${p.city}, ${p.country_code}, ${p.provider}` : null), pct = (v) => `${Number(v.toFixed(2))}%`, row = (what, x, from, to) => ({ date: x.date || null, what, name: x.name, vote_account: x.vote, from, to, stake_sol: x.stake_sol });
  return [
    ...w.came.map(x => row('came', x, null, at(x.place))), ...w.left.map(x => row('left', x, at(x.place), null)), ...w.moved.map(x => row('moved', x, at(x.from), at(x.to))),
    ...[...w.raised, ...w.lowered].map(x => row('commission', x, pct(x.from), pct(x.to))), ...[...w.mevRaised, ...w.mevLowered].map(x => row('commission on MEV', x, pct(x.from), pct(x.to))),
  ].sort((a, b) => order(b.date || '', a.date || ''));
}
