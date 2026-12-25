/**
 * The ticket of an epoch (analyzer 3.19.0, every cluster). Under Alpenglow a vote account pays for
 * every epoch in which its validator votes, 0.8 SOL now. An account without them is left out of the
 * voting set, and nobody warns its operator.
 *
 * record.ticket = { paid, balance_sol, epochs, income_sol, topped_up, of, topped_up_now } or null.
 * epochs = how many more epochs the balance pays for; null with paid = the commission covers the
 * ticket, so it never runs out. topped_up of the last `of` epochs somebody has sent SOL to it.
 */
import { fmt, plural } from './formatters.js';

const AHEAD = 7;   // squares of the drawing
const sol = (v) => `${v >= 100 ? fmt(Math.round(v)) : +v.toFixed(2)} SOL`;
export const ticketPrice = (summary) => summary?.metrics?.validators?.tickets?.price_sol ?? 0.8;

/**
 * { state, text, more, epochs }: covers (pays for itself), enough, low (two epochs or fewer and
 * nobody tops it up), last (not enough for the next one), out (not paid now). null = not known.
 */
export function ticketOf(r, summary) {
  const t = r?.ticket;
  if (!t || typeof t !== 'object' || t.paid == null) return null;
  const price = ticketPrice(summary), has = t.balance_sol != null ? sol(t.balance_sol) : 'the balance';
  if (!t.paid) return { state: 'out', epochs: 0, text: `Not paid for this epoch: ${price} SOL are needed, the vote account has ${has}`, more: '' };
  if (t.epochs == null) return { state: 'covers', epochs: AHEAD, text: 'Its commission pays for them', more: `Every epoch costs ${price} SOL, the commission brings more than that` };
  const kept = !t.of ? '' : t.topped_up ? `topped up in ${t.topped_up} of the last ${plural(t.of, 'epoch')}` : t.of > 1 ? `nobody has topped it up in the last ${plural(t.of, 'epoch')}` : '';
  const alone = t.of >= 2 && !t.topped_up && !t.topped_up_now;
  const text = t.epochs === 0 ? `${has} on the vote account, not enough for the next epoch` : `${has} on the vote account, enough for ${plural(t.epochs, 'more epoch')}`;
  return { state: t.epochs === 0 ? (alone || !t.of ? 'last' : 'enough') : t.epochs <= 2 && alone ? 'low' : 'enough', epochs: t.epochs, text, more: kept ? `${kept[0].toUpperCase()}${kept.slice(1)}` : '' };
}

/** Squares for the next epochs, filled as far as the balance goes. */
export function ticketSquares(t) {
  return `<span class="tk is-${t.state}" role="img" aria-label="${t.state === 'covers' ? 'pays for itself' : plural(t.epochs, 'epoch')}">${Array.from({ length: AHEAD }, (_, i) => `<i${i < t.epochs ? ' class="is-on"' : ''}></i>`).join('')}${t.epochs > AHEAD ? `<b>+${fmt(t.epochs - AHEAD)}</b>` : ''}</span>`;
}
