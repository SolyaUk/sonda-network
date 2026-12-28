/** Words of /post-quantum. */
import { change } from '../decisions.js';
import { USUAL } from '../upgrades.js';
import { day, many, nextRelease, NOW, num, one, PAST, PQ_PLAN, speaker, up, word } from './base.js';

/** What has to change on the network, proposal by proposal: [key of metrics.post_quantum.features, proposal, what changes]. */
export const PQ_PARTS = [['tx_8192_bytes', 'SIMD-0742', 'Transactions of up to 8,192 bytes, twice as much as now'], ['tx_v2', 'SIMD-0759', 'Transactions signed with ML-DSA-44'], ['finality', 'SIMD-0772', 'Post-quantum votes that a block is final']];
const daysTo95 = (releases) => { const d = (releases?.releases || []).slice(-6).map(r => r.days_to_95).filter(v => v != null); return d.length ? [Math.min(...d), Math.max(...d)] : null; };

function postQuantum({ summary: s, community: c, releases }) {
  const f = s.metrics.post_quantum?.features, tx = f?.tx_v2, q = c?.metrics?.post_quantum;
  if (!tx) return null;
  const today = Date.parse(s.timestamp), plans = today < PQ_PLAN.over ? 'plans' : 'planned', next = nextRelease(s.metrics.upgrades), days = daysTo95(releases), ready = tx.ready_stake_pct || 0, lead = [];
  if (tx.active) lead.push(`For wallets, yes: mainnet has taken transactions with post-quantum signatures since epoch [[${tx.epoch}]].`, f.finality?.active ? 'The votes of validators have them too.' : 'The votes of validators do not have them yet.');
  else lead.push(`On ${day(s.timestamp)}, ${tx.id ? `validators with [[${one(ready)}]] of the mainnet stake run software that knows post-quantum signatures` : `[[${ready ? one(ready) : '0%'}]] of the mainnet stake runs software with post-quantum signatures`}.`, `The Solana Foundation ${plans} them for ${PQ_PLAN.month}.`);
  const line = tx.active ? 'For wallets, yes: mainnet takes transactions with post-quantum signatures.' : tx.id ? `Not yet: ${one(ready)} of the stake is ready for them.` : 'Not yet: no release of Agave or Firedancer has post-quantum signatures.';
  const when = [];
  if (!tx.active && next) when.push(`The next big release, Agave ${next.release}, is due on mainnet from [[${day(next.recommended[0])}]]${next.activations?.[0] ? `, and its features can go live from [[${day(next.activations[0], next.activations[0].slice(0, 4) !== next.recommended[0].slice(0, 4))}]]` : ''}.`);
  if (!tx.active && days) when.push(`The last six releases reached ${USUAL}% of the stake [[${days[0] === days[1] ? many(days[0], 'day') : `${days[0]} to ${many(days[1], 'day')}`}]] after the call to update.${tx.id ? '' : ` If the new signatures come with ${next ? next.release : 'one of the next'}, readiness stays at zero until then and goes up almost at once.`}`);
  const where = [];
  if (q?.txs) {
    const all = q.pq_senders <= 12, whole = Date.parse(q.updated) - Date.parse(q.since) >= 23 * 3600000;
    where.push(`On the community cluster, where operators run [[${num(c.metrics.validators.total)}]] validators.`, `${whole ? 'In the last 24 hours' : 'So far today'} [[${one(q.pq_share_pct)}]] of its transactions carried an ML-DSA-44 signature, by a sample of three blocks a minute.${all && q.pq_senders ? ` ${up(word(q.pq_senders))} wallet${q.pq_senders === 1 ? ' sends' : 's send'} all of them: this is a test.` : ''}`);
    if (q.avg_bytes_pq && q.avg_bytes_classic) where.push(`One such transaction takes [[${num(q.avg_bytes_pq)} bytes]], an ordinary one ${num(q.avg_bytes_classic)}.`);
  }
  where.push('Programs on mainnet can check such signatures already: a post-quantum multisig of Squads has been live since December 2026. Its fees are still paid by an ordinary wallet.');
  const votes = [f.finality?.active ? 'They have post-quantum signatures too, by SIMD-0772.' : `They are a separate change, SIMD-0772, ${today < PQ_PLAN.over ? 'planned' : 'which was planned'} for ${PQ_PLAN.month} too: next to the usual vote validators sign that a block is final with ML-DSA-44, so nobody can fake that a block is final. SONDA counts its readiness next to the signatures of wallets.`];
  return {
    title: 'Is Solana quantum resistant yet?', about: line, lead,
    asks: [['When will validators be ready?', when, 'when'], ['Where do post-quantum signatures work already?', where, 'where'], ['What about the votes of validators?', votes],
      ['What do I have to do with my SOL?', [`${tx.active ? '' : 'Nothing now. '}An owner has to move SOL and tokens to an address with a post-quantum key${tx.active ? '' : ' once the new signatures are on'}. The Solana Foundation expects it to be one button in a wallet, and exchanges to do it for their clients.`]],
      ['Why does a quantum computer matter?', ['A large enough one could work out the secret key of a wallet from its public key and sign in place of the owner. No such computer exists today. ML-DSA-44 is a standard of NIST, FIPS 204, made to hold against one.']]].filter(([, a]) => a.length),
    table: {
      name: 'What has to change, and who is ready', columns: [['change', 'What changes'], ['simd', 'Proposal'], ['mainnet_ready_stake_pct', 'Mainnet stake that is ready', one], ['mainnet', 'Mainnet'], ['community_ready_stake_pct', 'Community cluster, stake that is ready', one], ['community', 'Community cluster']],
      rows: PQ_PARTS.map(([key, simd, change]) => { const a = f[key] || {}, b = q?.features?.[key] || {}, state = (x) => (x.active ? 'live' : x.id ? 'not live yet' : 'not in any release'); return { change, simd, mainnet_ready_stake_pct: a.ready_stake_pct ?? null, mainnet: state(a), community_ready_stake_pct: b.ready_stake_pct ?? null, community: state(b) }; }),
    },
  };
}

export const PAGES = {
  '/post-quantum/': { file: 'post-quantum', read: { summary: `${NOW}network_summary`, community: 'current/alpenglow-community/network_summary', releases: `${PAST}releases` }, say: postQuantum },
};
export const wordsOf = speaker(PAGES);
