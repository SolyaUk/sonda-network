/**
 * Homepage, "Live infrastructure status", below the tiles: the nodes that are not validators, each kind as a ring over its
 * list. Public RPC nodes on every cluster; DoubleZero and its links on mainnet; the endpoints of Solana and Jito elsewhere.
 * All of it is in the summary: metrics.rpc, metrics.doublezero, metrics.endpoints, record_counts.
 */
import { fmt, plural } from './formatters.js';
import { OTHERS, ringCard, ringItems } from './ring-card.js';
import { esc } from './ui.js';

const known = (o) => Object.keys(o || {}).filter(k => k && k !== '??' && k !== 'Unknown').length;
const hosts = (x) => x?.provider_distribution || x?.asn_distribution || {};
/** "5 hosts run half of them", in the middle of a ring. */
const halfOfThem = (half, one, many, verbs) => [fmt(half.n), `${half.n === 1 ? `${one} ${verbs[0]}` : `${many} ${verbs[1]}`} half of them`];

function rpcCards(d, opts) {
  const rpc = d.metrics.rpc, sol = d.metrics.endpoints?.solana, dz = d.metrics.doublezero;
  if (!rpc?.total) return [];
  // total counts every node with an open RPC port, record_counts.rpc only those that do not validate
  const own = Math.max(0, rpc.total - (d.record_counts?.rpc ?? rpc.total)), on = [own && `${fmt(own)} on validators`, dz?.rpc > 0 && `${fmt(dz.rpc)} on DoubleZero`].filter(Boolean);
  const a = ringItems(hosts(rpc), 'provider', { ...opts, many: 'more hosts' }), b = ringItems(rpc.country_distribution, 'country', { ...opts, many: 'more countries', links: false }), cities = known(rpc.city_distribution);
  return [
    ringCard({ title: 'Public RPC by host', count: a.count, items: a.items, mid: halfOfThem(a.half, 'host', 'hosts', ['runs', 'run']), rows: 4,
      says: `<b>${plural(rpc.total, 'node')}</b> open to everyone${on.length ? `, ${on.join(', ')}` : ''}` }),
    ringCard({ title: 'Public RPC by country', count: b.count, items: b.items, mid: halfOfThem(b.half, 'country', 'countries', ['has', 'have']), rows: 4,
      says: `In <b>${plural(cities, 'city', 'cities')}</b>${sol?.total > 0 ? `. ${sol.reachable === sol.total ? `All ${fmt(sol.total)}` : `${fmt(sol.reachable ?? 0)} of ${fmt(sol.total)}`} official endpoints answer` : ''}` }),
  ];
}

function doubleZeroCards(dz, opts) {
  const nh = dz?.network_health;
  if (!nh) return [];
  const a = ringItems(hosts(dz.device_geo), 'provider', { ...opts, many: 'more networks', links: false });
  const state = [['healthy', nh.links_healthy, 'var(--status-good)'], ['degraded', nh.links_degraded, 'var(--status-warning)'], ['unavailable', nh.links_unavailable, 'var(--status-critical)']].filter(([, n]) => n > 0);
  const items = state.map(([label, value, color]) => ({ key: label, label, value, pct: (100 * value) / nh.links_total, color }));
  const lost = nh.links_total - state.reduce((s, [, n]) => s + n, 0);
  if (lost > 0) items.push({ key: 'others', label: 'no data', value: lost, pct: (100 * lost) / nh.links_total, color: OTHERS });
  const bad = [...(nh.link_issues || []).map(x => [x.source_target, x.quality, x.quality === 'unavailable' ? 0 : 1, x.packet_loss > 0 && x.packet_loss < 100 ? `${Number(x.packet_loss).toFixed(1)}% of the packets are lost` : '']), ...(nh.devices_issues || []).map(x => [x.device_id, String(x.status).replace(/_/g, ' '), 2, x.location])].sort((x, y) => x[2] - y[2]);
  const FIRST = 4 - items.length, more = bad.length - FIRST;
  const after = bad.slice(0, more === 1 ? FIRST + 1 : FIRST).map(([name, what, , tip]) => `<li class="rc-issue"${tip ? ` data-tip="${esc(tip)}"` : ''}><i></i><div><span>${esc(name)}</span></div><em>${esc(what)}</em></li>`).join('') + (more > 1 ? `<li class="rc-issue"><i></i><div><span>${fmt(more)} more</span></div></li>` : '');
  return [
    ringCard({ title: 'DoubleZero by network', count: a.count, items: a.items, mid: halfOfThem(a.half, 'network', 'networks', ['has', 'have']), rows: 4, says: `<b>${plural(dz.devices ?? nh.devices_total, 'device')}</b> of ${plural(dz.contributors?.length || 0, 'contributor')}, ${plural(dz.multicast_groups?.length || 0, 'multicast group')}` }),
    ringCard({ title: 'DoubleZero links', count: nh.links_total, items, mid: [fmt(nh.links_healthy), `of ${fmt(nh.links_total)} links are healthy`], says: `${nh.devices_reporting === nh.devices_total ? `All <b>${fmt(nh.devices_total)}</b> devices report` : `<b>${fmt(nh.devices_reporting)}</b> of ${fmt(nh.devices_total)} devices report`}`, text: (it) => fmt(it.value), after }),
  ];
}

/** Endpoints of one service: how many answer stands in the middle, the ring says where they are. */
function endpointCard(title, e, dim, groups, many, opts) {
  const total = (e?.total ?? 0) - (e?.unverifiable ?? 0), r = ringItems(groups, dim, { ...opts, many, links: false });
  if (total < 3 || !r.items.length) return [];   // one or two are in the tiles above
  return [ringCard({ title, count: r.count, items: r.items, mid: [`${fmt(e.reachable ?? 0)}/${fmt(total)}`, 'answer right now'], text: (it) => fmt(it.value), rows: 4 })];
}

export function nodesHtml(d, cluster) {
  const opts = { summary: d, cluster }, ep = d?.metrics?.endpoints || {}, cards = rpcCards(d, opts);
  if (cluster === 'mainnet-beta') cards.push(...doubleZeroCards(d.metrics.doublezero, opts));
  else {
    cards.push(...endpointCard('Solana endpoints by host', ep.solana, 'provider', hosts(ep.solana), 'more hosts', opts));
    cards.push(...(ep.jito?.total ? endpointCard('Jito endpoints by city', ep.jito, 'city', ep.jito.city_distribution, 'more cities', opts) : endpointCard('Solana endpoints by country', ep.solana, 'country', ep.solana?.country_distribution, 'more countries', opts)));
  }
  return cards.join('');
}
