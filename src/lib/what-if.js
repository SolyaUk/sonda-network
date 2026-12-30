/**
 * What goes silent when hosting providers, cities, countries or software fail (src/pages/what-if.astro).
 * It is counted validator by validator, so whoever stands at a failed host in a failed country is
 * counted once. Only numbers and strings here, no page.
 */
import { codeOf } from './clients.js';
import { failureOf, STOPS } from './decentralization.js';

export const KINDS = [['provider', 'Hosting providers'], ['city', 'Cities'], ['country', 'Countries'], ['client', 'Software']];
const known = (k) => !!k && !/^(unknown|unresolved|null|undefined|\?\?)\b/i.test(k);

/** The place of a server as the switches know it. */
const placeOf = (g) => ({ provider: g.provider || g.asn_name || null, city: g.city ? `${g.city}, ${g.country_code}` : null, country: g.country_code || null });
/** Where a node of this validator waits right now (second_server, analyzer 3.38.0): the server that it does not run on, null when none is seen or it has moved only once ("maybe"), as the collector counts it. */
function waitsAt(r) {
  if (Array.isArray(r.other_server)) return placeOf({ provider: r.other_server[0], country_code: r.other_server[1], city: r.other_server[2] });   // out of cards.json
  const x = r.second_server, p = x?.waits?.in_gossip && x.kind !== 'maybe' ? (x.runs_on === 'second' ? x.main : x.second) : null;
  return p ? placeOf(p) : null;
}
/** Validators with stake as { sol, provider, city, country, client, code, other }; labelOf reads the client of a record, other = the place of a node that waits. */
export function unitsOf(records, labelOf) {
  return (records || []).filter(r => (r.activated_stake_lamports || 0) > 0).map(r => {
    const g = r.geolocation || {}, client = labelOf(r), code = client && known(client) ? codeOf(client) : null, other = waitsAt(r);
    return { other: other && { ...other, client: client || null, code }, sol: r.activated_stake_lamports / 1e9, ...placeOf(g), client: client || null, code };
  });
}
export const totalOf = (units) => units.reduce((s, u) => s + u.sol, 0);
/** "provider:TeraSwitch" -> what the switch turns off; "code:agave" is every client on that code. */
export function hits(u, key) {
  const at = key.indexOf(':'), kind = key.slice(0, at), name = key.slice(at + 1);
  return kind === 'code' ? (name === 'agave' ? u.code === 'agave' || u.code === 'both' : u.code === name) : u[kind] === name;
}
/** { sol, pct, validators, by: Map(city -> SOL that is off), state, waits: { pct, validators } } of everything that is switched off; waits = those of them with a node on a server that is still on. */
export function offOf(units, chosen, total = totalOf(units)) {
  const keys = [...chosen], by = new Map();
  let sol = 0, n = 0, ready = 0, m = 0;
  for (const u of units) if (keys.some(k => hits(u, k))) {
    sol += u.sol; n++; if (u.city) by.set(u.city, (by.get(u.city) || 0) + u.sol);
    if (u.other && !keys.some(k => hits(u.other, k))) { ready += u.sol; m++; }
  }
  const pct = total ? (100 * sol) / total : 0;
  return { sol, pct, validators: n, by, state: failureOf(pct), waits: { pct: total ? (100 * ready) / total : 0, validators: m } };
}
/** What can be switched off of one kind, the largest first: { key, name, pct, on, validators }; on = the part that is not off already. */
export function switchesOf(units, kind, chosen = new Set(), total = totalOf(units)) {
  const map = new Map(), keys = [...chosen];
  for (const u of units) {
    if (!known(u[kind])) continue;
    const x = map.get(u[kind]) || map.set(u[kind], { key: `${kind}:${u[kind]}`, name: u[kind], sol: 0, still: 0, validators: 0 }).get(u[kind]);
    x.sol += u.sol; x.validators++;
    if (!keys.some(k => hits(u, k))) x.still += u.sol;
  }
  return [...map.values()].map(x => ({ key: x.key, name: x.name, pct: (100 * x.sol) / total, on: (100 * x.still) / total, validators: x.validators })).sort((a, b) => b.pct - a.pct || b.validators - a.validators);
}
/** Client code as one switch: a bug in it would hit every client that is built on it. */
export function codesOf(units, chosen = new Set(), total = totalOf(units)) {
  return [['agave', 'Everything on Agave code'], ['firedancer', 'Everything on Firedancer code']].map(([code, name]) => {
    const key = `code:${code}`, all = units.filter(u => hits(u, key)), left = all.filter(u => ![...chosen].some(k => hits(u, k)));
    return { key, name, pct: (100 * totalOf(all)) / total, on: (100 * totalOf(left)) / total, validators: all.length };
  }).filter(x => x.validators);
}
/** The fewest of one kind that stop finality together: { list, pct }; list = [[name, share], ...], the largest first. */
export function fewestOf(shares, limit = STOPS) {
  const list = [];
  let pct = 0;
  for (const [name, v] of shares) { if (pct >= limit) break; list.push([name, v]); pct += v; }
  return pct >= limit ? { list, pct } : null;
}
/** ?off=provider:TeraSwitch~country:DE */
export const readOff = (text) => new Set((text || '').split('~').filter(k => /^(provider|city|country|client|code):.{1,80}$/.test(k)).slice(0, 40));
export const writeOff = (chosen) => [...chosen].join('~');
