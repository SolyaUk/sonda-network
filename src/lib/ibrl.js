/**
 * IBRL, the block production score of Jito (ibrl.wtf). Since the switch to Alpenglow (epoch
 * 1064) it is counted once per epoch from the time a leader needs for its window of four
 * slots, and lowered by skipped slots. The per-block score before that ended with epoch
 * 1063, so a score that does not name its epoch is an old one and is not shown.
 * When the explorer of BAM, which publishes the scores, falls two epochs behind, the collector counts
 * the same formula from the slot times of Trillium (source 'trillium'): no windows and no flags then.
 */
import { fmt } from './formatters.js';

// From ibrl.wtf/methodology: the schedule, and the line up to which the slot time scores 100
export const SCHEDULE_MS = 200;
export const LINE_MS = 203.5;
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

/** Said next to a score that the collector has counted itself. */
const COUNTED = 'Counted by SONDA from the slot times of Trillium with the same formula, while the explorer of BAM publishes no new epochs';
export const ibrlAbout = (i) => (i?.source === 'trillium' ? `${IBRL_TIP}\n${COUNTED}` : IBRL_TIP);
/** Who measured the average slot. */
export const measuredBy = (i) => (i?.source === 'trillium' ? 'Measured by Trillium' : 'Measured by the RPC nodes of ibrl.wtf');
/** Leader windows of four slots in the epoch; where nobody counted them, from the slots. */
const windowsOf = (i) => i.windows ?? Math.round(((i.blocks || 0) + (i.skipped_slots || 0)) / 4);

/** Tooltip of a validator's score: the figures behind it. */
export function ibrlTip(r) {
  const i = r?.ibrl;
  if (!i) return IBRL_TIP;
  if (i.ibrl_score == null) return `${ibrlAbout(i)}\nEpoch ${i.epoch}: fewer than 3 leader windows measured, no score`;
  return [
    ibrlAbout(i),
    `Epoch ${i.epoch}: ${i.avg_slot_time_ms != null ? `average slot ${i.avg_slot_time_ms.toFixed(1)} ms` : 'no slot time'}${i.skipped_slots ? `, ${fmt(i.skipped_slots)} of ${fmt(i.blocks + i.skipped_slots)} slots skipped` : ''}`,
    i.low_sample ? `Only ${fmt(windowsOf(i))} leader windows, so take it with care` : '',
  ].filter(Boolean).join('\n');
}
