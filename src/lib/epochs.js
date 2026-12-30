/**
 * Epochs of mainnet as hours of a clock: when this one ends, when the next ones begin and how long the
 * past ones took. Only numbers here, no page and no network.
 */
const SLOTS = 432000, HOUR = 3600000;

/** { epoch, done (0 to 1), start, end, hours }, by the usual time of a slot; null when the summary does not say or the cluster stands still. */
export function epochNow(s) {
  const c = s?.metrics?.chain || {}, ms = c.slot_time_ms_typical || c.slot_time_ms, at = Date.parse(s?.timestamp);
  if (!(ms > 0) || !at || s.epoch_completed_percent == null || c.halted_since) return null;
  const done = s.epoch_completed_percent / 100, whole = SLOTS * ms;
  return { epoch: s.epoch, done, start: at - done * whole, end: at + (1 - done) * whole, hours: whole / HOUR };
}
/** When epoch n begins, for those that are still ahead. */
export const beginOf = (e, n) => e.end + (n - e.epoch - 1) * e.hours * HOUR;
/** How much of this epoch is done at the time t. */
export const doneAt = (e, t) => Math.min(1, Math.max(0, (t - e.start) / (e.end - e.start)));

/** Every epoch that has ended, from the file with their starts (contract R15.8): [{ epoch, t, hours }]. */
export function pastEpochs(axis) {
  const at = axis?.starts || [];
  return at.slice(0, -1).map((t, i) => ({ epoch: axis.from_epoch + i, t: t * 1000, hours: (at[i + 1] - t) / 3600 })).filter(e => e.hours > 0);
}
