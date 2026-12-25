/** Which public endpoints there are and one row for each: now and day by day. No page is needed here (endpoints.js draws them). */
/** Services in the order of the page: key, name, what it is for. */
export const SERVICES = [
  ['jito/block-engine', 'Jito block engines', 'Bundles and transactions with a tip go through them'],
  ['jito/bam', 'Jito BAM nodes', 'They build the blocks of validators that run BAM'],
  ['harmonic/auction', 'Harmonic auction', 'Block builders bid here'],
  ['harmonic/bundles', 'Harmonic bundles', 'Takes bundles of transactions'],
  ['harmonic/tpu-relayer', 'Harmonic TPU relayer', 'Takes transactions for validators and filters them'],
  ['solana/rpc-official', 'Solana public RPC', 'The free address of the Solana Foundation'],
  ['solana/entrypoint', 'Solana entrypoints', 'A node asks them for the way into the cluster when it starts'],
];
/** One of them: "Jito block engine"; bundles stay bundles. */
const NAME = new Map(SERVICES.map(([k, name]) => [k, name.replace(/(engine|node|entrypoint)s$/, '$1')]));

/** "Jito block engine" for a row of endpointRows(). */
export const endpointName = (r) => NAME.get(r.group);

/** "Salt Lake City" of "salt-lake-city". */
const title = (label) => String(label || '').replace(/^alpenglow-/, '').split('-').map(w => w[0]?.toUpperCase() + w.slice(1)).join(' ');

/** One row per endpoint: the state of now joined with its days. */
export function endpointRows(infra, history) {
  const now = new Map();
  for (const r of infra?.records || []) {
    const e = r.endpoint;
    if (!e || e.shared || !SERVICES.some(([k]) => k === `${e.provider}/${e.service}`)) continue;
    const key = `${e.provider}/${e.service}/${e.label}`, x = now.get(key) || { up: null, geo: r.geolocation || {}, nodes: 0 };
    // it answers when one of its addresses does
    if (e.reachable != null) x.up = x.up || e.reachable;
    x.nodes++;
    now.set(key, x);
  }
  const past = new Map((history?.endpoints || []).map(h => [`${h.provider}/${h.service}/${h.region}`, h]));
  return [...new Set([...now.keys(), ...past.keys()])].map(key => {
    const [provider, service, region] = key.split('/'), n = now.get(key), h = past.get(key) || null, g = n?.geo || {};
    return { key, group: `${provider}/${service}`, region, up: n ? n.up : h?.down_since ? false : null, city: g.city || (service === 'entrypoint' ? '' : title(region)), cc: g.country_code || '', host: g.provider || g.asn_name || '', past: h, nodes: n?.nodes || 1, label: service === 'entrypoint' ? title(region) : '' };
  }).filter(r => SERVICES.some(([k]) => k === r.group));
}
