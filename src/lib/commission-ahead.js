/**
 * A commission that has been changed and is not paid yet (analyzer 3.27.0, mainnet). The rewards of
 * an epoch are paid by the commission that stood when the epoch before it began (SIMD-0249), so a
 * raise is known for at least one whole epoch before it costs anybody anything.
 *
 * record.commission_ahead = { from_pct, to_pct, from_epoch, pays: [this epoch, the next, the one after] } or null.
 */
import { plural } from './formatters.js';

const SLOTS = 432000, pct = (v) => `${Number(Number(v).toFixed(2))}%`;

/** Hours until an epoch begins, by the usual time of a slot; null when that is not known or over. */
export function hoursUntil(summary, epoch) {
  const c = summary?.metrics?.chain || {}, ms = c.slot_time_ms_typical || c.slot_time_ms;
  if (!ms || summary.epoch == null) return null;
  const left = epoch - summary.epoch - (summary.epoch_completed_percent || 0) / 100;
  return left > 0 ? (left * SLOTS * ms) / 3600000 : null;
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
