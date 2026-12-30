/**
 * How much stake starts and stops working at the end of every epoch, since May 2024: epochs/mainnet-beta/stake_flow.json (contract R17.40),
 * the record that the chain keeps for 512 epochs. Whose stake it is and where it goes is not in it, and is not said. Stake that changes
 * its validator is in both: it leaves at the end of one epoch and comes at the end of the next. Only numbers here, no page.
 */
/** { limit, list: [{ epoch, date, t, active, coming, leaving, out }] }, out in per cent of all stake; null without the file. */
export function flowOf(doc) {
  if (!doc?.dates?.length || !doc.active_sol || !doc.leaving_sol) return null;
  // a day that is not known is taken as the day after the one before it
  const days = doc.dates.reduce((a, d) => [...a, d || (a.length ? new Date(Date.parse(a.at(-1)) + 86400000).toISOString().slice(0, 10) : null)], []);
  return { limit: doc.meta?.limit_pct ?? 9, list: days.map((date, i) => ({ epoch: doc.from_epoch + i, date, t: Date.parse(`${date}T00:00:00Z`), active: doc.active_sol[i], coming: doc.coming_sol[i], leaving: doc.leaving_sol[i], out: (100 * doc.leaving_sol[i]) / doc.active_sol[i] })) };
}
/** The epoch at the end of which the most left, as a share of all stake, and those in which more wanted to leave than may. */
export const mostLeft = (flow) => flow.list.reduce((a, x) => (x.out > a.out ? x : a)), overLimit = (flow) => flow.list.filter(x => x.out > flow.limit);
const sumOf = (list) => ({ epochs: list.length, coming: list.reduce((a, x) => a + x.coming, 0), leaving: list.reduce((a, x) => a + x.leaving, 0) });
/** What came and what left between the beginning of one epoch and that of another: { epochs, coming, leaving }; null when one of them is missing. */
export function flowBetween(flow, from, to) {
  const list = flow ? flow.list.filter(x => x.epoch >= from && x.epoch < to) : [];
  return list.length && list.length === to - from ? sumOf(list) : null;
}
/** The same for the epochs that began in the last days of the record; date: the day on which the first of them began. */
export function flowOfDays(flow, days) { const list = flow.list.filter(x => x.t > flow.list.at(-1).t - days * 86400000); return { ...sumOf(list), date: list[0].date }; }
/** Month by month: [{ month: '2024-05', epochs, coming, leaving, whole }]; the first one and the last one are not whole. */
export function flowMonths(flow) {
  const by = new Map();
  for (const x of flow.list) by.set(x.date.slice(0, 7), [...(by.get(x.date.slice(0, 7)) || []), x]);
  return [...by].map(([month, list], i) => ({ month, ...sumOf(list), whole: i > 0 && i < by.size - 1 }));
}
