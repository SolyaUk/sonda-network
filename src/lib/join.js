/**
 * How to join a cluster today, from snapshots.json (the backend asks every ten minutes who gives
 * a snapshot, R15.31): the lines for the start script of a node, whom it could trust, and what
 * has become of the validators that the documentation of Agave names.
 *
 * Nothing of the page here: the words of the page and the server for assistants use it too.
 */
import { continentOf } from './countries.js';
import { spanText } from './status.js';

export const joinFile = (cluster) => `current/${cluster}/snapshots`;
export const DOCS = 'https://docs.anza.xyz/clusters/available';
/** A snapshot this old at most: the rest of the chain is replayed in minutes, not in hours. The same as `fresh` of the backend. */
export const FRESH_MIN = 60;
/** How many to trust when the documentation names nobody who gives a snapshot. */
const PICKS = 3;

export const behindMin = (x, d) => (x.behind_slots == null || !d.slot_ms ? null : (x.behind_slots * d.slot_ms) / 60000);
/** "20 s", "3.4 min", "2 h 5 min", "8 d" */
export const behindText = (min) => (min == null ? '' : min < 1 ? `${Math.max(1, Math.round(min * 60))} s` : min < 10 ? `${min.toFixed(1).replace(/\.0$/, '')} min` : spanText(min));
export const isFresh = (x, d) => { const min = behindMin(x, d); return min != null && min <= FRESH_MIN; };
/** "9.1 GB", "110 MB", "0.9 MB" */
export const sizeText = (bytes) => (bytes == null ? '' : bytes >= 1e10 ? `${Math.round(bytes / 1e9)} GB` : bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : bytes >= 1e7 ? `${Math.round(bytes / 1e6)} MB` : `${(bytes / 1e6).toFixed(1)} MB`);

/**
 * Entry points by the name to write down, without repeats; `up` null: not checked. Any node of the gossip network can be one, so
 * where the documentation names none the backend adds nodes that have been there the longest and answer now: more, epochs.
 */
export function entriesOf(d) {
  const by = new Map();
  for (const e of d.entrypoints || []) { const at = e.host || e.address; if (at && !by.get(at)?.up) by.set(at, { at, up: e.reachable }); }
  for (const e of d.more_entrypoints || []) if (e.address && !by.has(e.address)) by.set(e.address, { at: e.address, up: true, more: true, epochs: e.age_epochs ?? null });
  return [...by.values()];
}

/**
 * Whose snapshots to accept, when nobody has chosen: on mainnet those that the documentation
 * names; elsewhere the named ones that do give a snapshot and, when these are fewer than three,
 * others whose file is the same as that of most nodes, from different hosts and cities. near: a
 * continent, its nodes come first.
 */
export function picksOf(d, near = null) {
  const all = d.sources || [], named = all.filter(s => s.in_docs && isFresh(s, d));
  if (d.meta?.listed === 'docs' || named.length >= PICKS) return named.map(s => s.identity);
  const steady = all.filter(s => !s.in_docs && isFresh(s, d) && s.same_hash > 0 && !s.other_hash && (s.gave_pct ?? 100) >= 95);
  // the most common file first; the order of the backend (fresh, steady, quick to answer) stays among equals
  const pools = [near ? steady.filter(s => continentOf(s.country_code) === near) : [], steady].map(l => [...l].sort((a, b) => b.same_hash - a.same_hash)), out = [...named];
  const free = [(s) => !out.some(x => x.provider === s.provider || x.city === s.city), (s) => !out.some(x => x.provider === s.provider), () => true];
  for (const pool of pools) for (const ok of free) for (const s of pool) if (out.length < PICKS && !out.includes(s) && ok(s)) out.push(s);
  return out.map(s => s.identity);
}

const up = (d) => { const e = entriesOf(d), ok = e.filter(x => x.up !== false); return (ok.length ? ok : e).map(x => x.at); };
/** Options of agave-validator; every fork of Agave (Jito, JitoBAM, Harmonic, Rakurai) takes the same ones. */
export function agaveLines(d, ids) {
  return [
    ...up(d).map(at => `--entrypoint ${at}`),
    `--expected-genesis-hash ${d.genesis_hash}`,
    ...(d.shred_version ? [`--expected-shred-version ${d.shred_version}`] : []),
    ...ids.map(id => `--known-validator ${id}`),
    ...(ids.length ? ['--only-known-rpc'] : []),
  ].map(x => `${x} \\`).join('\n');
}
/** The same for config.toml of Firedancer. */
export function firedancerLines(d, ids) {
  const texts = (a) => a.map(x => `    "${x}",`).join('\n');
  return `[gossip]\nentrypoints = [\n${texts(up(d))}\n]\n\n[consensus]\nexpected_genesis_hash = "${d.genesis_hash}"\n${d.shred_version ? `expected_shred_version = ${d.shred_version}\n` : ''}${ids.length ? `\n[snapshots.sources.gossip]\nallow_any = false\nallow_list = [\n${texts(ids)}\n]\n` : ''}`.trimEnd();
}

/** What has become of a validator that the documentation names: [kind, what to say]. */
export function namedState(v, d) {
  if (v.gives) return ['ok', `gives a snapshot, ${behindText(behindMin(v, d))} behind the chain`];
  if (!v.online) return ['gone', 'is not in the network now'];
  if (!v.rpc) return ['idle', 'runs, but offers no RPC to take a snapshot from'];
  return v.gives == null ? ['idle', 'has an RPC that has not been asked yet'] : ['idle', 'has an RPC, but gives no snapshot'];
}
/** How many of them help a new node now; null where the documentation names nobody. */
export const namedCount = (d) => (d.docs?.validators?.length ? { all: d.docs.validators.length, give: d.docs.validators.filter(v => v.gives).length } : null);

/** The freshest snapshot and what has to be downloaded with it. */
export function bestOf(d) {
  // a node may tell what it has without the size of the file: then the size is that of the next one that does
  const freshest = (a, x) => (!a || x.behind_slots < a.behind_slots ? x : a), list = (d.sources || []).filter(s => isFresh(s, d)), s = list.reduce(freshest, null), sized = s?.full_bytes != null ? s : list.filter(x => x.full_bytes != null).reduce(freshest, null);
  const behind = s?.behind_slots ?? Math.min(...(d.places || []).filter(p => p.fresh).map(p => p.behind_slots));
  return { min: Number.isFinite(behind) ? behindMin({ behind_slots: behind }, d) : null, full: sized?.full_bytes ?? null, more: sized?.incremental_bytes ?? null };
}
