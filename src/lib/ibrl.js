/**
 * IBRL, the block production score of Jito (ibrl.wtf). Since the switch to Alpenglow (epoch
 * 1064) it is counted once per epoch from the time a leader needs for its window of four
 * slots, and lowered by skipped slots. The per-block score before that ended with epoch
 * 1063, so a score that does not name its epoch is an old one and is not shown.
 */
import { fmt } from './formatters.js';

// From ibrl.wtf/methodology: the schedule, and the line up to which the slot time scores 100
const SCHEDULE_MS = 200;
const LINE_MS = 203.5;
export const IBRL_POOR = 75;   // the source paints scores below this amber and red

/** Removes scores of the retired per-block method from freshly fetched records. */
export function dropOldIbrl(records) {
  for (const r of records || []) if (r.ibrl && r.ibrl.epoch == null) r.ibrl = null;
}

/** 100, 99.5, 87.9, 4.2: more than half of the validators have 100, so the tenth matters. */
export function fmtIbrl(v) {
  if (v == null) return '\u2014';
  return v >= 99.95 ? '100' : v.toFixed(1);
}

export const IBRL_TIP = `IBRL score by Jito, once per epoch: 100 when the average slot stays within ${LINE_MS} ms, half of that for every 20 ms more; skipped slots lower it`;

/** Tooltip of a validator's score: the figures behind it. */
export function ibrlTip(r) {
  const i = r?.ibrl;
  if (!i) return IBRL_TIP;
  if (i.ibrl_score == null) return `${IBRL_TIP}\nEpoch ${i.epoch}: fewer than 3 leader windows measured, no score`;
  return [
    IBRL_TIP,
    `Epoch ${i.epoch}: ${i.avg_slot_time_ms != null ? `average slot ${i.avg_slot_time_ms.toFixed(1)} ms` : 'no slot time'}${i.skipped_slots ? `, ${fmt(i.skipped_slots)} of ${fmt(i.blocks + i.skipped_slots)} slots skipped` : ''}`,
    i.low_sample ? `Only ${fmt(i.windows)} leader windows measured, so take it with care` : '',
  ].filter(Boolean).join('\n');
}

/** Cells of the Performance card on the validator page; '' without a current score. */
export function ibrlCells(r, cell) {
  const i = r?.ibrl;
  if (!i) return [];
  const ms = (v) => (v != null ? `${v.toFixed(1)}ms` : '\u2014');
  return [
    cell('IBRL Score', fmtIbrl(i.ibrl_score), i.ibrl_score == null ? 'too few leader windows' : `epoch ${i.epoch}`, IBRL_TIP),
    cell('Average Slot', ms(i.avg_slot_time_ms), `schedule ${SCHEDULE_MS} ms`, `How long the validator holds a leader slot on average, from the first shred of its window to the last block. A window faster than the schedule counts as ${SCHEDULE_MS} ms. Measured by the RPC nodes of ibrl.wtf`),
    cell('Slow Windows', i.windows ? `${fmt(i.slow_windows)}<small> of ${fmt(i.windows)}</small>` : '\u2014', 'four slots over 790 ms', 'Leader windows of four slots that took more than 790 ms, 10 ms per slot above the schedule'),
  ];
}
