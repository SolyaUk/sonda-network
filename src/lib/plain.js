/**
 * Numbers and dates in English without the language functions of the browser. Their first call takes
 * up to ten milliseconds, which is all the time a function of Cloudflare Pages has, and a phone
 * waits for it too.
 */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 1234567.8915 as "1,234,567.892", like toLocaleString('en-US'). */
export function grouped(n) {
  const x = Number(n);
  if (!Number.isFinite(x) || Math.abs(x) >= 1e15) return x.toLocaleString('en-US');
  const [whole, part] = String(Number.isInteger(x) ? x : Number(x.toFixed(3))).split('.');
  return whole.replace(/\B(?=(\d{3})+$)/g, ',') + (part ? `.${part}` : '');
}
/** "26 December 2026", by UTC. */
export const longDay = (t) => { const d = new Date(t); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
/** The order of two strings by the codes of their letters: for dates, epochs and names of groups. */
export const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
