/**
 * What a second server is for: epochs/mainnet-beta/updates.json (contract R16.9), from the records of
 * every minute since 25 May 2026, of the validators that vote now.
 *   all, months[] = { updates, spare_pct, over_a_spare, in_place: { updates, unseen_pct, minutes, tenth_longest_min } }
 *   over_a_spare = { of, always, sometimes, never }: how many take their updates over a second server
 *   without_an_update = { longer_than_min, always, sometimes, never: { validators, long_outages, a_year, had_one_pct,
 *     minutes, hours_a_year, tenth_most_hours_a_year } }: how long they were offline when no update was near
 * A break shorter than a minute is not seen, so "not seen offline" and never "no downtime".
 * For the page, its words and the tools for assistants, so nothing of a browser is in here.
 */
export const WAYS = [['always', 'always over a spare'], ['sometimes', 'sometimes'], ['never', 'never']];
/** The months with enough restarts to speak of one in the middle: [{ month, minutes, updates }]. */
export const restarts = (file, least = 50) => (file?.months || []).filter(m => m.in_place?.updates >= least && m.in_place.minutes != null).map(m => ({ month: m.month, minutes: m.in_place.minutes, updates: m.in_place.updates }));
/** What failures without an update did to the three groups, null in an older file. */
export function failures(file) {
  const w = file?.without_an_update;
  return w && WAYS.every(([k]) => w[k]?.a_year != null && w[k].hours_a_year != null) ? WAYS.map(([key, name]) => ({ key, name, ...w[key] })) : null;
}
/** 0.18 -> "11 minutes", 1.8 -> "1.8 hours", 121 -> "5 days" */
export function spell(hours) {
  const m = Math.round(hours * 60);
  return hours < 1 ? `${m} ${m === 1 ? 'minute' : 'minutes'}` : hours < 10 ? `${+hours.toFixed(1)} hours` : hours < 72 ? `${Math.round(hours)} hours` : `${Math.round(hours / 24)} days`;
}
/** How many times out of a year it happens: 0.53 -> "once in two years", 1.11 -> "once a year", 2.39 -> "2.4 times a year" */
export const often = (a) => (a >= 1.5 ? `${+a.toFixed(1)} times a year` : a >= 0.75 ? 'about once a year' : a >= 0.4 ? 'about once in two years' : 'less than once in two years');
/** The share of a year that some hours are, in percent. */
export const ofYear = (hours) => (100 * hours) / 8766;
