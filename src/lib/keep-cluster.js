/**
 * A page about mainnet (<BaseLayout only="mainnet">) stands in its look even when another cluster has been
 * chosen before. What it links to is about mainnet too: a link without a cluster gets it just before it is
 * followed, else the validator of a table would be looked for on testnet.
 */
import { OF_EVERY, onlyCluster } from './clusters.js';

export function keepCluster() {
  const cluster = onlyCluster();
  if (!cluster || document.documentElement.dataset.about === 'all') return;
  const name = (e) => {
    const a = e.target instanceof Element && e.target.closest('main a[href]'), url = a && new URL(a.href, location.href);
    if (!url || url.origin !== location.origin || !OF_EVERY.test(url.pathname) || url.searchParams.has('cluster')) return;
    url.searchParams.set('cluster', cluster);
    a.href = url.pathname + url.search + url.hash;
  };
  // pointerdown comes before a click, a new tab and the menu of the right button; click is there for the keyboard
  for (const type of ['pointerdown', 'click']) document.addEventListener(type, name, true);
}
