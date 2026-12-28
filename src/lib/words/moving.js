/** Words of /moving: what follows a move. */
import { continentName } from '../countries.js';
import { change, minutesText, placeRows, rowsAfter, SAME_VOTES } from '../decisions.js';
import { byPlace } from '../survival.js';
import { inPlaceOf, list, NOW, num, PAST, speaker } from './base.js';

const signed1 = (v, digits = 1) => `${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.abs(v).toFixed(digits)}`;

/** "in Asia", "in the Netherlands" */
const at = (r) => (r.kind === 'city' ? inPlaceOf(r.name, r.country_code) : r.name);

/** "In Asia blocks bring about 6.5% less than elsewhere on the same software.", and where nothing is clear. */
function blockText(rows, per) {
  const known = rows.filter(r => r.blocks), clear = known.filter(r => r.blocks.clear), none = known.filter(r => !r.blocks.clear && (r.kind === 'continent' || !clear.some(c => c.name === r.name))), out = [], how = (r) => `[[${Math.abs(r.blocks.pct).toFixed(1)}%]] ${r.blocks.pct < 0 ? 'less' : 'more'}`;
  if (clear.length) out.push(`In ${at(clear[0])} blocks bring about ${how(clear[0])} than elsewhere on the same software${clear.slice(1).map(r => `, in ${at(r)} ${how(r)}`).join('')}.`);
  if (per && clear.length) { const v = per.blocks_sol + per.others_sol; out.push(`For 100,000 SOL of stake blocks bring about ${v.toFixed(1)} SOL an epoch, so 10% is ${(v / 10).toFixed(2)} SOL.`); }
  if (none.length) out.push(`For ${list(none.map(at))} there is no clear difference.`);
  return out;
}

const went = (v) => (v === 0 ? 'the same' : `${v > 0 ? 'up' : 'down'} [[${Math.abs(v)}%]]`), against = (v) => (v === 0 ? 'no change' : `${v > 0 ? 'a gain' : 'a loss'} of [[${Math.abs(v)}%]]`);

function moving({ move: a, stake: doc, blocks, survival, summary: s }) {
  if (!a?.shape || !doc?.rows?.length) return null;
  const rows = rowsAfter(doc, 90), of = (key) => rows.find(r => r.key === key), left = a.left_europe, all = a.moved, h = a.had_a_problem, places = placeRows({ move: a, stake: doc, blocks, survival }), last = byPlace(survival);
  const zero = (v) => Math.abs(v) < SAME_VOTES, same = zero(all.median) && zero(left.median), v2 = (v) => `[[${Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2)}]]`, years = a.minutes.by_year, [first, now] = [years[0], years.at(-1)];
  const less = places.some(r => r.kind === 'continent' && r.blocks?.clear && r.blocks.pct < 0);
  const case_ = (r, what) => (r ? [`After [[${num(r.cases)}]] ${what} the stake was ${went(r.own)} three months later, while validators of the same size that did nothing ${r.peers === 0 ? 'stayed the same' : `${r.peers > 0 ? 'gained' : 'lost'} [[${Math.abs(r.peers)}%]]`}.`] : []), then = (r, what) => (r ? [`After [[${num(r.cases)}]] ${what} it was ${went(r.own)} against ${against(r.peers)}.`] : []);
  const [south, asia] = [of('move/SA'), of('move/AS')], [up5, cut, mev, off] = [of('commission/up5'), of('commission/zero'), of('mev/zero'), of('dark/24h')];
  const lands = (last?.rows || []).filter(r => r.kind === 'continent' && r.clear && continentName(r.key)).sort((x, y) => y.by - x.by), more = lands.filter(r => r.by > 0), fewer = lands.filter(r => r.by < 0), per100 = (r) => `[[${Math.round(Math.abs(r.by))}]]`;
  const stay = lands.length ? [`${last.year ? `Of the validators of ${last.year}, compared` : 'Compared'} with others of the same size, ${more.length ? `${list(more.map((r, i) => `${per100(r)} more${i ? '' : ` out of 100 were still there ${last.days === 365 ? 'a year' : 'half a year'} later`} in ${continentName(r.key)}`))}.` : ''}`, ...(fewer.length ? [`${more.length ? '' : 'Out of 100 '}In ${list(fewer.map(r => `${continentName(r.key)} it was ${per100(r)} fewer`))}.`] : [])] : [];
  return {
    title: 'Does it matter where a Solana validator runs?', at: a.meta?.updated, epoch: a.meta?.to_epoch,
    about: `${same ? 'For votes it does not' : 'For votes a little'}, as ${num(all.cases)} moves show.${less ? ' For blocks it does, a little.' : ''}`,
    lead: [`SONDA compared [[${num(all.cases)}]] moves since May 2024, ten epochs before with ten epochs after.`, `The typical change was ${v2(all.median)} points out of 100, and for the [[${num(left.cases)}]] that led out of Europe it was ${v2(left.median)}${left.median.toFixed(2) === all.median.toFixed(2) ? ' too' : ''}.`],
    asks: [
      ['Do blocks bring less outside Europe?', blockText(places, s?.metrics?.earnings?.per_100k_sol), 'blocks'],
      ['What happened to the stake of those who moved?', [...case_(south, 'moves to South America'), ...then(asia, 'moves to Asia'), 'This is what followed, not proof of the reason: some stake pools pay for rare places.'], 'stake'],
      ['Do validators outside Europe last longer?', stay, 'stay'],
      ['What does the move itself cost?', [`In ${first.year} a typical move cost [[${minutesText(first.median)}]] of votes, in ${now.year} ${now.median < 0.95 ? 'about ' : ''}[[${minutesText(now.median)}]].`], 'cost'],
      ['A node votes badly: move it or wait?', [`Of those that moved, [[${Math.round(h.moved.much_better_pct)}]] of 100 voted much better in the next ten epochs, of those that stayed [[${Math.round(h.stayed.much_better_pct)}]].`], 'trouble'],
      ['What happened after a change of commission?', [...case_(cut, 'cuts to 0%'), ...then(up5, 'raises, all of them to 5% or less,'), ...(mev ? [`Cutting the commission on MEV to 0% ${mev.says === 'same' ? 'made no clear difference' : `was followed by ${mev.says === 'more' ? 'a little more' : 'less'} stake than peers had`}.`] : [])], 'fees'],
      ['What does a long outage cost?', off ? [`After [[${num(off.cases)}]] outages of 6 to 24 hours the stake was ${went(off.own)} three months later, against ${against(off.peers)} for validators of the same size.`] : [], 'offline'],
    ].filter(([, x]) => x.length),
    table: {
      name: 'What a place changes', columns: [['place', 'Place'], ['moves_there', 'Moves there', num], ['vote_rewards_change_points', 'Vote rewards, points of 100', (v) => (Math.abs(v) < 0.005 ? '0.00' : `${v > 0 ? '+' : ''}${v.toFixed(2)}`)], ['blocks_say', 'Blocks bring'], ['stake_say', 'Stake after 90 days'], ['stay_say', 'Still there, of 100']],
      rows: places.map(r => ({
        place: r.name, kind: r.kind, country_code: r.country_code, moves_there: r.moves || null, vote_rewards_change_points: r.votes,
        blocks_say: r.blocks ? (r.blocks.clear ? `${signed1(r.blocks.pct)}%` : 'no clear difference') : null, blocks_pct: r.blocks?.pct ?? null, blocks_pct_low: r.blocks?.low ?? null, blocks_pct_high: r.blocks?.high ?? null,
        stake_say: r.stake ? `${change(r.stake.own)}, peers ${change(r.stake.peers)}` : null, stake_after_90d_pct: r.stake?.own ?? null, peers_after_90d_pct: r.stake?.peers ?? null,
        stay_say: r.stay ? (r.stay.clear ? signed1(r.stay.by, 0) : 'no clear difference') : null, still_there_more_of_100: r.stay?.by ?? null, still_there_low: r.stay?.low ?? null, still_there_high: r.stay?.high ?? null,
      })),
    },
  };
}

export const PAGES = {
  '/moving/': { file: 'moving', read: { move: `${PAST}after_move`, stake: `${PAST}what_followed`, blocks: `?${PAST}block_income`, survival: `?${PAST}survival`, summary: `?${NOW}network_summary` }, say: moving },
};
export const wordsOf = speaker(PAGES);
