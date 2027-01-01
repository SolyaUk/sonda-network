/**
 * Homepage, "Software and connections": what validators run and what they are connected to, each question as a ring over
 * its list. Everything is counted over the records, so that a number and the list behind it are the same.
 */
import { halfOf, PIE_PALETTE } from './charts.js';
import { clientLabel, fetchLight, fetchValidatorsCached, isInGossip, isValidatorRecord } from './data.js';
import { clientColor, fmt, plural, shortenIdentity, versionColor } from './formatters.js';
import { OTHERS, ringCard, share } from './ring-card.js';
import { logoHtml, validatorHref } from './validator-table.js';
import { CONTINENTS } from './world-map.js';

const VIOLET = 'var(--accent-violet)', CYAN = 'var(--accent-cyan)', pale = (c, pct) => `color-mix(in srgb, ${c} ${pct}%, var(--bg-card))`;
const sum = (list, f) => list.reduce((s, x) => s + (f(x) || 0), 0), stakeOf = (r) => r.activated_stake_lamports || 0;
const listHref = (cluster, query = '') => `/validators/?cluster=${cluster}${query ? `&${query}` : ''}`;
/** Parts of one whole that are counts: [[key, label, how many, color, query of the list]]. */
const parts = (cluster, whole, rows) => rows.filter(([, , n]) => n > 0).map(([key, label, n, color, query]) => ({ key, label, value: n, pct: (100 * n) / (whole || 1), color, href: query ? listHref(cluster, query) : null }));
const counted = (it) => fmt(it.value);

/** Clients of mainnet, versions elsewhere, by the stake that runs them; whoever is not in gossip has neither and stands last. */
function softwareCard(records, cluster) {
  const by = new Map(), mainnet = cluster === 'mainnet-beta', key = mainnet ? 'client' : 'version';
  const nameOf = mainnet ? (r) => clientLabel(r) || 'Unknown' : (r) => (r.version && r.version !== 'unknown' ? r.version : 'Unknown');
  for (const r of records) {
    const seen = isInGossip(r), name = seen ? nameOf(r) : 'Not in gossip', g = by.get(name) || { name, n: 0, stake: 0, last: !seen };
    g.n++; g.stake += stakeOf(r); by.set(name, g);
  }
  const all = [...by.values()].sort((a, b) => a.last - b.last || b.stake - a.stake || b.n - a.n), whole = sum(all, g => g.stake) || 1, named = all.filter(g => !g.last), top = named.slice(0, 7), rest = [...named.slice(7), ...all.filter(g => g.last)], half = halfOf(named.map(g => g.stake));
  const text = (g) => `${g.name}: ${plural(g.n, 'validator')}, ${share((100 * g.stake) / whole)} of the stake`, color = (name) => (mainnet ? clientColor(name.replace(/\s*\(\d+\)\s*$/, '').trim()) : versionColor(name));
  const items = top.map(g => ({ key: g.name, label: g.name, value: g.stake, pct: (100 * g.stake) / whole, note: fmt(g.n), color: color(g.name), href: listHref(cluster, `${key}=${encodeURIComponent(g.name)}`), title: text(g) }));
  if (sum(rest, g => g.stake) > 0) items.push({ key: 'others', label: rest.length === 1 ? rest[0].name : `${fmt(rest.length)} more`, value: sum(rest, g => g.stake), pct: (100 * sum(rest, g => g.stake)) / whole, color: OTHERS, href: null, title: rest.map(text).join('\n') });
  const one = mainnet ? 'client' : 'version', off = by.get('Not in gossip')?.n || 0;
  return ringCard({ title: mainnet ? 'Clients' : 'Versions', count: named.length, items, mid: [fmt(half.n), `${half.n === 1 ? `${one} runs` : `${one}s run`} half of the stake`], rows: 5, says: `<b>${plural(records.length - off, 'validator')}</b> in gossip${off ? `, ${fmt(off)} not seen there` : ''}` });
}

/** DoubleZero: whoever has a multicast connection can still send nothing over it. */
function doubleZeroCard(records, cluster) {
  const on = records.filter(r => r.dz_connected), send = on.filter(r => r.dz_multicast_publisher), whole = sum(records, stakeOf) || 1;
  if (!on.length) return '';
  const items = parts(cluster, records.length, [['send', 'send blocks by multicast', send.length, VIOLET, 'dz=multicast'], ['on', 'only connected', on.length - send.length, pale(VIOLET, 50)], ['none', 'not connected', records.length - on.length, OTHERS, 'dz=no']]);
  return ringCard({ title: 'DoubleZero', count: records.length, items, mid: [fmt(on.length), 'validators are on its private fiber'], text: counted, says: `<b>${share((100 * sum(on, stakeOf)) / whole)}</b> of the stake. By multicast a block goes to many peers at once` });
}

/** BAM, where separate nodes of Jito put the blocks together; where the validators are that are connected to it. */
function bamCard(records, cluster, bam) {
  const on = records.filter(r => r.bam_node), at = new Map();
  if (!on.length) return '';
  for (const r of on) { const c = CONTINENTS[r.geolocation?.continent_code] ? r.geolocation.continent_code : ''; at.set(c, (at.get(c) || 0) + 1); }
  const places = [...at].sort((a, b) => b[1] - a[1]).map(([c, n], i) => [c || 'other', c ? CONTINENTS[c] : 'place not known', n, pale(CYAN, [100, 72, 52, 38, 28, 20][i] ?? 15), c ? `bam=true&continent=${c}` : null]);
  const whole = sum(records, stakeOf) || 1;
  return ringCard({ title: 'Jito BAM', count: records.length, items: parts(cluster, records.length, [...places, ['none', 'not connected', records.length - on.length, OTHERS, 'bam=false']]), mid: [fmt(on.length), 'validators are connected'], text: counted, rows: 5,
    says: `<b>${share((100 * sum(on, stakeOf)) / whole)}</b> of the stake leaves the order of transactions to ${bam?.node_count ? `${plural(bam.node_count, 'node')} of BAM` : 'BAM'}` });
}

function bothCard(active, cluster) {
  const n = { both: 0, bam: 0, dz: 0, none: 0 };
  for (const r of active) n[r.bam_node && r.dz_connected ? 'both' : r.bam_node ? 'bam' : r.dz_connected ? 'dz' : 'none']++;
  const q = (bam, dz) => `bam=${bam}&dz=${dz}&delinquent=false`;
  return ringCard({ title: 'BAM and DoubleZero', count: active.length, items: parts(cluster, active.length, [['both', 'both', n.both, 'var(--accent-blue)', q(true, 'connected')], ['bam', 'BAM only', n.bam, CYAN, q(true, 'no')], ['dz', 'DoubleZero only', n.dz, VIOLET, q(false, 'connected')], ['none', 'none of them', n.none, OTHERS, q(false, 'no')]]),
    mid: [`${Math.round((100 * n.both) / (active.length || 1))}%`, 'of them use both'], text: counted, says: `<b>${plural(active.length, 'validator')}</b> vote right now` });
}

/** Block production by the slots that a validator had to make blocks in: a measure that does not depend on its stake. */
function productionCard(records, cluster) {
  const active = records.filter(r => !r.delinquent), had = active.filter(r => r.skip_rate != null), n = (f) => had.filter(r => f(r.skip_rate)).length, good = n(x => x < 1), off = records.length - active.length;
  return ringCard({ title: 'Block production', count: records.length, items: parts(cluster, records.length, [['good', 'skip under 1%', good, 'var(--status-good)'], ['mid', 'skip 1 to 5%', n(x => x >= 1 && x <= 5), 'var(--status-warning)'], ['bad', 'skip over 5%', n(x => x > 5), 'var(--status-critical)'], ['new', 'had no slots yet', active.length - had.length, 'var(--line-1)'], ['off', 'delinquent', off, OTHERS, 'delinquent=true']]),
    mid: had.length ? [fmt(good), `of ${fmt(had.length)} make almost all of their blocks`] : ['-', 'nobody had a slot yet'], text: counted });
}

function stakeCard(records, cluster) {
  const rows = records.filter(r => stakeOf(r) > 0).sort((a, b) => stakeOf(b) - stakeOf(a)), whole = sum(rows, stakeOf) || 1, half = halfOf(rows.map(stakeOf)), top = rows.slice(0, 7), rest = rows.slice(7);
  const items = top.map((r, i) => ({ key: r.identity_pubkey, label: r.name || shortenIdentity(r.identity_pubkey), value: stakeOf(r), pct: (100 * stakeOf(r)) / whole, color: PIE_PALETTE[i], mark: logoHtml(r, 18), href: validatorHref(r, cluster) }));
  if (rest.length) items.push({ key: 'others', label: `${fmt(rest.length)} more`, value: sum(rest, stakeOf), pct: (100 * sum(rest, stakeOf)) / whole, color: OTHERS, href: null });
  return ringCard({ title: 'Validators by stake', count: rows.length, items, mid: [fmt(half.n), `${half.n === 1 ? 'validator holds' : 'validators hold'} half of the stake`], rows: 5 });
}

/** Changes of the protocol: those that are on, and those that the software knows and this cluster has not switched on. */
function featuresCard(d) {
  const on = d?.features?.active_count, wait = (d?.metrics?.upgrades?.queue?.length || 0) + (d?.metrics?.upgrades?.later?.length || 0);
  if (!on) return '';
  return ringCard({ title: 'Changes of the protocol', count: on + wait, items: [{ key: 'on', label: 'on', value: on, pct: (100 * on) / (on + wait), color: 'var(--status-good)' }, ...(wait ? [{ key: 'wait', label: 'not switched on yet', value: wait, pct: (100 * wait) / (on + wait), color: OTHERS, href: '/upgrades/' }] : [])], mid: [fmt(on), `of ${fmt(on + wait)} are on`], text: counted });
}

const ABOUT = {
  testnet: ['What is testnet?', 'New versions of validator clients and changes of the protocol are tried here before mainnet, and the cluster is restarted on purpose for new releases. Validators in the program of the Solana Foundation have to run a node here as well. The tokens have no value.'],
  devnet: ['What is devnet?', 'Devnet is for developers of applications. Changes of the protocol come here after testnet, so apps have time to adapt. The tokens have no value.'],
  'alpenglow-community': ['Community cluster (post-quantum)', 'Validators run this cluster together to try protocol changes before testnet gets them. It began as the Alpenglow community cluster and was the proving ground of that consensus (SIMD-0326), which mainnet, testnet and devnet run today. Since the regenesis of December 2026 the test here is post-quantum transaction signatures. Expect restarts, short epochs and pre-release builds.'],
};
function aboutHtml(d, records, cluster) {
  const [title, text] = ABOUT[cluster] || [], active = records.length ? records.filter(r => !r.delinquent).length : d?.metrics?.validators?.total ?? 0, nodes = (d?.metrics?.overall?.total ?? 0) - (d?.record_counts?.['unknown-node'] ?? 0);
  return !title ? '' : `<article class="st-about"><div><h3>${title}</h3><p>${text}</p></div><ul>${[[nodes, 'nodes'], [active, 'validators vote'], [d?.metrics?.rpc?.total ?? 0, 'public RPC']].map(([n, what]) => `<li><b>${fmt(n)}</b>${what}</li>`).join('')}</ul></article>`;
}

/** The delegation program of the Solana Foundation, in one line below the rings of mainnet. */
function programHtml(records, cluster) {
  const state = (s) => records.filter(r => r.sfdp_state === s), own = state('Approved');
  if (!own.length) return '';
  const seen = (f) => new Set(own.map(f).filter(x => x && x !== '??')).size, use = [['on DoubleZero', own.filter(r => r.dz_connected).length, VIOLET, 'sfdp=Approved&dz=connected'], ['send by multicast', own.filter(r => r.dz_multicast_publisher).length, VIOLET, 'sfdp=Approved&dz=multicast'], ['on Jito BAM', own.filter(r => r.bam_node).length, CYAN, 'sfdp=Approved&bam=true']];
  const past = [['retired', 'Retired'], ['from the former testnet queue', 'TestnetOnboarded'], ['rejected', 'Rejected']].map(([name, s]) => [name, state(s).length, s]).filter(([, n]) => n);
  return `<article class="st-program"><div class="st-own"><h3>Program of the Solana Foundation</h3><p><a href="${listHref(cluster, 'sfdp=Approved')}"><b>${fmt(own.length)}</b> validators</a> in ${plural(seen(r => r.geolocation?.country_code), 'country', 'countries')} at ${plural(seen(r => r.geolocation?.provider || r.geolocation?.asn_name), 'host')}</p></div>
    <ul>${use.map(([name, n, color, q]) => `<li><a href="${listHref(cluster, q)}"><span>${name}</span><b>${fmt(n)}</b><i><u style="width:${((100 * n) / own.length).toFixed(1)}%;background:${color}"></u></i></a></li>`).join('')}</ul>
    <p class="st-past">Not in it now: ${past.map(([name, n, s]) => `<a href="${listHref(cluster, `sfdp=${s}`)}">${fmt(n)} ${name}</a>`).join(', ')}. <a href="/sfdp/">Its rules</a></p></article>`;
}

/** All cards of a cluster. records: those of the cluster; pq: the block about post-quantum signatures, which only one cluster has. */
export function storiesHtml(d, list, cluster, pq = '') {
  const records = list.filter(isValidatorRecord), active = records.filter(r => !r.delinquent);
  const cards = cluster === 'mainnet-beta' ? [softwareCard(records, cluster), doubleZeroCard(records, cluster), bamCard(records, cluster, d?.metrics?.bam), bothCard(active, cluster)]
    : [softwareCard(records, cluster), productionCard(records, cluster), stakeCard(active, cluster), cluster === 'testnet' ? doubleZeroCard(records, cluster) : cluster === 'alpenglow-community' ? featuresCard(d) : ''];
  const row = cards.filter(Boolean);
  return `${pq}${aboutHtml(d, records, cluster)}<div class="rc-row${row.length === 3 ? ' is-3' : ''}">${row.join('')}</div>${cluster === 'mainnet-beta' ? programHtml(records, cluster) : cluster === 'testnet' ? '<div class="st-linked" id="st-linked"></div>' : ''}`;
}

/** Testnet: whose keys stand in a record of the program on mainnet, by the state of that record now. */
export async function fillLinked(box, list) {
  const main = (await fetchLight('mainnet-beta', true) || await fetchValidatorsCached('mainnet-beta', 600000))?.records || [], on = new Map(main.filter(r => r?.sfdp_state).map(r => [r.identity_pubkey, r.sfdp_state])), state = new Map(list.filter(r => on.has(r.mainnet_pubkey)).map(r => [r.identity_pubkey, on.get(r.mainnet_pubkey)])), own = list.filter(r => state.has(r.identity_pubkey));
  if (!own.length || !box.isConnected) return;
  const n = (s) => own.filter(r => state.get(r.identity_pubkey) === s).length, good = own.filter(r => state.get(r.identity_pubkey) === 'Approved'), seen = (f) => new Set(good.map(f).filter(x => x && x !== '??')).size;
  const rest = [['from its former testnet queue', n('TestnetOnboarded')], ['retired', n('Retired')], ['rejected', n('Rejected')]].filter(([, x]) => x);
  box.innerHTML = `<article class="st-program"><div class="st-own"><h3>Program of the Solana Foundation</h3><p><b>${fmt(good.length)}</b> of its validators on mainnet run a node here too, in ${plural(seen(r => r.geolocation?.country_code), 'country', 'countries')} at ${plural(seen(r => r.geolocation?.provider || r.geolocation?.asn_name), 'host')}</p></div>
    <p class="st-past">Also here, not in it on mainnet: ${rest.map(([name, x]) => `${fmt(x)} ${name}`).join(', ')}. <a href="/sfdp/">Its rules</a></p></article>`;
}
