/** Words of /join: snapshots and shred versions. */
import { bestOf, entriesOf, joinFile, namedCount, picksOf, sizeText } from '../join.js';
import { code, day, list, many, num, speaker, up, word } from './base.js';

const JOIN = [['mainnet', 'mainnet-beta', 'mainnet'], ['testnet', 'testnet', 'testnet'], ['devnet', 'devnet', 'devnet'], ['community', 'alpenglow-community', 'the community cluster']];

/** Who gives a snapshot of a cluster now, its shred version and entrypoints. `when` goes before the first words, for a text that is read away from the page. */
export function joinLead(d, where, when = '') {
  const of = where.startsWith('the ') ? where : `Solana ${where}`, first = (t) => (when ? `${when}, ${t}` : up(t));
  if (!d.live) return [first(`${of} stands still: nobody can join until it runs again.`)];
  const entry = entriesOf(d), ok = entry.filter(e => e.up !== false).length, best = bestOf(d), n = d.counts?.fresh ?? 0, named = namedCount(d);
  const known = !named || !n ? '' : named.give === named.all ? `, all ${word(named.all)} known validators from the Agave docs among them` : named.give ? `, but only ${word(named.give)} of the ${word(named.all)} known validators from the Agave docs ${named.give === 1 ? 'does' : 'do'}` : '';
  return [
    first(n ? `[[${many(n, 'node')}]] of ${of} ${n === 1 ? 'gives' : 'give'} a fresh snapshot, less than an hour old${known}.` : `no node of ${of} that we asked gives a snapshot less than an hour old.`),
    named && !named.give ? `None of ${n ? 'them is' : 'its nodes is'} among the ${word(named.all)} known validators from the Agave docs, and the example command there asks only those ${word(named.all)}.` : null,
    `The shred version is [[${d.shred_version}]], and ${ok === entry.length ? (ok === 1 ? 'the entrypoint answers' : `all ${word(ok)} entrypoints answer`) : `${ok ? word(ok) : 'none'} of the ${word(entry.length)} entrypoints ${ok > 1 ? 'answer' : 'answers'}`}.`,
    best.full ? `A full snapshot is [[${sizeText(best.full)}]].` : null,
  ].filter(Boolean);
}

/** Whom to name with --known-validator, as a sentence. */
function joinPicks(d) {
  const ids = picksOf(d), from = ids.map(id => d.sources.find(x => x.identity === id));
  return ids.length ? `To take one, name ${ids.length === 1 ? 'this node' : 'these'} with ${code('--known-validator')}: ${list(from.map(x => `${code(x.identity)} in ${x.city}`))}.` : null;
}

function joinPage(data) {
  const all = JOIN.map(([key, cluster, where]) => ({ key, cluster, where, d: data[key] })).filter(x => x.d?.shred_version), main = all.find(x => x.key === 'mainnet');
  if (!main) return null;
  const at = main.d.meta.generated, when = `At ${at.slice(11, 16)} UTC on ${day(at)}`, sized = all.map(x => [x, bestOf(x.d)]).filter(([x, b]) => b.full > 1e9 && x.key !== 'community').sort((a, b) => b[1].full - a[1].full), say = (f) => list(all.map(f));
  const question = { mainnet: 'Where do I get a Solana mainnet snapshot?', testnet: 'Where do I get a testnet snapshot?', devnet: 'Where do I get a devnet snapshot?', community: 'Where do I get a snapshot of the community cluster?' };
  return {
    title: 'Where to get a Solana snapshot', at,
    lead: [
      `${when} a fresh snapshot comes from ${say((x) => `[[${num(x.d.counts.fresh)}]] ${x === main ? `${x.d.counts.fresh === 1 ? 'node' : 'nodes'} of ${x.where} (shred version ${x.d.shred_version})` : `of ${x.where} (${x.d.shred_version})`}`)}.`,
    ],
    asks: [
      ...all.map(x => [question[x.key], [...joinLead(x.d, x.where, when), joinPicks(x.d)].filter(Boolean)]),
      ['What is a shred version?', ['A number that all nodes of a cluster share.', `A node with another one is ignored, so ${code('--expected-shred-version')} has to be right.`, 'It changes when the cluster is restarted.', 'SONDA reads it from the network every ten minutes.']],
      ['"Unable to find any RPC peers": what is wrong?', [`With ${code('--only-known-rpc')} a node downloads only from the validators named with ${code('--known-validator')}, and it gives up after five minutes if none of them announces an RPC address.`, 'Name one that gives a snapshot now.', `Or leave out ${code('--only-known-rpc')}: then any node may send the snapshot, and its hash still has to match the one your known validators announce.`]],
      ['"Giving up, did not get newer snapshots from the cluster": what is wrong?', ['In three minutes no node offered a snapshot with a hash that your known validators announce.', 'One reason is a known validator that makes no snapshots: then there is nothing to compare with.', 'Name one that does.']],
      ['Can I trust a snapshot from a stranger?', ['Only as far as you trust your known validators: the hash has to match theirs.', 'If you name none, nothing is checked at all.', 'This page shows how many other nodes give the same hash.']],
      ...(sized.length ? [['How large is a Solana snapshot?', [`On ${day(at)} a full snapshot is ${list(sized.map(([x, b]) => `[[${sizeText(b.full)}]] on ${x.where}`))}.`, 'An incremental one, which brings it up to date, is mostly well under 1 GB.', `A node that was off for a few minutes needs neither: with ${code('--no-snapshot-fetch')} it starts from its own.`]]] : []),
      ['How does SONDA know who gives one?', ['Every ten minutes it asks each node that announces an RPC address which snapshot it has.', 'It does not download any, so it cannot tell how fast they are.']],
    ],
    table: {
      name: 'Snapshots, shred versions and entrypoints of every cluster', columns: [['cluster', 'Cluster'], ['shred_version', 'Shred version', String], ['entrypoints', 'Entrypoints that answer'], ['fresh_snapshots', 'Nodes with a fresh snapshot'], ['snapshot_gb', 'Full snapshot', (v) => sizeText(v * 1e9), 'GB'], ['genesis_hash', 'Genesis hash']],
      rows: all.map(x => { const e = entriesOf(x.d), b = bestOf(x.d), answer = e.filter(y => y.up !== false); return { cluster: x.where.replace('the ', ''), shred_version: x.d.shred_version, entrypoints: `${answer.length} of ${e.length}`, answering: answer.map(y => y.at).join(' '), fresh_snapshots: x.d.counts.fresh, snapshot_gb: b.full == null ? null : Number((b.full / 1e9).toPrecision(3)), known_validators: picksOf(x.d).join(' '), genesis_hash: x.d.genesis_hash }; }),
    },
  };
}

export const PAGES = {
  '/join/': { file: 'join', read: Object.fromEntries(JOIN.map(([key, cluster]) => [key, joinFile(cluster)])), say: joinPage },
};
export const wordsOf = speaker(PAGES);
