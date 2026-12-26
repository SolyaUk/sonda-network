/**
 * The place of a validator as SIMD-0674 writes it into a vote account: three whole metres from
 * the centre of the Earth (ECEF, WGS84), at height zero. Checked against the four examples of the
 * proposal: 50.11, 8.68 gives 4051542, 618526, 4870645.
 */
const A = 6378137, E2 = 0.00669437999014, RAD = Math.PI / 180;
export function ecef(lat, lon) {
  if (lat == null || lon == null || !Number.isFinite(+lat) || !Number.isFinite(+lon)) return null;
  const s = Math.sin(lat * RAD), c = Math.cos(lat * RAD), n = A / Math.sqrt(1 - E2 * s * s);
  return [n * c * Math.cos(lon * RAD), n * c * Math.sin(lon * RAD), n * (1 - E2) * s].map(v => Math.round(v) + 0);
}
/** The check that every client makes, from the proposal: is the point within about a kilometre of the surface. */
export function onSurface([x, y, z]) {
  const q = BigInt(x) ** 2n + BigInt(y) ** 2n + BigInt(z) ** 2n + ((442n * BigInt(z) ** 2n) >> 16n), d = q - 40680631590769n;
  return [x, y, z].every(v => Math.abs(v) <= 6378138) && (d < 0n ? -d : d) <= 12756274000n;
}
export const PROPOSAL = 'https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0674-validator-location-registration.md';
export const LEADERS = 'https://github.com/solana-foundation/solana-improvement-documents/pull/675';
/** Light in fibre goes 102 km there and back in a millisecond: a ping cannot be faster. */
export const soonestMs = (km) => km / 102;
/** What a place rests on, geolocation.basis: [in a table, in a list of all]. */
export const PROOFS = { ping: ['ping', 'by ping'], neighbours: ['its neighbours', 'by their neighbours in the same block of addresses'], route: ['the routers before it', 'by the routers before them'], only_site: ["the provider's own list", 'by the list of the provider itself'], databases: ['databases only', 'by IP databases only'] };
/** What the places of a cluster rest on, from metrics.validators.location_check: [{ k, n, stake, short, long }]. A ping from two networks is the proof, so one from a single network stands apart. */
export function proofRows(c) {
  return Object.entries(PROOFS).filter(([k]) => c?.basis?.[k]?.validators).flatMap(([k, [short, long]]) => {
    const { validators: n, stake_pct: stake } = c.basis[k], one = k === 'ping' ? n - (c.proven ?? n) : 0;
    return one > 0 ? [{ k, n: c.proven, stake: c.proven_stake_pct, short: 'ping, two networks', long: 'by ping from two networks' }, { k: 'one', n: one, stake: stake - c.proven_stake_pct, short: 'ping, one network', long: 'by ping from one network only' }].filter(x => x.n) : [{ k, n, stake, short, long }];
  });
}
