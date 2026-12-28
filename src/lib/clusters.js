/**
 * Cluster keys and the names people see. Keys come from the data and stay in the URLs, so
 * old links keep working: "alpenglow-community" was named when it was the only cluster with
 * Alpenglow. Every cluster runs Alpenglow now, and people call this one the community cluster.
 */
export const CLUSTERS = ['mainnet-beta', 'testnet', 'devnet', 'alpenglow-community'];
export const DEFAULT_CLUSTER = 'mainnet-beta';

/** Pages that show the cluster chosen in the header: every page without "only" in its layout. */
export const OF_EVERY = /^\/(?:(?:validators?|datacenters?|history|endpoints|join|data|embed|what-if|who-hears-whom|map|compare)\/?)?$/;

/** The cluster that a page is about whatever has been chosen, <BaseLayout only="...">; null on pages that show every cluster. */
export function onlyCluster() {
  const only = typeof document === 'undefined' ? null : document.documentElement.dataset.only;
  return CLUSTERS.includes(only) ? only : null;
}

/** The one chosen in the header. */
export function getCluster() {
  if (typeof window === 'undefined') return DEFAULT_CLUSTER;
  if (onlyCluster()) return onlyCluster();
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
