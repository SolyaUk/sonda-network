/**
 * What transactions of a cluster are signed with, and the marks for it: a key for the usual
 * Ed25519, a shield over a lattice for post-quantum signatures (SIMD-0759, ML-DSA-44, whose
 * strength rests on lattices). The tile and the strip read metrics.post_quantum, which only
 * the community cluster has so far: when another cluster gets the feature, they change by
 * themselves. The mark in the switcher and in the banner is fixed to the community cluster.
 */
const svg = (size, body) => `<svg class="sig-ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const LATTICE = [[8.6, 8.8], [12, 8.8], [15.4, 8.8], [10.3, 12], [13.7, 12], [12, 15.2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.25"/>`).join('');

export const pqIcon = (size = 18) => svg(size, `<path d="M12 2.5l8 3v6c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10v-6z"/><g fill="currentColor" stroke="none">${LATTICE}</g>`);
export const keyIcon = (size = 18) => svg(size, '<circle cx="8" cy="15.5" r="4.5"/><path d="M11.3 12.3L20 3.5M16.2 7.3l3 3"/>');

export const PQ_TIP = 'Transactions here can carry post-quantum signatures (ML-DSA-44, SIMD-0759) next to the usual Ed25519 ones';

/** True where the protocol accepts post-quantum signatures. */
export function isPostQuantum(summary) {
  return summary?.metrics?.post_quantum?.features?.tx_v2?.active === true;
}

// The plan of the Solana Foundation: solana.com/news, 17 December 2026
const PLAN = { 'mainnet-beta': '. The plan of December 2026 is to have them on mainnet in February 2027' };

/** The "Signatures" tile of the chain vitals on the homepage. */
export function signaturesTile(summary) {
  return isPostQuantum(summary)
    ? { name: 'Signatures', tip: PQ_TIP, main: `<span class="vital-accent">${pqIcon()}Post-quantum</span>`, sub: 'ML-DSA-44, Ed25519', textMain: true, status: 'ok' }
    : { name: 'Signatures', tip: `Transactions are signed with Ed25519. Post-quantum signatures (ML-DSA-44, SIMD-0759) are not active on this cluster yet: they are tested on the community cluster${PLAN[summary?.cluster] || ''}`, main: `<span>${keyIcon()}Ed25519</span>`, sub: 'no post-quantum yet', textMain: true, status: 'ok' };
}
