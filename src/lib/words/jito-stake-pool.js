/** Words of /jito-stake-pool: the next scoring. */
import { readCards, shortKey } from '../cards.js';
import { capPct, changeText, epochSeconds, fateOf, pct as jitoPct, turnsOf, verdictOf } from '../jito.js';
import { C, clock, day, list, many, NOW, num, one, speaker, word } from './base.js';

/** The texts of /jito-stake-pool/: what happens at the next scoring, how the pool chooses, what can be changed, what the last place costs. d: jito.json with rows as objects. */
export function jitoTexts(d) {
  const f = d.forecast, k = d.rules, at = d.scoring_at * 1000, past = d.history || [], first = past[0], later = f.later || [], free = later.find(x => x.last_place?.mev_commission_avg === 0);
  // about the half hour that the estimate falls into
  const about = clock(Math.round(at / 1800000) * 1800000), when = `epoch [[${d.scoring_epoch}]], about ${about} on [[${day(Math.round(at / 1800000) * 1800000)}]]`;
  const over = at < Date.now(), p = d.proof, t = d.tried, epochAt = (e) => at + (e - d.scoring_epoch) * epochSeconds(d) * 1000;
  const lead = [`The Jito stake pool ${over ? 'was to score' : 'scores'} Solana validators again in ${when}, and ${over ? 'to keep' : 'keeps'} [[${num(d.places)}]].`,
    `Of the [[${num(d.shares_now)}]] with a place now, [[${num(f.keep)}]] stay and [[${num(f.lose)}]] lose it if nobody changes anything${f.come ? `, and ${word(f.come)} ${f.come === 1 ? 'comes' : 'come'} in` : ''}.`];
  if (p?.compared) lead.push(`On the last scoring ${p.match_pct >= 100 ? `all ${num(p.compared)}` : `${p.match_pct}% of ${num(p.compared)}`} scores came out the same.`);
  const line = over ? 'See who stays, who drops out and what would change it.' : `The next scoring is on ${day(Math.round(at / 1800000) * 1800000, false)}, ${about}. See who stays and what would change it.`;
  const half = k.votes_ratio_min_pct === 50 ? 'less than half' : `less than ${jitoPct(k.votes_ratio_min_pct)}`;
  const choose = ['Once in ten epochs a program on the chain, the steward, scores every validator in the pool.',
    `It drops those that in the last ${k.window_epochs} epochs took more than ${jitoPct(k.commission_max)} commission or more than ${jitoPct(k.mev_commission_max)} of MEV, or earned ${half} of the possible vote rewards in some epoch, and those that ran BAM in fewer than ${k.bam_epochs_min} of the last ${k.bam_window} epochs.`,
    `The rest are put in order: lower commission first, then lower average commission on MEV, then the older validator. The first ${num(d.places)} get an equal share.`];
  const change = [`The pool looks at the highest commission of the last ${k.window_epochs} epochs, so a cut helps only a month later. For MEV it takes the average of ${k.window_epochs} epochs, so a cut helps from the next epoch.`,
    'Find your validator above: if it has no place, SONDA shows the smallest change that gets one and the scoring at which it works.'];
  // the stake goes in turns: from the file (analyzer 3.30.0), before that as it was counted on 27 December 2026
  const L = d.leaving, turns = L?.cycles || [], each = L ? turnsOf(d).slice(0, Math.max(1, turns.length - 1)) : [], [least, most] = [Math.min(...each), Math.max(...each)], end = turns.at(-1)?.gone_at;
  const lost = L ? d.rows.filter(x => x.has_share && !x.place) : [], fate = (k, one, more) => { const n = lost.filter(x => fateOf(x, d) === k).length; return n ? [`[[${num(n)}]] ${n === 1 ? one : more}`] : []; };
  const fates = [...fate('back', 'wins it back in time', 'win it back in time'), ...fate('goes', 'loses the stake', 'lose the stake'), ...fate('none', 'has almost none to lose', 'have almost none to lose'), ...fate('stays', 'keeps what holders of JitoSOL direct to it', 'keep what holders of JitoSOL direct to them')];
  const leave = ['Not all at once.', `After every scoring, once in ten epochs, the program takes stake back from the validators without a place, the lowest scores first, and at most ${jitoPct(capPct(d))} of what it spreads itself, about [[${num(L?.cap_sol ? Math.round(L.cap_sol / 1000) * 1000 : 253000)} SOL]] ${L?.cap_sol ? 'now' : 'on 27 December 2026'}.`,
    ...(L && !turns.length ? ['By the figures of today it has nothing to take back.'] : [`That is ${L ? (least === most ? many(least, 'validator') : `${least} ${most - least === 1 ? 'or' : 'to'} ${most} validators`) : '12 to 16 validators'} each time, so by the figures of ${L ? 'today' : 'that day'} it takes [[${word(L ? turns.length : 5)}]] ${L && turns.length === 1 ? 'scoring' : 'scorings'}, until ${L ? `about ${day(end * 1000, false)}` : 'the middle of February'}.`]),
    `A validator just below the line keeps its stake until its turn comes, and a place won back before that saves it.`, ...(turns.length && fates.length > 1 ? [`Of the [[${num(lost.length)}]] that lose their place by the same figures, ${list(fates)}.`] : [])];
  const mev = (x) => x?.last_place?.mev_commission_avg, cost = [], place = d.place_sol;
  if (first && mev(first) != null) cost.push(`At a ${jitoPct(f.last_place.commission_max)} commission the last place went to an average commission on MEV of [[${jitoPct(mev(first))}]] on ${day(epochAt(first.epoch), false)}.`);
  cost.push(`At the next scoring, on ${day(at, false)}, it will be about [[${jitoPct(mev(f))}]]${free && mev(f) > 0 ? `, and by ${day(epochAt(free.epoch), false)} about [[0%]]` : ''} if everybody stays as they are.`);
  const cuts = past.reduce((a, x) => a + (x.mev_cuts || 0), 0);
  if (cuts) cost.push(`In the last ${many(past.length, 'epoch')} validators of the pool lowered theirs [[${many(cuts, 'time')}]].`);
  const worth = place?.now && place?.next ? [`One place brings about [[${num(Math.round(place.now / 100) * 100)} SOL]] of stake now and about [[${num(Math.round(place.next / 100) * 100)} SOL]] when there are ${num(d.places)} of them.`] : [];
  const sure = t?.of ? [`The same forecast, made ${many(t.epochs_ahead, 'epoch')} before the last scoring, had [[${num(t.right)} of ${num(t.of)}]] places right.`] : [];
  return { about: line, lead, choose, change, leave, cost, worth, sure };
}

const VERDICT = { keeps: 'keeps its place', loses: 'loses its place', comes: 'gets a place', out: 'has no place' };

/** "keeps its place in the Jito stake pool: number 44 of 250" */
export function jitoVerdictText(x, d) {
  const v = verdictOf(x), way = x.place ? '' : changeText(x.way, d.rules);
  return `${VERDICT[v]} in the Jito stake pool${x.rank != null && !(x.failed || []).length ? `: number ${num(x.rank)} for ${num(d.places)} places` : ''}${way ? `. To get one, ${way}` : ''}`;
}

/** jito.json with rows as objects; the page has them so already. */
export const jitoRows = (jito) => (Array.isArray(jito.rows?.[0]) ? { ...jito, rows: readCards(jito) } : jito);

function jito({ jito: file }) {
  if (!file?.rows?.length || !file.forecast) return null;
  const d = jitoRows(file), t = jitoTexts(d), rows = d.rows.filter(x => x.place || x.has_share).sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
  return {
    title: 'Who keeps a place in the Jito stake pool', at: d.checked * 1000, epoch: d.epoch, about: t.about, lead: t.lead, texts: t,
    asks: [['How does the Jito stake pool choose validators?', t.choose], ['What can I still change?', t.change], ['When does the stake leave?', t.leave], ['What does the last place cost?', [...t.cost, ...t.worth], 'cost']],
    table: {
      name: 'Validators with a place now or after the scoring', columns: [['rank', 'Number', num], C.name, ['forecast', 'At the scoring'], ['commission_max', 'Commission', jitoPct], ['mev_commission_avg', 'Commission on MEV, average', jitoPct], ['age', 'Age, epochs', num], ['change', 'What gives a place']],
      rows: rows.map(x => ({ rank: x.rank, name: x.name || shortKey(x.vote), vote_account: x.vote, forecast: VERDICT[verdictOf(x)], commission_max: x.commission_max, mev_commission_avg: x.mev_commission_avg, age: x.age, change: x.place || !x.way ? null : `${changeText(x.way, d.rules) || 'nothing, it comes by itself'}, epoch ${x.way.epoch}`, href: `/validator/?id=${x.vote}` })),
    },
  };
}

export const PAGES = {
  '/jito-stake-pool/': { file: 'jito-stake-pool', read: { jito: `${NOW}jito` }, say: jito },
};
export const wordsOf = speaker(PAGES);
