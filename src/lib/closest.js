/**
 * How close mainnet has come to a stop: the field `offline` of epochs/<cluster>/halts.json (contract
 * R16.7), { typical_pct, ordinary_day_pct, days: [[date, the largest share of the stake that was
 * silent at one time, when]] }, day by day since 25 May 2026.
 *
 * What stops the network has changed: until 21 October 2026 a third of the stake, since then 40%, and
 * from 20% on a block becomes final in two rounds of votes and not in one.
 */
/** The day of the switch to Alpenglow. */
export const CHANGED = Date.UTC(2026, 9, 21);
export const THIRD = 100 / 3;
export const stopAt = (t) => (t < CHANGED ? THIRD : 40);
const at = (d) => Date.parse(`${d}T00:00Z`), MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "12 August", "25 May 2026" */
export const dayMonth = (t) => `${new Date(t).getUTCDate()} ${MONTHS[new Date(t).getUTCMonth()]}`;
export const fullDay = (t) => `${dayMonth(t)} ${new Date(t).getUTCFullYear()}`;
/** The day, with its year once that is not the year of now. */
export const dayNow = (t) => (new Date(t).getUTCFullYear() === new Date().getUTCFullYear() ? dayMonth(t) : fullDay(t));
export const pct1 = (v) => `${v > 0 && v < 0.05 ? '<0.1' : v.toFixed(1)}%`;

/** { from, ordinary, days: [{ t, v, when }], worst }, null without the field or with less than a month of it. */
export function closest(file) {
  const o = file?.offline, days = (o?.days || []).filter(d => d[1] != null).map(([d, v, when]) => ({ t: at(d), v, when: when * 1000 }));
  if (days.length < 30) return null;
  return { from: days[0].t, ordinary: o.ordinary_day_pct ?? [...days].sort((a, b) => a.v - b.v)[days.length >> 1].v, days, worst: days.reduce((a, b) => (b.v > a.v ? b : a)), change: days.find(d => d.t === CHANGED) || null };
}
/** What it says, sentence by sentence; [[ ]] around the figures. */
export function closestSays(c) {
  const early = c.worst.t < CHANGED, when = dayNow(c.worst.t);
  return [`On an ordinary day [[${pct1(c.ordinary)}]] of the stake is offline at the worst moment.`, `The worst day since ${fullDay(c.from)} was ${when}, when [[${pct1(c.worst.v)}]] was offline at once.`, early ? 'A third would have stopped the network by the rules of that time, now it takes 40%.' : 'It takes 40% to stop the network.'];
}
