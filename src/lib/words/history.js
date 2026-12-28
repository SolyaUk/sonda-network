/** Words of /history. */
import { countryName, inSentence } from '../countries.js';
import { timesOf } from '../history.js';
import { cityName, day, hostName, inPlaceOf, known, link, MONTHS, monthYear, num, one, PAST, points, speaker, up } from './base.js';

const whose = (name) => (/s$/.test(name) ? `${name}'` : `${name}'s`);

/** early: src/data/past-2021.json, what the public records of those years say. */
function yearsBefore(early) {
  if (!early?.hetzner) return null;
  const { start: a, amazon, hetzner: h } = early, out = [`In ${monthYear(a.date)} there were [[${num(a.validators)}]] validators.`];
  if (amazon.third_from) out.push(`Amazon alone held more than a third of the stake from ${monthYear(amazon.third_from)} to ${monthYear(amazon.third_to)}, [[${one(amazon.most_pct)}]] at most.`);
  out.push(`In ${monthYear(h.date)} the largest provider was Hetzner, with [[${one(h.stake_pct)}]] of the stake and [[${num(h.validators)}]] of [[${num(h.network)}]] validators. On 2 November it cut off its Solana servers: an epoch later [[${one(h.after_pct)}]] of the stake was there, and Solana had not stopped.`);
  out.push(a.country[0] === h.country[0] ? `The largest country was ${inSentence(a.country[0])} both times, with [[${one(a.country[1])}]] and [[${one(h.country[1])}]].` : `The largest country was ${inSentence(a.country[0])} in ${monthYear(a.date)}, with [[${one(a.country[1])}]], and ${inSentence(h.country[0])} in ${monthYear(h.date)}, with [[${one(h.country[1])}]].`);
  out.push(`The ${link('chart since May 2021', '/history/?days=2021')} is made from public records of the Solana Foundation and Marinade Finance.`);
  return out;
}

/** months: src/data/past-months.json, one epoch of every month before our own snapshots. */
function history({ trends: t, moves, months: m, early }) {
  const own = timesOf(t?.dates || []);
  if (own.length < 3) return null;
  const old = m && m.to_epoch === t.epochs[0] - 1 ? m : null, before = old ? old.dates.length : 0, dates = [...(old?.dates || []), ...t.dates], times = [...timesOf(old?.dates || []), ...own], n = times.length - 1, none = (k) => new Array(k).fill(0);
  const a = times[0], b = times[n], sameYear = new Date(a).getUTCFullYear() === new Date(b).getUTCFullYear();
  const change = (dim) => [...new Set([...Object.keys(t.by[dim] || {}), ...Object.keys(old?.[dim] || {})])].filter(known).map(k => ({ k, all: [...(old?.[dim][k] || none(before)), ...(t.by[dim][k]?.stake_pct || none(own.length))] }))
    .map(x => ({ ...x, was: x.all[0] || 0, now: x.all[n] || 0 })).map(x => ({ ...x, d: x.now - x.was })).sort((x, y) => y.d - x.d);
  const country = change('country'), provider = change('provider'), city = change('city'), up1 = country[0], down1 = country[country.length - 1], up2 = provider[0], down2 = provider[provider.length - 1];
  const went = (x) => (x.d >= 0 ? 'grew' : 'fell'), lead = [];
  lead.push(`Between ${day(a, !sameYear)} and ${day(b)} ${inPlaceOf(whose(inSentence(up1.k)), up1.k)} share of Solana stake ${went(up1)} from [[${one(up1.was)}]] to [[${one(up1.now)}]], and ${inPlaceOf(whose(inSentence(down1.k)), down1.k)} ${went(down1)} from [[${one(down1.was)}]] to [[${one(down1.now)}]].`);
  lead.push(`Among hosting providers ${hostName(up2.k)} gained the most ([[${points(up2.d)}]] points) and ${hostName(down2.k)} lost the most ([[${points(down2.d)}]]).`);
  const fresh = (moves?.moves || []).filter(x => !x.returns), movers = new Set(fresh.map(x => x.vote)).size;
  if (fresh.length) lead.push(`[[${num(movers)}]] validators have moved to a new place since ${day(own[0], new Date(own[0]).getUTCFullYear() !== new Date(b).getUTCFullYear() || !sameYear)}, ${num(fresh.length)} moves in all.`);
  // the whole way since 2021 in four sentences; what has changed since May 2024 is then a question of its own
  const long = early?.hetzner && early.start?.provider ? [] : null;
  if (long) {
    const { start: z, hetzner: h } = early, top = (x, key) => [...x].sort((p, q) => q[key] - p[key])[0], p1 = top(provider, 'now'), c1 = top(country, 'now'), c0 = top(country, 'was');
    long.push(`${up(hostName(z.provider[0]))} hosted [[${one(z.provider[1])}]] of Solana's stake in ${monthYear(z.date)}, Hetzner [[${one(h.stake_pct)}]] in ${monthYear(h.date)}, ${hostName(p1.k)} has [[${one(p1.now)}]] today.`);
    long.push(c0.k === c1.k ? `By country ${inPlaceOf(inSentence(c1.k), c1.k)} leads with [[${one(c1.now)}]].` : `In ${monthYear(dates[0])} ${inPlaceOf(inSentence(c0.k), c0.k)} led with [[${one(c0.was)}]], now ${inPlaceOf(inSentence(c1.k), c1.k)} does with [[${one(c1.now)}]].`);
  }
  const big = (x) => [...x].sort((p, q) => q.now - p.now), place = big(city)[0], host = big(provider)[0], count = [...(old?.validators || []), ...(t.lines?.validators || [])], since = `${MONTHS[new Date(a).getUTCMonth()]}${sameYear ? '' : ` ${new Date(a).getUTCFullYear()}`}`;
  const says = [`By place ${place.d > 1 ? 'it is getting more crowded' : place.d < -1 ? 'it is getting less crowded' : 'little has changed'}: ${cityName(place.k)} had [[${one(place.was)}]] of the stake in ${since} and has [[${one(place.now)}]] now.`,
    `The largest hosting provider, ${host.k}, went from [[${one(host.was)}]] to [[${one(host.now)}]].`];
  // the two largest hosts of every epoch together: where they are now and when they had the most
  const two = times.map((_, i) => { let a1 = 0, a2 = 0; for (const x of provider) { const v = x.all[i] || 0; if (v > a1) { a2 = a1; a1 = v; } else if (v > a2) a2 = v; } return a1 + a2; }), top = Math.max(...two), past = old?.two_most, most = Math.max(top, past?.pct || 0), when = new Date(past?.pct === most ? past.date : times[two.indexOf(top)]);
  if (old && most - two[n] >= 2) says.push(`The two largest together held [[${one(most)}]] at most, in ${MONTHS[when.getUTCMonth()]} ${when.getUTCFullYear()}, and have [[${one(two[n])}]] now.`);
  if (count[0] && count[n] && count[0] !== count[n]) says.push(`The number of validators ${count[n] < count[0] ? 'fell' : 'grew'} from [[${num(count[0])}]] to [[${num(count[n])}]].`);
  // one row per month: the first epoch of it, and the newest one at the end
  const rows = [], ps = big(provider).slice(0, 6), cs = big(country).slice(0, 6);
  dates.forEach((d, i) => { if (!rows.some(q => q.m === d.slice(0, 7))) rows.push({ m: d.slice(0, 7), i }); });
  if (rows[rows.length - 1].i !== n) rows.push({ m: 'now', i: n });
  return {
    title: 'How Solana stake has moved', at: t.meta?.updated || b, epoch: t.meta?.to_epoch, lead: long || lead, asks: [['Is Solana getting more or less decentralized?', says], [`What has changed since ${since}?`, long ? lead : []], ['Where was the stake of Solana in 2021 and 2022?', yearsBefore(early) || []]].filter(([, x]) => x.length),
    table: {
      name: 'Share of stake month by month, the six largest providers and countries', columns: [['date', 'Date', (v) => day(v)], ...ps.map((x, i) => [`p${i}`, x.k, one]), ...cs.map((x, i) => [`c${i}`, countryName(x.k), one])],
      rows: rows.map(({ i }) => ({ date: dates[i], ...Object.fromEntries(ps.map((x, k) => [`p${k}`, x.all[i]])), ...Object.fromEntries(cs.map((x, k) => [`c${k}`, x.all[i]])) })), named: Object.fromEntries([...ps.map((x, i) => [`p${i}`, x.k]), ...cs.map((x, i) => [`c${i}`, countryName(x.k)])]),
    },
  };
}

export const PAGES = {
  '/history/': { file: 'history', read: { trends: `${PAST}trends`, moves: `${PAST}moves` }, say: history },
};
export const wordsOf = speaker(PAGES);
