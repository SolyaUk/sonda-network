/**
 * A commission that has been changed and is not paid yet (analyzer 3.27.0, mainnet). The rewards of
 * an epoch are paid by the commission that stood when the epoch before it began (SIMD-0249), so a
 * raise is known for at least one whole epoch before it costs anybody anything.
 *
 * record.commission_ahead = { from_pct, to_pct, from_epoch, pays: [this epoch, the next, the one after] } or null.
 */
import { plural } from './formatters.js';

const SLOTS = 432000, pct = (v) => `${Number(Number(v).toFixed(2))}%`;

/** Hours from now to the beginning of an epoch, by the usual time of a slot, less than 0 when it has begun; null when that is not known. */
function hoursTo(summary, epoch) {
  const c = summary?.metrics?.chain || {}, ms = c.slot_time_ms_typical || c.slot_time_ms;
  return !ms || summary.epoch == null ? null : ((epoch - summary.epoch - (summary.epoch_completed_percent || 0) / 100) * SLOTS * ms) / 3600000;
}
/** Hours until an epoch begins; null when that is not known or over. */
export function hoursUntil(summary, epoch) { const h = hoursTo(summary, epoch); return h > 0 ? h : null; }
/** "27 to 28 December": the days of one of the last epochs, in UTC; '' when that is not known. */
export function epochDays(summary, epoch) {
  const at = Date.parse(summary?.timestamp), a = hoursTo(summary, epoch), b = hoursTo(summary, epoch + 1);
  if (!at || a == null || a < -24 * 20) return '';
  const [x, y] = [a, Math.min(b, 0)].map(h => new Date(at + h * 3600000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })), [d, m] = x.split(' ');
  return x === y ? x : `${m === y.split(' ')[1] ? d : x} to ${y}`;
}
export const inAbout = (hours) => (hours == null ? '' : `in about ${hours < 48 ? plural(Math.max(1, Math.round(hours)), 'hour') : plural(Math.round(hours / 24), 'day')}`);

/** { up, from, to, epoch, title, text }, null while nothing changes. */
export function aheadOf(r, summary) {
  const a = r?.commission_ahead;
  if (!a || a.from_pct == null || a.to_pct == null || a.from_epoch == null || a.from_pct === a.to_pct) return null;
  const up = a.to_pct > a.from_pct, left = inAbout(hoursUntil(summary, a.from_epoch)), from = pct(a.from_pct), to = pct(a.to_pct);
  return {
    up, from, to, epoch: a.from_epoch, title: `The commission goes ${up ? 'up' : 'down'} from ${from} to ${to}`,
    text: up ? `The rewards of epoch ${a.from_epoch} are the first to pay it. Stake that is deactivated before that epoch begins${left ? `, ${left},` : ''} does not.`
      : `The rewards of epoch ${a.from_epoch}${left ? `, which begins ${left},` : ''} are the first to be paid by it.`,
  };
}
/** Its stakers will pay more soon. */
export const raisesAhead = (r) => !!aheadOf(r, null)?.up;
