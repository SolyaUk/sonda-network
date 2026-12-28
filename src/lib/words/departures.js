/** Words of /departures. */
import { dayOf, departuresOf } from '../departures.js';
import { day, hm, hostName, link, list, many, num, one, PAST, SITE, speaker, spell, TIMES, two, up, word } from './base.js';

/** "10.2%", but "8.75%": two digits where the share is a part of one that is told next to it. */
const fine = (v) => `[[${v.toFixed(2).replace(/0$/, '')}%]]`;

/** 234 minutes: "almost four hours" */
const roughly = (minutes) => { const h = Math.max(1, Math.round(minutes / 60)); return minutes < 50 ? `${Math.round(minutes)} minutes` : `${minutes < h * 60 - 3 ? 'almost ' : minutes > h * 60 + 3 ? 'more than ' : ''}${h === 1 ? 'an hour' : `${word(h)} hours`}`; };

function departures({ departures: doc }) {
  const all = departuresOf(doc);
  if (!all.length) return null;
  const by = (e) => `${hostName(e.provider)} on ${day(e.start * 1000, false)}`, years = [...new Set(all.map(e => dayOf(e).slice(0, 4)))], old = [...all].reverse(), told = all.find(e => e.told?.advice), asks = [];
  for (const e of all) {
    const t = e.told, w = e.wave, until = dayOf({ start: e.end }) === dayOf(e) ? hm(e.end * 1000) : `${hm(e.end * 1000)} on ${day(e.end * 1000, false)}`, slot = (k) => (t ? `${k}-${e.id}` : undefined), top = [...e.to].sort((a, b) => b.stake_pct - a.stake_pct)[0], most = [...e.to].sort((a, b) => b.validators - a.validators)[0];
    const at = `[[${num(e.before.validators)}]] Solana validators with [[${one(e.before.stake_pct)}]] of all stake stood there${t?.first ? ` ${t.first}` : ''}.`;
    const wave = w && w.stake_pct >= 0.6 * e.left.stake_pct && w.to > w.from ? `Between [[${hm(w.from * 1000)}]] and [[${hm(w.to * 1000)}]] ${spell(w.validators)} of them${w.operators > 0 && w.operators < w.validators ? `, run by ${w.operators === 1 ? 'one operator' : `${word(w.operators)} operators`},` : ''} moved ${fine(w.stake_pct)} of all stake to other providers.` : null;
    const total = `From [[${hm(e.start * 1000)}]] to [[${until}]] UTC [[${num(e.left.validators)}]] of them with [[${one(e.left.stake_pct)}]] of all stake left, run by about ${num(e.left.operators)} operators.`;
    asks.push([`What happened at ${e.provider} on ${day(e.start * 1000)}?`, [at, ...(t?.first ? [] : t?.then || []), wave || total, ...(t?.first ? t.then : [])], slot('what')]);
    if (t?.felt) asks.push([`Did Solana feel it on ${day(e.start * 1000, false)}?`, t.felt, slot('felt')]);
    const away = e.away_a_day_later;
    if (top) asks.push([`Where did the validators of ${e.provider} go?`, [away ? `A day later [[${num(away.validators)}]] validators with [[${one(away.stake_pct)}]] of all stake were gone.` : '', top.provider === most.provider ? `${hostName(top.provider)} got the most: ${many(top.validators, 'validator')} with [[${one(top.stake_pct)}]].` : `${hostName(top.provider)} got the most stake, ${hostName(most.provider)} the most validators.`].filter(Boolean), slot('where')]);
  }
  asks.push(['How will I know next time?', [`The ${link('SONDA channel on Telegram', 'https://t.me/sonda_network_events')} writes within a minute when validators start to leave a provider, when a provider goes dark and when it is back.`, `Tested on seven months of records, the rule fired twice and never for nothing.`, ...(told ? [`On ${day(told.start * 1000, false)} that would have been at [[${hm(told.noticed * 1000)}]], ${roughly((told.told.advice / 1000 - told.noticed) / 60)} before the company's advice.`] : [])], 'next']);
  return {
    title: 'When validators leave a hosting provider all at once', at: doc.meta?.updated, epoch: doc.meta?.epoch ?? null,
    about: `${years.length === 1 ? `${up(TIMES[all.length] || `${num(all.length)} times`)} in ${years[0]}` : `${up(TIMES[all.length] || `${num(all.length)} times`)} since May 2026`}: ${all.length > 4 ? `the last time from ${by(all[0])}` : list(old.map((e, i) => `from ${years.length > 1 && dayOf(e).slice(0, 4) !== dayOf(old[i - 1] || e).slice(0, 4) ? `${hostName(e.provider)} on ${day(e.start * 1000)}` : by(e)}`))}.`,
    lead: ['SONDA now looks for it every minute and says so in its Telegram channel.'],
    asks,
    table: {
      name: 'Hours in which a host was left', columns: [['provider', 'Provider'], ['date', 'Date'], ['first_left', 'First left, UTC'], ['validators_left', 'Validators left', num], ['stake_left_pct', 'Their stake', one], ['operators', 'Operators, about', num], ['stake_before_pct', 'Stake there before', one], ['stake_after_pct', 'Stake there after', one], ['went_to', 'Went to']],
      rows: all.map(e => ({ provider: e.provider, date: dayOf(e), first_left: hm(e.start * 1000), rule_fired: hm(e.noticed * 1000), last_left: new Date(e.end * 1000).toISOString().slice(0, 16).replace('T', ' '), validators_left: e.left.validators, stake_left_pct: two(e.left.stake_pct), operators: e.left.operators, away_a_day_later: e.away_a_day_later?.validators ?? null, validators_before: e.before.validators, stake_before_pct: two(e.before.stake_pct), validators_after: e.after?.validators ?? null, stake_after_pct: two(e.after?.stake_pct ?? null), went_to: e.to.map(x => `${x.provider} ${x.validators}`).join(', '), page: `${SITE}/departures/${e.told ? `#${e.id}` : ''}` })),
    },
  };
}

export const PAGES = {
  '/departures/': { file: 'departures', read: { departures: `${PAST}departures` }, say: departures },
};
export const wordsOf = speaker(PAGES);
