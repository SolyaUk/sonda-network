/**
 * Who still votes after half a year and after a year: epochs/mainnet-beta/survival.json (contract
 * R15.45), mainnet since May 2024. For the first epoch of every month everybody that voted with
 * 1,000 SOL or more is taken, and it is seen who votes 90, 180 and 365 days later.
 * Only numbers and strings here, no page.
 */
export const LINE_SOL = 100000;   // below it more than half of them are gone in a year
const sum = (rows, key) => rows.reduce((a, r) => a + r[key], 0), of = (still, all) => (all ? Math.round((100 * still) / all) : null);

/** The last year that is over: { from, to, all, small, large, rows }, small and large by LINE_SOL, each { validators, still, pct }; null without it. */
export function lastYear(doc) {
  const y = doc?.latest?.['365'], rows = y?.by_size;
  if (!rows?.length || !doc.sizes.includes(LINE_SOL)) return null;
  const part = (list) => ({ validators: sum(list, 'validators'), still: sum(list, 'still_there'), pct: of(sum(list, 'still_there'), sum(list, 'validators')) });
  const small = part(rows.filter(r => r.from_sol < LINE_SOL)), large = part(rows.filter(r => r.from_sol >= LINE_SOL));
  return small.validators && large.validators ? { from: y.from, to: y.to, all: part(rows), small, large, rows } : null;
}

/** Of those that voted in the first epoch of each month, how many still did a year later: [{ date, epoch, validators, still, pct }]. */
export function yearsLater(doc) {
  const m = doc?.months;
  return (m?.dates || []).map((date, i) => { const still = m.still_there['365'][i], n = still && m.validators[i].reduce((a, v) => a + v, 0), k = still && still.reduce((a, v) => a + v, 0); return n ? { date, epoch: m.epochs[i], validators: n, still: k, pct: of(k, n) } : null; }).filter(Boolean);
}

/**
 * By place, next to others of the same size elsewhere: { year, days, rows: [{ kind, key, country_code, validators, pct, by, low, high, clear }] }.
 * The last year of starts that is known for a whole year, or half a year of our own record.
 */
export function byPlace(doc) {
  const years = Object.entries(doc?.places_by_year || {}).filter(([, x]) => x['365']?.continents?.length).sort((a, b) => b[0] - a[0]), [year, set] = years[0] ? [years[0][0], years[0][1]['365']] : [null, doc?.places?.['180']];
  if (!set?.continents) return null;
  const row = (kind, key) => (r) => ({ kind, key: r[key], country_code: r.country_code || null, validators: r.validators, pct: r.pct, by: r.difference, low: r.low, high: r.high, clear: r.low > 0 || r.high < 0 });
  return { year, days: year ? 365 : 180, rows: [...set.continents.map(row('continent', 'continent')), ...(set.countries || []).map(row('country', 'country_code')), ...(set.cities || []).map(row('city', 'city'))] };
}
