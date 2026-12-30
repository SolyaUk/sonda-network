/** Words of /sfdp: the rules of the Foundation's program. */
import { LISTED } from '../../data/metrics-listed.js';
import { readCards, shortKey } from '../cards.js';
import { countedByVotes, LATE, limitsOf, mayMiss, METRICS_DOCS, notYet, oldLimit, versionsOf } from '../sfdp.js';
import { about, C, code, day, epochEnd, hm, link, list, many, monthYear, NOW, num, one, PAST, sol, speaker, up, word } from './base.js';

/** When an epoch begins, at the pace of the network now; null for one that has begun. */
export function epochStart(s, epoch) {
  const end = epochEnd(s), c = s?.metrics?.chain || {};
  return end && epoch > s.epoch ? end + (epoch - s.epoch - 1) * 432000 * (c.slot_time_ms_typical || c.slot_time_ms) : null;
}

/** counted: { members, late } from the list of validators, for the days when the collector does not count them itself (metrics.sfdp). */
/** How long an update takes a validator offline (epochs/mainnet-beta/updates.json): the restart of the last month with at least 50 of them, and how many go over a second server. */
function updateSays(file) {
  const all = file?.all, month = file?.months?.filter(m => m.in_place?.updates >= 50 && m.in_place.minutes != null).at(-1);
  if (!all?.over_a_spare || all.in_place?.minutes == null) return null;
  const spare = Math.round(all.spare_pct / 10);
  return [`A restart with a new release takes it offline for [[${(month?.in_place ?? all.in_place).minutes.toFixed(1)}]] minutes in the middle${month ? `, counted in ${monthYear(`${month.month}-01`)}` : ''}.`, `${up(word(spare))} of ten updates go over ${link('a second server', '/spare-server/')} instead, and [[${Math.round(all.over_a_spare.unseen_pct)}]] in 100 of those are not seen offline at all.`, `SONDA has watched [[${num(all.updates)}]] of them since May 2026.`];
}

/**
 * Before January: who holds stake of the Foundation and sends too few metrics, by its own judgement of the last epoch (at = { lose, none }, counted
 * from the members); its figures for epoch 1123, checked by hand, while the collector has none. From then on: who goes without its stake, and why.
 */
const ofAll = (v) => (v >= 9 && v < 10 ? 'almost a tenth' : `[[${Math.round(v)}%]]`);
function stakeAtRisk(s, p, LIMIT, at, today) {
  const o = p?.official, m = o?.metrics, from = Date.parse(LIMIT.votes_from), rule = `From ${day(from)} a validator that misses more than ${word(LIMIT.metrics_hours)} hours of an epoch gets none of it.`;
  if (o && !notYet(LIMIT, 'metrics', today)) {
    const none = o.states?.None || 0, why = (o.issues || []).filter(x => x.validators).map(x => `${x.text.replace(/^[A-Z](?=[a-z ])/, c => c.toLowerCase())} ([[${num(x.validators)}]])`);
    return ["Who goes without the Foundation's stake now?", none ? [`For epoch ${o.epoch} the Foundation gave no stake to [[${num(none)}]] of the ${num(o.validators)} validators in its program.`, ...(why.length ? [`It says why: ${why.join('; ')}.`] : [])] : [`Nobody in the program: for epoch ${o.epoch} all ${num(o.validators)} validators got it.`], 'lose'];
  }
  const live = m && at?.lose != null, held = p?.will_fail_sol?.metrics ?? at?.sol, x = live ? { epoch: o.epoch, when: o.begun ? `, which began on ${day(Date.parse(o.begun))}` : '', lose: at.lose, none: at.none, sol: held, pct: held && m.stake_pct ? held / (m.stake_sol / m.stake_pct) : null } : { epoch: 1123, when: ', which ended on 24 December 2026', lose: 30, none: 20, sol: 2058807, pct: 9.4 };
  return [`Who would lose the Foundation's stake on ${day(from, false)}?`, x.lose ? [`By the Foundation's own records for epoch ${x.epoch}${x.when}, [[${many(x.lose, 'validator')}]] that ${x.lose === 1 ? 'holds its stake sends' : 'hold its stake send'} too few metrics${x.none ? `, and [[${num(x.none)}]] of them send none` : ''}.`, ...(x.sol ? [`The Foundation has [[${sol(x.sol)}]] with them${x.pct ? `, ${ofAll(x.pct)} of all it delegates` : ''}.`] : []), rule] : [`By the Foundation's own records for epoch ${x.epoch}${x.when}, nobody who holds its stake sends too few metrics.`, rule], 'lose'];
}
/** What the Foundation has staked with a row of sfdp.json. */
const fromFoundation = (x) => Math.max(0, (x.stake_sol || 0) - (x.others_sol ?? x.stake_sol ?? 0));
/** What the program has just done, from the accounts of its stake (analyzer 3.30.0): "In epoch 1129 it has taken everything back from 23 validators ..." */
function takenNow(st, today) {
  if (!st?.leaves?.validators || !(Date.parse(st.until) > today)) return [];
  // the Foundation writes its reasons a day later: until then ours, by the same rules
  const own = !st.leaves.issues && st.leaves.ours, why = (st.leaves.issues || own || []).filter(x => x.validators).map(x => `${x.text.replace(/^[A-Z](?=[a-z ])/, c => c.toLowerCase())} ([[${num(x.validators)}]])`);
  return [`In epoch ${st.epoch}${st.acted ? `, on ${day(Date.parse(st.acted))} at ${hm(Date.parse(st.acted))} UTC,` : ''} it has taken everything back from [[${many(st.leaves.validators, 'validator')}]] more, [[${st.leaves.sol >= 1e6 ? sol(st.leaves.sol) : `${num(Math.round(st.leaves.sol / 1000) * 1000)} SOL`}]].${why.length ? ` ${own ? 'The reasons by our count' : 'Its reasons'}: ${why.join('; ')}.` : ''} That stake still counts until the epoch ends, ${about(Date.parse(st.until))}.`];
}
/** Who is next because of testnet: the node there has to pass in five of the last ten epochs (analyzer 3.32.0). */
function testnetQueue(t) {
  const next = (t?.too_few_after || []).filter(x => x.with_stake && x.epoch >= t.epoch).slice(0, 3), amount = (v) => (v >= 1e6 ? sol(v) : `${num(Math.round(v / 1000) * 1000)} SOL`);
  return next.length ? [`A node on testnet can cost the stake on mainnet too. With the releases they run there now, ${list(next.map(x => `[[${many(x.with_stake, 'validator')}]] with [[${amount(x.sol)}]] of the Foundation's stake will have passed too few epochs after epoch ${x.epoch} of testnet`))}.`] : [];
}
function sfdpPage({ summary: s, sfdp: file, cards, updates, counted = null }) {
  const p = s.metrics.sfdp, LIMIT = limitsOf(p), [need, next] = versionsOf(s.epoch, p?.versions), today = Date.parse(s.timestamp), begins = next && (next.begins || epochStart(s, next.epoch)), ahead = notYet(LIMIT, 'votes', today), judged = p?.official, sent = judged?.metrics;
  const members = p?.validators ?? counted?.members, late = (p?.versions || []).find(v => v.epoch === (next || need).epoch)?.not_ready ?? counted?.late, name = 'the Solana Foundation Delegation Program', asked = next || need;
  const old = oldLimit(LIMIT, p), ruled = day(Date.parse(LIMIT.rules_of)), grown = counted?.grown ?? (file?.fields?.includes('others_sol') ? file.rows.filter(r => r[file.fields.indexOf('others_sol')] > LIMIT.others_new_sol).length : null);
  const lead = [...(members ? [`On ${day(s.timestamp)}, [[${num(members)}]] validators are in the program.`] : []),
    `${next ? `From epoch [[${next.epoch}]]${begins ? `, ${about(begins)},` : ''} it needs` : 'It needs'} Agave [[${asked.agave}]] or Firedancer [[${asked.firedancer}]]${late == null || !members ? '' : late ? `: [[${num(late)}]] ${next ? 'still have to update' : 'run something older'}` : ', and all of them have it'}.`,
    `${ahead ? `From ${day(Date.parse(LIMIT.votes_from))} also` : 'It also asks for'} ${LIMIT.votes_pct}% of the median votes and ${ahead ? '' : 'for '}metrics every hour${ahead && sent?.too_few != null ? `: in epoch ${judged.epoch}, [[${num(sent.too_few)}]] sent too few` : ''}.`];
  const stakes = counted?.largest_pct == null ? readCards(cards).map(r => r.stake_sol || 0) : [], largest = counted?.largest_pct ?? (stakes.length ? (100 * Math.max(...stakes)) / stakes.reduce((a, b) => a + b, 0) : null);
  const rules = [['Software', `Agave ${need.agave} or Firedancer ${need.firedancer}, or newer; no Frankendancer`, `epoch ${need.epoch}`], ...(next ? [['Software, next', `Agave ${next.agave} or Firedancer ${next.firedancer}, or newer`, `epoch ${next.epoch}${begins ? `, about ${day(begins)}` : ''}`]] : []),
    ['Votes', `at least ${LIMIT.votes_pct}% of the cluster median in every epoch, from ${num(LIMIT.votes_from_sol)} SOL of stake on`, day(Date.parse(LIMIT.votes_from))], ['Metrics', `every hour, no more than ${LIMIT.metrics_hours} hours missing in an epoch`, day(Date.parse(LIMIT.votes_from))],
    ['Commission', `${LIMIT.commission_pct}% or less`, 'in force'], ['Commission on MEV', `${LIMIT.mev_commission_pct}% or less`, 'in force'], ['Hosting provider', `holds less than ${LIMIT.provider_pct}% of all stake, and so does its network (ASN)`, 'in force'], ['Datacenter', `holds ${LIMIT.site_pct}% of all stake or less`, 'in force'],
    ['Stake from others', `${num(LIMIT.others_new_sol)} SOL or less, or the member retires${old ? `; in epoch ${old.epoch} the Foundation still used the old limit, ${num(old.sol)}` : ''}`, `announced ${ruled}`], ['Testnet', 'a testnet node of the same operator meets its own rules in 5 of the last 10 epochs', 'in force'], ['Replies to the Foundation', 'the operator answers its messages within 24 hours', 'in force']];
  const counts = countedByVotes(file?.fields || []), missedOf = counts ? null : new Map(readCards(cards).map(r => [r.vote, r.missed_votes_pct])), FAILS = { version: 'software', commission: 'commission', mev_commission: 'commission on MEV', votes: 'votes' }, rows = file?.rows?.length && file.fields ? file.rows.map(r => Object.fromEntries(file.fields.map((k, i) => [k, r[i]]))) : null;
  const all = rows?.map(x => ({ name: x.name || shortKey(x.vote), vote_account: x.vote, stake_sol: x.stake_sol, client: x.client, version: x.version, does_not_meet_now: x.fails?.map(k => FAILS[k] || k).join(', ') || null, needs_version: x.version_needed, from_epoch: x.version_from_epoch, votes_pct: counts ? x.votes_pct : missedOf.get(x.vote) == null ? null : Math.round((100 - missedOf.get(x.vote)) * 100) / 100, epochs_below_95_of_last_10: counts ? x.votes_below : undefined, metrics_hours_missed: x.metrics_missed, testnet_epochs_passed_of_last_10: x.testnet_passed, testnet_version: x.testnet_version, testnet_needs: x.testnet_version_needed, testnet_votes: x.testnet_delinquent == null ? undefined : !x.testnet_delinquent, provider_pct: x.provider_pct, datacenter_pct: x.site_pct, href: `/validator/?id=${x.vote}` }));
  const short = rows?.filter(x => x.metrics_missed > LIMIT.metrics_hours && x.state && x.state !== 'None'), sumOf = (list) => list.reduce((a, x) => a + fromFoundation(x), 0), risk = counted?.risk || (rows?.some(x => x.state) ? { lose: short.length, none: short.filter(x => x.metrics_missed >= (sent?.hours ?? Infinity)).length, sol: sumOf(short) } : null);
  // those who hold the stake today and lose it with the next version: not those who have lost it already
  const near = next && rows?.some(x => x.state) ? rows.filter(x => x.version_from_epoch === next.epoch && !(x.fails || []).includes('version') && x.state !== 'None') : null, soon = (p?.versions || []).find(v => v.epoch === next?.epoch)?.at_risk || counted?.soon || (near ? { validators: near.length, sol: sumOf(near) } : null);
  return {
    title: "Does my validator meet the rules of the Foundation's program?", at: s.timestamp, epoch: s.epoch, lead,
    asks: [
      ['What does the program ask for?', [`Agave ${need.agave} or Firedancer ${need.firedancer}, or newer, and no Frankendancer${next ? `; from epoch ${next.epoch} Agave ${next.agave} or Firedancer ${next.firedancer}` : ''}.`, `A commission of ${LIMIT.commission_pct}% or less, and of ${LIMIT.mev_commission_pct}% or less on MEV.`, `A hosting provider with less than ${LIMIT.provider_pct}% of all stake and a datacenter with ${LIMIT.site_pct}% or less.`, `No more than ${old ? `${num(old.sol)} SOL of stake from others now, and ${num(LIMIT.others_new_sol)} by the rules of ${ruled};` : `${num(LIMIT.others_new_sol)} SOL of stake from others,`} a testnet node that meets its own rules in 5 of the last 10 epochs, and an operator who answers the Foundation within 24 hours.`, 'For the part of the stake with which the Foundation matches stake from others, the share of skipped blocks over five epochs must also be no more than 5 points above the average of the cluster.', `${ahead ? `From ${day(Date.parse(LIMIT.votes_from))} also` : 'Also'} votes of at least ${LIMIT.votes_pct}% of the cluster median, and metrics every hour.`], 'rules'],
      stakeAtRisk(s, p, LIMIT, risk, today),
      ['Does the Foundation really take its stake back?', [`Yes. On ${day(Date.parse(LATE.day))} at ${LATE.at} UTC it ${link('deactivated', LATE.proof)} [[${(LATE.sol / 1e6).toFixed(2)}M SOL]] on [[${LATE.validators}]] validators, everything the program had given them, and with epoch ${LATE.gone} that stake was gone.`, `Epoch ${LATE.epoch} was the first to need ${LATE.needed}, and ${LATE.seen_h} hours into it they still ran something older. The typical one lost half of all its stake.`, `A validator that updated ${LATE.kept_h} hours into the epoch kept its stake, one that updated ${LATE.lost_h} hours in did not. By the rules the stake comes back once all of them are met again, within one or two epochs.`, ...takenNow(p?.stake, today), ...testnetQueue(p?.testnet), ...(next ? [`Next is epoch [[${next.epoch}]]${begins ? `, ${about(begins)}` : ''}${soon?.validators && soon.sol > 1e4 ? `: [[${num(soon.validators)}]] ${soon.validators === 1 ? 'validator that holds' : 'validators that hold'} the Foundation's stake now, [[${sol(soon.sol)}]] of it, still ${soon.validators === 1 ? 'has' : 'have'} to update` : ''}.`] : [])], 'late'],
      ['How are votes counted under Alpenglow?', ['A vote lands when the reward certificate of a block counts it.', 'Votes are no longer transactions, so the Foundation estimates their number from the vote rewards of the epoch and compares it with the cluster median.', 'Its announcement of 23 December 2026 says average, which is 0.1% lower.', `SONDA ${link('counts the votes one by one', '/missed-votes/')}.`, `Validators with less than ${num(LIMIT.votes_from_sol)} SOL of stake are not measured.`]],
      ...(mayMiss(s) ? [['How many votes may a validator miss?', [`${100 - LIMIT.votes_pct}% of the votes are about [[${mayMiss(s)}]] minutes offline in an epoch.`, ...(largest ? [`But votes can be lost without being offline: if the largest validator never hears yours, that alone is [[${one(largest)}]] of them.`, `${link('See who does not hear yours', '/who-hears-whom/')}.`] : [])]]] : []),
      ...(updateSays(updates) ? [['How long does an update take a validator offline?', updateSays(updates)]] : []),
      ['What does "metrics every hour" mean?', [`The validator sends its metrics to the server of the Solana project, and no more than ${LIMIT.metrics_hours} hours of an epoch may be missing.`, `In Agave that is the variable ${code('SOLANA_METRICS_CONFIG')}, and its value for each cluster is in the ${link('documentation of Anza', METRICS_DOCS)}; in Firedancer it is the setting ${code('telemetry')}, which is on unless somebody has turned it off.`, ...(sent?.too_few != null ? [`SONDA cannot see whether yours arrive, but the Foundation judges it: in epoch ${judged.epoch}, [[${num(sent.too_few)}]] of the ${num(judged.validators)} sent too few, [[${num(sent.none)}]] of them none at all.`, 'Look up a validator of the program here to see how many hours it missed.'] : [`SONDA cannot see whether yours arrive, but the Foundation can: on ${day(Date.parse(LISTED.as_of))} it posted the keys that were not reporting, [[${LISTED.count.mainnet}]] on mainnet and [[${LISTED.count.testnet}]] on testnet.`, 'Look up a validator of the program here to see whether it was on that list.'])]],
      ['What happens when a rule is broken?', ['The Foundation takes its stake away until the validator meets all the rules again.', 'By its rules the version is read when an epoch begins. On 25 December 2026 the check came some hours later, but do not count on it.', 'By its rules the place in the program is gone after ten epochs without that stake.']],
      ['How long can a validator stay in the program?', [`${LIMIT.months} months, counted from the first epoch in which the Foundation could give it stake on mainnet, or until it has more than ${num(LIMIT.others_new_sol)} SOL from others.`, `The Foundation announced this on ${ruled}, together with a limit of ${LIMIT.places} validators at a time: members outside the new rules retire in weekly groups and may apply to stay.`, ...(old ? [`In epoch ${old.epoch} it still counted with the old limit, ${num(old.sol)} SOL.`] : []), ...(grown != null && members ? [`[[${num(grown)}]] of the [[${num(members)}]] members ${grown === 1 ? 'has' : 'have'} more than ${num(LIMIT.others_new_sol)} SOL from others.`] : [])]],
    ],
    table: all ? {
      name: 'Validators of the program that have to update', columns: [C.name, C.stake, ['client', 'Client'], ['version', 'Version'], ['needs_version', 'Needs'], ['from_epoch', 'From epoch', String], ['votes_pct', 'Votes, % of the median', (v) => v.toFixed(2)]],
      rows: all.filter(x => x.from_epoch != null).slice(0, 50), all,
    } : { name: 'What the program asks for', columns: [['rule', 'Rule'], ['limit', 'What it asks for'], ['since', 'Since']], rows: rules.map(([rule, limit, since]) => ({ rule, limit, since })) },
  };
}

export const PAGES = {
  '/sfdp/': { file: 'sfdp', read: { summary: `${NOW}network_summary`, sfdp: `?${NOW}sfdp`, cards: `?${NOW}cards`, updates: `?${PAST}updates` }, say: sfdpPage },
};
export const wordsOf = speaker(PAGES);
