/**
 * What it costs Solana that its validators do not stand in one place: how long a turn of four
 * blocks takes by the city of its leader, timed on the chain (epochs/<cluster>/pace.json, contract
 * R15.52). Milliseconds next to the city with the most turns. Only numbers and strings here.
 */
/** The last epochs together: { cost, turn, base, cities }, the city with the most turns first, then the shortest turns; same = its range covers nothing at all, so the turns there are no longer. null when there is no such file. */
export function paceOf(doc) {
  const t = doc?.together, cities = (t?.cities || []).filter(c => c.city && Number.isFinite(c.value));
  if (!(t?.cost_pct?.value > 0) || cities.length < 3) return null;
  return { cost: t.cost_pct, turn: t.turn_ms, base: cities[0], cities: [cities[0], ...cities.slice(1).map(c => ({ ...c, same: c.low <= 0 && c.high >= 0 })).sort((a, b) => a.value - b.value)], from: t.from_epoch, to: t.to_epoch };
}
/** The cost of every epoch: { dates, values, off (half of the range of 95% certainty), epochs }; null while there are too few to call it a line. */
export function paceLine(doc, least = 8) {
  const list = (doc?.epochs || []).filter(e => e.cost_pct?.[0] != null && e.date);
  return list.length < least ? null : { dates: list.map(e => e.date), values: list.map(e => e.cost_pct[0]), off: list.map(e => e.cost_pct[1] ?? 0), epochs: list.map(e => e.epoch) };
}
