/** Words of /best-days: on which days blocks brought validators the most, and what happened then. */
import { STAKE_THEN } from '../../data/best-days.js';
import { WHOLE_FEE } from '../all-earnings.js';
import { bestDays } from '../best-days.js';
import { day, link, monthYear, MONTHS, NOW, num, PAST, speaker, stakeOf } from './base.js';

/** "19 to 21 January 2025", "30 June to 2 July 2026" */
export function span({ t, end }) {
  const a = new Date(t), b = new Date(end), same = a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear();
  return `${a.getUTCDate()}${same ? '' : ` ${MONTHS[a.getUTCMonth()]}${a.getUTCFullYear() === b.getUTCFullYear() ? '' : ` ${a.getUTCFullYear()}`}`} to ${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
}
const about = (v) => num(Math.round(v / 100) * 100), KIND = { coin: 'a memecoin', drop: 'a token given away', market: 'all of crypto', rule: 'a new rule' }, SAMPLE = 100000;

function best({ income, axis, summary: s }) {
  const b = bestDays(income, axis);
  if (!b) return null;
  const { top, now, two } = b, news = b.events.filter(e => e.kind !== 'rule'), coins = news.filter(e => e.kind === 'coin').length, of = (m) => b.months.find(x => x.month === m).sol, stake = s && stakeOf(s);
  const each = (sol, all) => { const v = (sol * SAMPLE) / all; return v >= 10 ? num(v) : v.toFixed(1); };
  return {
    title: 'What were the best days for Solana validators?', about: 'What the blocks brought them a day since January 2024, and what happened then.',
    lead: [`From [[${span(top)}]] blocks brought validators [[${about(top.sol)} SOL]] a day, as much as [[${Math.round(b.fits)}]] days bring now.`, ...(top.epoch === 729 ? ['It was the weekend of two coins, TRUMP and MELANIA.'] : [])],
    asks: [
      ['When were the best days?', [`The [[${num(two.epochs)}]] best epochs of all were in two months: ${monthYear(two.months[0])}, with [[${about(of(two.months[0]))} SOL]] a day on average, and ${monthYear(two.months[1])}, with [[${about(of(two.months[1]))}]].`, `Now it is [[${about(now)}]].`], 'when'],
      ['What happened on the days that stood out?', ['These are the news of the day, each with its source. SONDA does not prove that one caused the other.'], 'cause'],
      ['Why would news bring validators more?', ['When many want to trade at once, they pay more to be first, and that fee goes to the validator who builds the block.', 'Whether it was this news or something else on the same day, a chart cannot tell.']],
      ['Was it always a memecoin?', [`[[${num(coins)}]] of these [[${num(news.length)}]] days began with one.`, ...(news.length - coins === 4 ? ['One was a token that Jupiter gave away, one the price of SOL at its record, and two were tariffs of the United States.'] : [])], 'coins'],
      ...(stake ? [['What does such a day bring to one validator?', [`Blocks go by stake. With ${num(SAMPLE)} SOL of it the best days brought about [[${each(top.sol, STAKE_THEN.sol)} SOL]] each, and a day now brings about [[${each(now, stake)}]].`, `${link('What yours earns', '/validator-earnings/')}, epoch by epoch.`], 'one']] : []),
      ['What is counted?', ['The part of the fees in all blocks that validators keep, for each epoch, divided by its length. Counted by Trillium.', `Until ${day(WHOLE_FEE.at)} ${link('half of every priority fee was burned', WHOLE_FEE.href)}, so before that day people paid more than this page shows.`, 'The tips of Jito are not here: most of them go to stakers.']],
      ['What was the best day lately?', [`In the last 90 days it was ${span(b.lately)}, with [[${about(b.lately.sol)} SOL]] a day${b.lately.times ? `, [[${b.lately.times.toFixed(1)}]] times as much as on a usual day then` : ''}.`]],
    ],
    table: {
      name: 'The days that stood out', columns: [['from', 'From', day], ['to', 'To', day], ['epoch', 'Epoch', String], ['sol_a_day', 'SOL a day', num], ['times_the_usual', 'Times the usual', (v) => v.toFixed(1)], ['place_of_all_epochs', 'Place', num], ['what', 'What happened'], ['began_with', 'Began with']],
      rows: b.events.map(e => ({ from: new Date(e.t).toISOString(), to: new Date(e.end).toISOString(), epoch: e.epoch, sol_a_day: Math.round(e.sol), times_the_usual: Math.round(e.times * 100) / 100, place_of_all_epochs: e.place, what: e.says, began_with: KIND[e.kind], source: e.source[1] })),
      // every epoch, for the CSV only
      since: monthYear(new Date(b.days[0].t).toISOString().slice(0, 7)), history: () => { const at = new Map(b.events.map(e => [e.epoch, e.says])); return b.days.map(x => ({ from: new Date(x.t).toISOString(), epoch: x.epoch, sol_a_day: Math.round(x.sol * 10) / 10, what: at.get(x.epoch) ?? null })); },
    },
  };
}

export const PAGES = {
  '/best-days/': { file: 'best-days', read: { summary: `${NOW}network_summary`, income: `${PAST}income`, axis: `${PAST}series/axis` }, say: best },
};
export const wordsOf = speaker(PAGES);
