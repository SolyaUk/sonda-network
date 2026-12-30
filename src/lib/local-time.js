/** Hours and days on the clock of the reader. In the browser only: a server has no clock of theirs. */
import { MONTHS } from './words/base.js';

const MIN = 60000, STEP = 5 * MIN, two = (n) => String(n).padStart(2, '0');
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The end of an epoch is not known to the minute a day before: steps of five. */
export const five = (t) => Math.round(t / STEP) * STEP;
/** "10:30" */
export const hour = (t) => { const d = new Date(t); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
/** "30 December" */
export const date = (t) => { const d = new Date(t); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
/** "30 Dec, 10:30" */
export const short = (t) => { const d = new Date(t); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}, ${hour(t)}`; };
export const weekday = (t) => DAYS[new Date(t).getDay()];
const midnight = (t) => new Date(t).setHours(0, 0, 0, 0);
/** "today", "tomorrow, 30 December" or "on Thursday, 31 December" */
export const dayName = (t, now = Date.now()) => { const n = Math.round((midnight(t) - midnight(now)) / 86400000); return n <= 0 ? 'today' : n === 1 ? `tomorrow, ${date(t)}` : `on ${weekday(t)}, ${date(t)}`; };
/** "UTC+2", "UTC-3:30" */
export const zone = (t = Date.now()) => { const m = -new Date(t).getTimezoneOffset(), a = Math.abs(m); return `UTC${m ? `${m > 0 ? '+' : '-'}${Math.floor(a / 60)}${a % 60 ? `:${two(a % 60)}` : ''}` : ''}`; };

/** How long until then: "25 hours 50 minutes" or "25 h 50 min", from two days on "2 days 22 hours". */
export function left(ms, long = false) {
  if (ms < 3 * MIN) return long ? 'a few minutes' : 'minutes';
  const m = ms < 60 * MIN ? Math.round(ms / MIN) : Math.round(ms / STEP) * 5, h = Math.round(m / 60);
  const unit = (n, name, letter) => (n ? (long ? `${n} ${name}${n === 1 ? '' : 's'}` : `${n} ${letter}`) : '');
  return (h >= 48 ? [unit(Math.floor(h / 24), 'day', 'd'), unit(h % 24, 'hour', 'h')] : [unit(Math.floor(m / 60), 'hour', 'h'), unit(m % 60, 'minute', 'min')]).filter(Boolean).join(' ');
}
