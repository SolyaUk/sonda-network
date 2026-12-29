/** Words of /decentralization. */
import { change } from '../decisions.js';
import { continentOf, countryName, inSentence, townName } from '../countries.js';
import { epochOn, failureOf, halfYears, kmBetween, notHalf, placeOfMiddle, STOPS } from '../decentralization.js';
import { paceOf } from '../pace.js';
import { joinLines, pastLines } from '../past-lines.js';
import { C, cityLink, cityName, coefficient, day, hostName, inPlaceOf, known, link, list, monthYear, NOW, num, one, PAST, shares, speaker, up, word } from './base.js';

/** [year, number of the epoch that ran when it began], every year after the first epoch. */
const januaries = (dates) => { const out = []; for (let y = +dates[0].slice(0, 4) + 1; y <= +dates[dates.length - 1].slice(0, 4); y++) out.push([y, epochOn(dates, `${y}-01-01`)]); return out; };
const flat = (n) => Math.round(n / 10) * 10;

/** past: src/data/past-lines.json or the same made of past.json, every epoch before our own snapshots; early: src/data/past-2021.json, the years before those. */
/** What the distance between validators costs the network, and whom it costs nothing. */
export function distanceText(pace, s) {
  const p = paceOf(pace);
  if (!p) return [];
  const far = p.cities[p.cities.length - 1], over = p.cities.find(c => c.city === 'New York' && c !== far), v = s.metrics.validators, europe = Object.entries(v.stake_by_country || {}).filter(([cc]) => continentOf(cc) === 'EU').reduce((a, [, x]) => a + x, 0), next = [...(s.metrics.upgrades?.queue || []), ...(s.metrics.upgrades?.later || [])].find(f => /fast leader handover/i.test(f.title || '')), at = (c) => inPlaceOf(townName(c.city), c.country_code);
  return [`[[${p.cost.value.toFixed(1)}%]] of its time.`, `A leader can start only when 60% of the stake has signed the block before its own${europe > 50 ? `, and [[${one(europe)}]] of the stake is in Europe, so the signatures have to travel` : ''}.`, `A turn of four blocks led from ${at(far)} takes [[${num(far.value)} ms]] longer than one led from ${at(p.base)}${over ? `, from ${at(over)} [[${num(over.value)} ms]] longer` : ''}.`, 'SONDA times it on the chain in every epoch.', `A validator far away loses ${link('no vote rewards', '/moving/')} by it.`,
    ...(next ? [`An upgrade on its way, ${link('fast leader handover', '/upgrades/#later')}, is to let a leader start without that wait: the first epoch after it will show here how much it saves.`] : [])];
}

/** The last epoch before the switch next to today: how many hold a third, how many there are. */
function sinceAlpenglow(s, t, now) {
  const i = t.epochs.indexOf((s.consensus?.activation_epoch ?? 0) - 1), then = t.lines?.nakamoto_validator?.[i], had = t.lines?.validators?.[i];
  if (i < 0 || !then || !had) return [];
  return [...(Math.abs(now - then) < 2 ? [now === then ? 'No.' : 'Hardly.'] : []), `On ${day(t.dates[i])}, the day before the switch, [[${num(then)}]] validators held a third of Solana's stake, and it is [[${num(now)}]] today.`, `There were [[${num(had)}]] validators then and there are [[${num(s.metrics.validators.total)}]] now.`];
}

function decentralization({ summary: s, trends: t, past, early, pace }) {
  const v = s.metrics.validators, n = Object.fromEntries(['validator', 'provider', 'city', 'country'].map(k => [k, coefficient(s, k)])), city = shares(v.stake_by_city), provider = shares(v.stake_by_provider), country = Object.fromEntries(shares(v.stake_by_country));
  if (!n.validator || !n.provider || !n.city || city.length < 3 || provider.length < 3 || !t?.epochs?.length) return null;
  const old = past && past.epochs[past.epochs.length - 1] === t.epochs[0] - 1 ? past : null, dates = [...(old?.dates || []), ...t.dates], at = halfYears(dates), a = old?.epochs.length || 0;
  const L = joinLines(old, pastLines(t, at.map(i => i - a))), end = dates.length - 1, start = monthYear(dates[0]), them = (x, one_, more) => (x === 1 ? `[[one]] ${one_}` : `[[${word(x)}]] ${more}`);
  const lead = [`On ${day(s.timestamp)}, [[${num(n.validator)}]] validators together hold a third of Solana's stake.`,
    `So ${n.provider === 1 ? 'does' : 'do'} ${them(n.provider, `hosting provider, ${hostName(provider[0][0])}`, 'hosting providers')}, and so ${n.city === 1 ? 'does' : 'do'} ${them(n.city, `city, ${cityLink(city[0][0])}`, 'cities')}.`];
  const line = `A third of the stake is with ${num(n.validator)} validators, or ${n.provider === 1 ? 'one hosting provider' : `${word(n.provider)} hosting providers`}, or ${n.city === 1 ? 'one city' : `${word(n.city)} cities`}.`;
  if (L.third_validator[0]) lead.push(`In ${start} it took [[${num(L.third_validator[0])}]] validators, ${them(L.third_provider[0], 'provider', 'providers')} and ${them(L.third_city[0], 'city', 'cities')}.`);

  // where the stake went: the two largest cities together and the country that lost the most
  const moved = [], [c1, c2] = city, first = L.first, was = (key) => first.city[key]?.[1] || 0, ccs = [c1, c2].map(([key]) => key.slice(-2));
  const lost = Object.entries(first.country).map(([cc, x]) => ({ cc, was: x[1], now: country[cc] || 0 })).sort((p, q) => (p.now - p.was) - (q.now - q.was))[0];
  if (c1[1] + c2[1] - was(c1[0]) - was(c2[0]) >= 5 && ccs.every(cc => continentOf(cc) === 'EU')) moved.push('To two cities in Europe.');
  moved.push(`${cityLink(c1[0])} and ${cityLink(c2[0])} had [[${one(was(c1[0]) + was(c2[0]))}]] of the stake in ${start} and have [[${one(c1[1] + c2[1])}]] now.`);
  if (lost && lost.was - lost.now >= 2) moved.push(`The share of ${inPlaceOf(inSentence(lost.cc), lost.cc)} fell from [[${one(lost.was)}]] to [[${one(lost.now)}]].`);

  const jan = januaries(dates), counts = v.country_distribution || {}, change = Object.keys({ ...first.country, ...counts }).filter(known).map(cc => ({ cc, was: first.country[cc]?.[0] || 0, now: counts[cc] || 0 })).sort((p, q) => (p.now - p.was) - (q.now - q.was)), less = change[0], more = change[change.length - 1];
  const many_ = [`[[${num(v.total)}]] are online on ${day(s.timestamp)}.`, `There were ${list([`[[${num(L.validators[0])}]] in ${start}`, ...jan.map(([y, i]) => `[[${num(L.validators[i])}]] in January ${y}`)])}.`];
  if (less.now < less.was) many_.push(`${up(inSentence(less.cc))} lost the most, from [[${num(less.was)}]] to [[${num(less.now)}]].`);
  if (more.now > more.was && first.country[more.cc]) many_.push(`${up(inSentence(more.cc))} grew from [[${num(more.was)}]] to [[${num(more.now)}]].`);

  // most are gone since there were the most of them, and not one by one
  const fewer = [], waves = early?.waves || [];
  if (early?.most && early.most.validators > v.total * 1.5) {
    const [w1, w2] = waves, rest = Math.round((early.most.validators - v.total - waves.reduce((x, w) => x + w.validators, 0)) / 100) * 100, years = (Date.parse(s.timestamp) - Date.parse(early.most.date)) / (365.25 * 86400000);
    if (w1 && w2) fewer.push('Most of them did not leave one by one.');
    fewer.push(`At its highest, in ${+early.most.date.slice(8) > 20 ? 'late ' : +early.most.date.slice(8) < 11 ? 'early ' : ''}${monthYear(early.most.date)}, Solana had [[${num(early.most.validators)}]] validators.`);
    if (w1 && w2) fewer.push(`[[${num(w1.validators)}]] of them went ${w1.from.slice(0, 7) === w1.to.slice(0, 7) ? `between ${+w1.from.slice(8)} and ${+w1.to.slice(8)} ${monthYear(w1.to)}` : `in ${w1.when}`} and about [[${num(w2.validators)}]] more in ${w2.when}.`, `Nearly all took a commission of 99 or 100% and lived on the same kind of stake, about 8,700 SOL each, and ${link('when it was withdrawn', 'https://solana.com/news/validator-health-report-october-2023')}, they were gone.`);
    if (rest > 0) fewer.push(`The other [[${num(rest)}]] left over ${years % 1 > 0.7 ? `almost ${word(Math.ceil(years))}` : `more than ${word(Math.floor(years))}`} years: see ${link('how much stake it takes to stay', '/validator-earnings/')}.`);
  }

  // 2026 by itself, for those who come from an article that says "half"
  const [in25, in26] = ['2025', '2026'].map(y => L.validators[epochOn(dates, `${y}-01-01`)]), over = dates[end] >= '2027', left = over ? L.validators[epochOn(dates, '2026-12-31')] : v.total, half2026 = in25 && in26 > left ? notHalf({ before: in25, begun: in26, end: left, over }, link) : [];

  const mid = L.centre[end], mid0 = L.centre[0], half = L.half_km[end], half0 = L.half_km[0], middle = [];
  if (mid) middle.push(`If every staked SOL were a weight on the globe, it would balance ${placeOfMiddle(mid)}.`);
  if (mid && mid0 && end > 200) middle.push(`In ${start} that point was ${placeOfMiddle(mid0)}, [[${num(flat(kmBetween(mid0, mid)))} km]] away.`);
  if (half) middle.push(`Half of the stake now stands within [[${num(flat(half))} km]] of Frankfurt${half0 && Math.abs(half0 - half) > 50 ? `; in ${start} it took [[${num(flat(half0))} km]]` : ''}.`);

  const sets = [[provider[0][0], provider[0][1]], [cityName(c1[0]), c1[1]]], slow = sets.filter(([, p]) => failureOf(p) === 'slow'), stop = sets.filter(([, p]) => failureOf(p) === 'stop'), two_ = provider[0][1] + provider[1][1], said = (x) => list(x.map(([name, p], i) => `${name} ${i ? '' : 'has '}[[${one(p)}]]`));
  const fails = ['A block becomes final in one round of votes when 80% of the stake answers, and in two rounds when 60% does.', 'If 20% goes silent, finality gets slower. If 40% does, it stops until enough of the stake is back.'];
  if (stop.length) fails.push(`${said(stop)}: without ${stop.length > 1 ? 'either of them' : 'it'} finality would stop.`);
  if (slow.length) fails.push(`${said(slow)}: without ${slow.length > 1 ? 'either of them' : 'it'} finality would be slower, and it would not stop.`);
  if (!stop.length && two_ >= STOPS) fails.push(`The two largest providers, ${provider[0][0]} and ${provider[1][0]}, could stop it together: they have [[${one(two_)}]].`);

  // one in six of those who voted at the start still does
  const still = early?.still, part = still && Math.round(still.of / still.now);
  if (part > 1) many_.splice(2, 0, `One in ${word(part)} of the validators of ${monthYear(still.date)} still votes.`);
  const first_ = early?.start, before = first_?.provider ? [`Worse and better. In ${monthYear(first_.date)} one provider, ${hostName(first_.provider[0])}, had [[${one(first_.provider[1])}]] of the stake${first_.provider[1] > 100 / 3 ? ', enough to stop the network by itself' : ''}.`, ...(early.best?.length ? [`The stake was spread best in ${list(early.best.map(m => `${early.best.length > 1 && m === early.best.at(-1) ? 'in ' : ''}${monthYear(m)}`))}.`] : [])] : [];
  const z = early?.hetzner, happened = z ? [`Yes, ${link('Hetzner did', '/outages/#close-calls')} on 2 November 2022.`, `It had [[${one(z.stake_pct)}]] of the stake and [[${num(z.validators)}]] of [[${num(z.network)}]] validators. An epoch later [[${one(z.after_pct)}]] of the stake was still there, the rest had found other places, and Solana did not stop.`] : [];

  const row = (M, i) => ({ date: dates[i], epoch: M.epochs[i], validators: M.validators[i], third_validator: M.third_validator[i], third_provider: M.third_provider[i], third_city: M.third_city[i], third_country: M.third_country[i],
    ...Object.fromEntries(['provider', 'city', 'country'].flatMap(k => { const x = M.top[k][i]; return [[`largest_${k}`, x ? (k === 'country' ? countryName(M.names[k][x[0]]) : k === 'city' ? cityName(M.names[k][x[0]]) : M.names[k][x[0]]) : null], [`largest_${k}_pct`, x ? x[1] : null]]; })), centre_lat: M.centre[i]?.[0] ?? null, centre_lon: M.centre[i]?.[1] ?? null, half_km: M.half_km[i], stake_sol: M.stake_sol[i] });
  return {
    title: 'How decentralized is Solana?', about: line, lead,
    asks: [['Where did the stake move?', moved, 'moved'], ['How many validators does Solana have?', many_, 'count'], ['Why did Solana lose most of its validators?', fewer, 'fewer'], ['Did Solana lose half of its validators in 2026?', half2026, 'half-2026'], ['Did Alpenglow change who holds the stake?', sinceAlpenglow(s, t, n.validator)], ['How was it before?', before], ['Where is the middle of Solana?', middle, 'middle'], ['What does distance cost Solana?', distanceText(pace, s), 'distance'], ['What happens if one of them fails?', fails, 'fails'], ['Has a hosting provider ever cut Solana off?', happened, 'happened']].filter(([, x]) => x.length),
    table: {
      name: 'How many hold a third of the stake', columns: [['date', 'Date', (d) => day(d)], C.validators, ['third_validator', 'Validators with a third', num], ['third_provider', 'Providers', num], ['third_city', 'Cities', num], ['third_country', 'Countries', num], ['largest_provider_pct', 'Largest provider', one], ['largest_city_pct', 'Largest city', one]],
      rows: at.map(i => row(L, i)),
      // every epoch, for the CSV only: a function has little time for a page
      since: start, history: () => { const M = joinLines(old, pastLines(t)); return dates.map((_, i) => row(M, i)); },
    },
  };
}

export const PAGES = {
  '/decentralization/': { file: 'decentralization', read: { summary: `${NOW}network_summary`, trends: `${PAST}trends`, pace: `?${PAST}pace` }, say: decentralization },
};
export const wordsOf = speaker(PAGES);
