/** Words of /jagpool. */
import { cardName } from '../cards.js';
import { JAG_GROUPS, jagFromFile, partName, proofOf, provenOf, RECORD_FROM } from '../jagpool.js';
import { C, day, list, NOW, num, one, sol, speaker, up, word } from './base.js';

function jagPool({ jag }) {
  const d = jag?.pool && jag.rows?.[0]?.vote ? jag : jagFromFile(jag);   // the page has its rows already
  if (!d) return null;
  const p = d.pool, n = d.rows.length, sure = provenOf(d.rows), groups = Object.entries(p.groups).map(([k, v]) => `${JAG_GROUPS[k] || k} with [[${num(v)}]]`), parts = Object.entries(p.parts).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), all = parts.reduce((a, [, v]) => a + v, 0);
  const rows = d.rows.map(r => ({
    name: cardName(r), vote_account: r.vote, identity: r.identity, group: r.group, rank: r.rank, score: r.score, stake_sol: Math.round(r.stake_sol), target_sol: Math.round(r.target_sol), ...Object.fromEntries(parts.map(([k]) => [`for_${k}_sol`, Math.round(r.parts?.[k] || 0)])),
    city: r.metro || r.city, district: r.metro && r.metro !== r.city ? r.city : null, country_code: r.country_code, provider: r.provider, asn: r.asn, ...(d.rows.some(x => x.since) ? { here_since: r.since || null } : {}), place_known_by: r.basis, ping_ms: r.rtt_ms, ping_from: r.from, ping_checked: r.checked, in_finality_certificates_pct: r.finality_pct ?? null, shared_risk_pct: r.shared_fate_pct, proof: proofOf(r).text, href: `/validator/?id=${r.vote}`,
  }));
  return {
    title: 'Validators of JagPool', about: `Where its ${num(n)} validators stand${sure === n ? ', proven by ping,' : ''} and how they rank in ${groups.length === 1 ? 'their group' : `their ${word(groups.length)} groups`}.`, at: d.at, epoch: jag.meta?.epoch ?? null,
    lead: [`JagPool stakes [[${sol(p.stake_sol)}]] with [[${num(n)}]] Solana validators and ranks them in ${word(groups.length)} ${groups.length === 1 ? 'group' : 'groups'}, ${list(groups)}.`, sure ? `SONDA has proven where ${sure === n ? 'every one' : `[[${num(sure)}]]`} of them ${sure === n ? 'stands' : 'stand'}.` : ''].filter(Boolean),
    asks: [
      ...(all ? [['What is the stake given for?', [`${up(list(parts.map(([k, v]) => `${partName(k).toLowerCase().replace('jagsol', 'jagSOL')} [[${one((100 * v) / all)}]]`)))}, by the stake that the pool plans for each validator now.`], 'parts']] : []),
      ...(p.shared_fate_pct != null && p.network_shared_fate_pct != null ? [['How spread out is this stake?', [`A SOL that JagPool stakes shares its provider or its country with [[${one(p.shared_fate_pct)}]] of all Solana stake. For the average staked SOL it is [[${one(p.network_shared_fate_pct)}]].`], 'risk']] : []),
      ['How does SONDA know where a validator runs?', ['It asks probes in the same city to ping the node. An answer in under 2 ms from two independent networks can only come from nearby: in that time light in fibre gets no farther than 200 km and back. Databases of addresses can be wrong by a whole country, a ping cannot. For a node that does not answer, its neighbours in the same block of addresses decide.', ...(d.rows.some(r => r.finality_pct != null) ? ['There is a second proof that has nothing to do with addresses. A certificate that makes a block final closes as soon as enough stake has signed, and most stake is in Europe, so a node far from Europe is seldom in it.'] : [])], 'proof'],
    ],
    table: {
      name: 'Validators of the pool by rank', columns: [C.name, ['group', 'Group'], ['rank', 'Rank', num], ['score', 'Score', (v) => v.toFixed(2)], ['stake_sol', 'Stake from the pool', sol], ['target_sol', 'Planned', sol], C.city, C.provider, ...(d.rows.some(x => x.since) ? [['here_since', 'Here since', (v) => (v <= RECORD_FROM ? 'before May 2024' : day(v))]] : []), ['proof', 'Place known']], rows,
    },
  };
}

export const PAGES = {
  '/jagpool/': { file: 'jagpool', read: { jag: `${NOW}jagpool` }, say: jagPool },
};
export const wordsOf = speaker(PAGES);
