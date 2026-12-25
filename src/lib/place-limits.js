/** When a place can be judged, and when it is called steady: the same for the page, the pictures and the words of /where/. */
export const ENOUGH = 3;      // validators watched for a month, fewer say little about a place
export const STEADY = 10;     // minutes offline in 90 days
export const YEARS = 730;     // days without a common outage that are worth a sentence

/** Common outages in a place since December 2024, or since we watch it ourselves where nobody could be judged before: { events, days, long }. null for a place that is too new. */
export const togetherIn = (r) => (r.since_2024 ? { events: r.since_2024.events, days: r.since_2024.days, long: true } : r.events == null ? null : { events: r.events, days: null, long: false });
