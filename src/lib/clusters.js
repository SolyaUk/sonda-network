/**
 * Cluster keys and the names people see. Keys come from the data and stay in the URLs, so
 * old links keep working: "alpenglow-community" was named when it was the only cluster with
 * Alpenglow. Every cluster runs Alpenglow now, and people call this one the community cluster.
 */
export const CLUSTERS = ['mainnet-beta', 'testnet', 'devnet', 'alpenglow-community'];
export const DEFAULT_CLUSTER = 'mainnet-beta';

/** The one chosen in the header. */
export function getCluster() {
  if (typeof window === 'undefined') return DEFAULT_CLUSTER;
  const stored = localStorage.getItem('sonda-cluster');
  return CLUSTERS.includes(stored) ? stored : DEFAULT_CLUSTER;
}

/** Buttons, chips, labels. */
export const CLUSTER_SHORT = { 'mainnet-beta': 'mainnet', testnet: 'testnet', devnet: 'devnet', 'alpenglow-community': 'community' };

/** The name on its own, as in the status strip. Mainnet dropped "beta" on 16 November 2026 (Solana 1.0); the key stays. */
export const clusterLabel = (c) => (c === 'alpenglow-community' ? 'community cluster' : CLUSTER_SHORT[c] || String(c ?? ''));

/** Inside a sentence: "not on devnet", "not on the community cluster". */
const IN_TEXT = { 'alpenglow-community': 'the community cluster' };
export const clusterInText = (c) => IN_TEXT[c] || CLUSTER_SHORT[c] || c;

/** Key without its suffix, used in CSS class names: cluster-mainnet, cluster-alpenglow. */
export const clusterClass = (c) => `cluster-${String(c).replace(/-beta|-community/g, '')}`;

/** Whose stake it is, for a sentence that is read away from the site: "half of all Solana testnet stake". */
export const stakeOwner = (cluster) => (cluster === 'mainnet-beta' ? 'Solana' : cluster === 'alpenglow-community' ? 'community cluster' : `Solana ${CLUSTER_SHORT[cluster] || cluster}`);
