/** Words of /inflation-cut, SIMD-0550. */
import { behind, FAMILY, findFeature, INFLATION, inflationAt, stepsOf, versionOf, yearsToFloor } from '../upgrades.js';
import { about, C, day, epochEnd, NOW, one, PAST, speaker, two } from './base.js';
import { goes, usualText } from './features.js';

/** "Most of the others, 17% of the stake, are on Firedancer 26.11 and have to move to 26.12.1." */
function othersText(s, f) {
  const left = 100 - f.ready_stake_pct, late = behind(s.metrics.cluster_health?.stake_by_version, f), b = late[0], min = Object.entries(f.min || {}).map(([k, v]) => `${FAMILY[k] || k} ${v}`);
  if (left < 1) return 'Nearly everybody is ready.';
  return b && b.stake_pct > left / 2 ? `Most of the others, [[${one(b.stake_pct)}]] of the stake, are on ${FAMILY[b.family]} ${b.line} and have to move to ${b.needs}.` : min.length ? `The others have to move to ${min.join(' or ')}.` : '';
}

/** Versions of the software with the stake on each: [{ version, family, needs, ready }]; needs is null when nothing has to be done, ready is null when it is not known. */
export function versionRows(s, f) {
  const share = (v) => (v > 0 && v < 0.01 ? +v.toPrecision(1) : two(v));
  const by = s.metrics.cluster_health?.stake_by_version || {}, sum = (x) => (x.currentActiveStake || 0) + (x.delinquentActiveStake || 0), all = Object.values(by).reduce((a, x) => a + sum(x), 0) || 1;
  return Object.entries(by).map(([version, x]) => {
    const v = versionOf(version), min = v && f?.min?.[v.family], ready = !min ? null : v.n >= versionOf(min).n;
    return { version: v ? `${FAMILY[v.family]} ${version}` : version === 'unknown' ? 'not known, offline' : `other, ${version}`, stake_pct: share(100 * sum(x) / all), stake_sol: Math.round(sum(x) / 1e9), validators: (x.currentValidators || 0) + (x.delinquentValidators || 0), ready, needs: ready === false ? min : null };
  }).filter(x => x.stake_sol > 0 || x.validators > 0).sort((a, b) => b.stake_pct - a.stake_pct || b.validators - a.validators);
}

const VERSION_COLUMNS = [['version', 'Software'], C.share, C.stake, C.validators];

function inflationCut({ summary: s, releases }) {
  const u = s.metrics.upgrades, x = findFeature(u, INFLATION.simd), f = x?.feature, end = epochEnd(s);
  if (!f || x.state === 'later') return null;
  const on = x.state === 'on', opened = releases?.opened?.find(o => o.id === f.id), lead = [];
  if (on) lead.push(`It has started. SIMD-${INFLATION.simd} has been on since epoch [[${f.epoch}]]${opened ? ` (${day(opened.date)})` : ''}.`, `Inflation now falls by ${INFLATION.next}% a year instead of ${INFLATION.was}%.`);
  else if (f.waits) lead.push(`It goes live with the next epoch, [[${s.epoch + 1}]]${end ? `, ${about(end)}` : ''}.`, `Validators with [[${one(f.ready_stake_pct)}]] of the stake run software that knows the change, SIMD-${INFLATION.simd}.`);
  else lead.push(`On ${day(s.timestamp)} validators with [[${one(f.ready_stake_pct)}]] of the stake run software that knows the change, SIMD-${INFLATION.simd}.`, othersText(s, f));
  const first = stepsOf(f).findIndex(q => q.state !== 'on'), line = on ? `It has started: inflation falls by ${INFLATION.next}% a year now instead of ${INFLATION.was}%.` : f.waits ? `With the next epoch${end ? `, ${about(end)}` : ''}.` : `No date yet: ${one(f.ready_stake_pct)} of the stake is ready${first === 0 ? ', and testnet and devnet go first' : first === 1 ? ', and devnet goes first' : ''}.`, ready = [...(usualText(releases) || []), ...(on || f.waits ? [] : [goes(f)])];
  // the rate now by the schedule: the page of the Solana Foundation gives it for one day, the rest is arithmetic
  const from = on && opened ? Date.parse(opened.date) : null, rate = inflationAt(Date.parse(s.timestamp), from), slow = yearsToFloor(rate, INFLATION.was), fast = yearsToFloor(rate, INFLATION.next);
  const change = [on ? `Inflation did not drop on the first day: it goes on from where it was, and is about [[${rate.toFixed(1)}%]] a year now.` : `Nothing on the first day: inflation goes on from where it is, about [[${rate.toFixed(1)}%]] a year.`,
    `${on ? 'It falls' : 'After that it falls'} by [[${INFLATION.next}%]] a year instead of ${INFLATION.was}%, so it reaches the floor of ${INFLATION.floor}% in about [[${fast.toFixed(1)}]] years instead of ${slow.toFixed(1)}.`,
    'Rewards from new SOL get smaller faster. Fees, MEV and block rewards stay as they are.'];
  return {
    title: "When does Solana's inflation cut start?", about: line, lead: lead.filter(Boolean), usual: ready,
    asks: [['What will change for stakers?', change, 'stakers'], ['How ready does the network have to be?', ready, 'usual'],
      ['Who decided it?', [`Validators and delegators voted for it on 28 August 2026: 67% were for the change, 25% against, 8% abstained. The change itself is described in SIMD-${INFLATION.simd}. SIMD-${INFLATION.math}, exact math for inflation, has to come before it or together with it.`]],
      ...(on ? [] : [['What does a validator have to do?', [`Update before the change goes live, to ${Object.entries(f.min).map(([k, v]) => `${FAMILY[k] || k} ${v}`).join(' or ')} or newer. A node with older software stops following the network at that moment.`]]])].filter(([, a]) => a.length),
    table: { name: 'Versions of the software and who is ready', columns: [...VERSION_COLUMNS, ['ready', 'Ready', (v) => (v ? 'yes' : 'no')], ['needs', 'Has to move to']], rows: versionRows(s, on ? null : f) },
  };
}

export const PAGES = {
  '/inflation-cut/': { file: 'inflation-cut', read: { summary: `${NOW}network_summary`, releases: `${PAST}releases` }, say: inflationCut },
};
export const wordsOf = speaker(PAGES);
