/** Words of the pages of three stake pools: /xshin, /sol-strategies and /jpool. */
import { cardName } from '../cards.js';
import { median, placesOf, POOL_PAGES, poolFromFile, poolInShort } from '../pool-pages.js';
import { C, cityName, day, inPlaceOf, link, list, many, NOW, num, sol, speaker } from './base.js';

const figure = (v) => (v == null ? '' : v.toFixed(1)), solAbout = (v) => num(Math.round(v / 50) * 50), town = (p) => inPlaceOf(cityName(`${p.city}, ${p.country_code}`), p.country_code);
/** The pool of a page: its rows are there already, or a file, or a few figures of the summary. */
const poolOf = (key, { pool, file, summary }) => pool || poolFromFile(file, key) || poolInShort(summary, key);
const rowsOf = (d, extra) => (d.rows || []).filter(r => r.rank != null).map(r => ({ name: cardName(r), vote_account: r.vote, rank: r.rank, has_a_place: !!r.place, ...extra(r), city: r.city, country_code: r.country_code, provider: r.provider, commission_pct: r.commission_pct, mev_commission_pct: r.mev_commission_pct, href: `/validator/?id=${r.vote}` }));
const PLACE = ['has_a_place', 'Has a place', (v) => (v ? 'yes' : 'no')], RANK = ['rank', 'Rank', num];
const when = (d) => day(d.at), from = (d) => (d.pool.countries ? ` in [[${num(d.pool.countries)}]] countries` : '');

function xshin(data) {
  const d = poolOf('xshin', data);
  if (!d) return null;
  const p = d.pool, cut = p.cut, towns = d.rows ? placesOf(d.rows).filter(t => t.score != null) : [], good = towns.filter(t => t.n >= 3 && cut != null && t.score > cut + 5).sort((a, b) => b.score - a.score).slice(0, 3), near = towns.filter(t => t.n >= 5 && cut != null && t.score < cut).sort((a, b) => b.score - a.score)[0], full = [...towns].sort((a, b) => b.n - a.n)[0];
  return {
    title: 'Who gets a place in the Shinobi stake pool', about: `${num(p.places)} places for validators that run far from the rest of the stake.`, at: d.at, epoch: d.epoch,
    lead: [`On ${when(d)} the Shinobi Frontier Pool (xSHIN) stakes [[${sol(p.stake_sol)}]] with [[${num(p.places)}]] Solana validators${from(d)}.`, ...(p.eligible && cut != null ? [`[[${num(p.eligible)}]] validators meet its conditions, and the last of the ${num(p.places)} has a Frontier Score of [[${figure(cut)}]].`] : [])],
    asks: [
      ['How does the pool choose validators?', [`By distance. The Frontier Score of a validator falls with every other one nearby, and the closer it is, the more. The ${num(p.places)} with the highest scores get the stake${p.share_sol ? `, about ${solAbout(p.share_sol)} SOL each` : ''}.`, 'The rest are conditions: a commission of 7% or less, less than 750,000 SOL from others, clean voting and a place that pings confirm. No more than six may share a provider, no more than six a place, and TeraSwitch is left out.', `The rules in the words of the pool: ${link('xshin.fi', POOL_PAGES.xshin.rules)}.`], 'choose'],
      ...(cut == null ? [] : [['Where would a validator get a place?', [`Where the score is above that of the last place, [[${figure(cut)}]] today.${good.length ? ` ${list(good.map(t => `${town(t)} (${figure(t.score)})`))} are well above it${near ? `, ${town(near)} with ${figure(near.score)} is ${cut - near.score < 8 ? 'just ' : ''}below` : ''}${full ? `, ${town(full)} has ${figure(full.score)}` : ''}.` : ''} A newcomer lowers the score of its city a little.`], 'where']]),
      ['Can a better server raise the score?', ['No. The score belongs to the place, and validators of one city have nearly the same. A faster server or a lower commission does not change it. Moving does, and so do neighbours who come or leave.']],
    ],
    table: d.rows ? { name: 'Validators by their Frontier Score', columns: [RANK, C.name, ['frontier_score', 'Frontier Score', figure], PLACE, C.city, C.provider], rows: rowsOf(d, r => ({ frontier_score: r.score, meets_the_conditions: r.status ? r.status !== 'not_eligible' : null })) } : null,
  };
}

function solStrategies(data) {
  const d = poolOf('sol-strategies', data);
  if (!d) return null;
  const p = d.pool, costs = (d.rows || []).map(r => r.cost?.all).filter(v => v != null), towns = d.rows ? placesOf(d.rows, { least: 3 }).filter(t => t.cost) : [], big = [...towns].sort((a, b) => b.n - a.n)[0], dear = Math.max(...costs, 0);
  const cheap = towns.filter(t => t.rows.every(r => !r.cost || r.cost.all < 1)).sort((a, b) => b.n - a.n).slice(0, 3);
  return {
    title: 'Who gets stake from SOL Strategies (STKESOL)', about: `${num(p.places)} validators with equal shares, chosen by the Wiz Score of stakewiz.com.`, at: d.at, epoch: d.epoch,
    lead: [`On ${when(d)} SOL Strategies stakes [[${sol(p.stake_sol)}]] with [[${num(p.places)}]] Solana validators${from(d)}${p.share_sol ? `, about ${solAbout(p.share_sol)} SOL each` : ''}.`, ...(p.month && p.cut != null ? [`The last share goes at an average Wiz Score of [[${figure(p.cut)}]] of 100 over ${p.month} days.`] : !p.month && p.lowest > 0 && p.lowest < 101 ? [`The lowest Wiz Score among them is [[${figure(p.lowest)}]] of 100.`] : [])],
    asks: [
      ['How does SOL Strategies choose validators?', ['By the Wiz Score of stakewiz.com, averaged over 30 days: more than a dozen measures of performance, reliability and decentralization. Between 40 and 80 validators get equal shares. A validator caught in sandwich attacks is out.', `The rules in the words of the pool: ${link('support.solstrategies.io', POOL_PAGES['sol-strategies'].rules)}.`], 'choose'],
      ...(costs.length ? [['What does a crowded place cost?', [`Up to [[${num(Math.ceil(dear))}]] points of 100. They are taken off when much stake sits in the same network, in the same city, or in both.`, `The validator in the middle loses ${figure(median(costs))}${big ? `, one in ${town(big)} about ${figure(big.cost.all)}` : ''}${cheap.length ? `, one in ${cheap.length === 1 ? town(cheap[0]) : `${cheap.slice(0, -1).map(town).join(', ')} or ${town(cheap[cheap.length - 1])}`} less than 1` : ''}.`], 'cost']] : []),
    ],
    table: d.rows ? { name: 'Validators by their Wiz Score', columns: [RANK, C.name, ...(p.month ? [['wiz_score_30d', `Wiz Score, ${p.month}-day average`, figure], ['wiz_score', 'Wiz Score now', figure]] : [['wiz_score', 'Wiz Score', figure]]), ['place_costs_points', 'Lost for the place', figure], ['has_a_place', 'Has a share', PLACE[2]], C.city, C.provider], rows: rowsOf(d, r => ({ ...(p.month ? { wiz_score_30d: r.score } : {}), wiz_score: p.month ? r.score_now : r.score, place_costs_points: r.cost ? Math.round(10 * r.cost.all) / 10 : null })) } : null,
  };
}

/** What reaches the stakers of 100 SOL that a stake could earn: from here on one validator is as good as another. */
const FULL = 99.8;
function jpool(data) {
  const d = poolOf('jpool', data);
  if (!d) return null;
  const p = d.pool, ranked = (d.rows || []).filter(r => r.rank != null), first = p.last ? ranked.filter(r => r.rank <= p.last) : [], free = first.filter(r => r.commission_pct === 0 && !(r.mev_commission_pct > 0)).length, kept = median(first.map(r => r.kept_pct)), others = ranked.filter(r => r.rank > p.last && r.kept_pct >= FULL).length;
  return {
    title: 'Who gets a place in JPool', about: d.rows ? `${num(p.places)} validators hold a place for the yield they pay. See how far yours is.` : 'Some of its places go to the highest yield. See how far yours is.', at: d.at, epoch: d.epoch,
    lead: [`On ${when(d)} JPool stakes [[${sol(p.stake_sol)}]] with [[${num(p.members)}]] Solana validators.`, d.rows ? `[[${num(p.places)}]] of them hold a place for performance, the last one at rank [[${num(p.last)}]] of ${num(p.ranked)}.` : `It ranks [[${num(p.ranked)}]] for performance.`],
    asks: [
      ['How does JPool choose validators?', ['There is one place for every 10,000 SOL in the pool. 40% of the places are for validators that build something everybody can use, 40% for those that bring stakers of their own, and what is left, at least 20%, goes to the highest expected yield. Stake moves once per epoch.', `The rules in the words of the pool: ${link('docs.jpool.one', POOL_PAGES.jpool.rules)}.`], 'choose'],
      ...(first.length && kept != null ? [['How close is the race for yield?', [`${free === first.length ? `None of the first ${num(first.length)} takes a commission, neither on rewards nor on MEV` : `${num(free)} of the first ${num(first.length)} take no commission, neither on rewards nor on MEV`}, and they lose almost no votes: over 30 epochs [[${figure(kept)}]] of every 100 SOL that their stake could earn reached the stakers.`, ...(others ? [`${many(others, 'validator')} behind them did as well, so hundredths decide.`] : [])], 'race']] : []),
      ['What does a validator need to take part?', ['A commission of 10% or less, less than 750,000 SOL from others, a name and a picture, a registered BLS key, SOL for the epoch ticket, and a bond in JSOL worth at least 1 SOL. It must not belong to the largest that hold a third of the stake together, nor stand on a blacklist.']],
    ],
    table: d.rows ? { name: 'Validators by their rank for performance', columns: [RANK, C.name, ['reached_stakers_of_100', 'Reached the stakers of 100 SOL', (v) => v.toFixed(2)], PLACE, C.city, C.provider], rows: rowsOf(d, r => ({ reached_stakers_of_100: r.kept_pct })) } : null,
  };
}

const page = (key, say) => [POOL_PAGES[key].path, { file: key, read: { summary: `${NOW}network_summary`, file: `?${NOW}pools/${key}` }, say }];
export const PAGES = Object.fromEntries([page('xshin', xshin), page('sol-strategies', solStrategies), page('jpool', jpool)]);
export const wordsOf = speaker(PAGES);
