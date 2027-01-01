/** Words of /compare. */
import { pctShort, readCards } from '../cards.js';
import { fromCard, quarters, usualCommission } from '../compare.js';
import { mevYear } from '../earnings.js';
import { day, link, NOW, num, speaker } from './base.js';

function sideBySide({ summary: s, cards }) {
  const v = s?.metrics?.validators, all = readCards(cards).map(fromCard);
  if (!v || all.length < 20) return null;
  const usual = usualCommission(all), four = usual == null ? null : quarters(all, usual), free = quarters(all, 0), year = (x) => `[[${x.toFixed(2)}%]]`, ends = (q) => [q[0].apy, q[3].apy], same = ([a, b]) => Math.abs(a - b) < 0.015, mev = mevYear(s), more = four && ends(four)[0] - ends(four)[1];
  return {
    title: 'Compare Solana validators',
    lead: ['Put up to four validators side by side: what reaches their stakers, how they vote, and how much of all stake one failure would take down together with them.', `On ${day(s.timestamp)} there are [[${num(v.total)}]] to choose from.`],
    asks: [
      ...(four ? [['Does a bigger validator pay more?', [same(ends(four)) ? 'No.' : Math.abs(more) < 0.1 ? 'Hardly.' : more > 0 ? 'A little at the moment.' : 'No, at the moment a smaller one does.',
        `Over the last 30 epochs, validators with a commission of ${pctShort(usual)} paid their stakers ${same(ends(four)) ? `${year(four[0].apy)} a year, the largest quarter of them and the smallest alike.` : `${year(four[0].apy)} a year in the largest quarter of them and ${year(four[3].apy)} in the smallest.`}`,
        ...(free ? [`Without a commission it was ${same(ends(free)) ? `${year(free[0].apy)}, again for large and small` : `${year(free[0].apy)} in the largest quarter and ${year(free[3].apy)} in the smallest`}.`] : [])], 'size']] : []),
      ['What should I compare?', ['First what reaches you: the commission, and whether the validator has raised it before.', 'Then how often it was offline or lost votes.', `And if you care about the network, how much of all stake shares its provider, city or country: its ${link('shared risk', '/methodology/#shared-risk')}.`], 'what'],
      ['What hardly matters?', [mev ? `The commission on MEV: all of MEV adds about ${mev.toFixed(2)}% a year.` : 'The commission on MEV: all of MEV adds about a tenth of a percent a year.', 'And the rank in a stake pool, which tells how that pool chooses, not what you get.'], 'little'],
      ['Which one is the best?', ['That depends on what matters to you.', 'SONDA marks the best figure of every row and gives no overall score. When all are equal, no figure has a mark.'], 'best'],
    ],
    table: four && {
      name: `Validators with a commission of ${pctShort(usual)}, in four groups by stake`, columns: [['group', 'By stake'], ['stake_from_sol', 'Stake from, SOL', num], ['stake_to_sol', 'to, SOL', num], ['validators', 'Validators', num], ['paid_a_year_pct', 'Paid a year', (x) => `${x.toFixed(2)}%`], ['online_90d_pct', 'Online, 90 days', (x) => `${x.toFixed(2)}%`], ['missed_votes_pct', 'Missed votes', (x) => pctShort(x, 3)]],
      rows: four.map(q => ({ group: q.name, commission_pct: usual, stake_from_sol: Math.round(q.from), stake_to_sol: Math.round(q.to), validators: q.validators, paid_a_year_pct: q.apy, online_90d_pct: q.online, missed_votes_pct: q.missed })),
    },
  };
}

export const PAGES = {
  '/compare/': { file: 'compare', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards` }, say: sideBySide },
};
export const wordsOf = speaker(PAGES);
