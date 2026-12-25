/**
 * Links to a place inside a page.
 *
 * The pages are filled by scripts, so when the browser looks for a section named in the address
 * (/history#outages) it is still hidden or far from its place. The page goes there again each time
 * something above it grows, until the visitor scrolls, taps or types.
 * A link to a place on the page that is open already scrolls there and unfolds its section.
 */
const HANDS = ['wheel', 'touchmove', 'keydown', 'pointerdown'];

function named(hash) {
  try { return hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch { return null; }
}
/** The element of a hash, its section unfolded; null while it is not on the page. */
function shown(hash) {
  const el = named(hash);
  el?.closest('[data-collapsible].is-collapsed')?.querySelector('.section-title')?.click();
  return el?.getClientRects().length ? el : null;
}

function openAnchor() {
  const { hash } = location;
  // a reload and a step back return to where the visitor was
  if (hash.length < 2 || ['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type)) return;
  const watch = new ResizeObserver(() => shown(hash)?.scrollIntoView({ behavior: 'instant', block: 'start' }));
  const stop = () => { watch.disconnect(); for (const type of HANDS) removeEventListener(type, stop); };
  for (const type of HANDS) addEventListener(type, stop, { passive: true });
  setTimeout(stop, 10000);
  watch.observe(document.body);
}

const bare = (path) => path.replace(/\/$/, '');

export function initAnchors() {
  openAnchor();
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target instanceof Element ? e.target.closest('a[href*="#"]') : null;
    if (!link || link.target === '_blank') return;
    const to = new URL(link.href);
    if (to.origin !== location.origin || bare(to.pathname) !== bare(location.pathname) || (to.search && to.search !== location.search)) return;
    const el = shown(to.hash);
    if (!el) return;
    e.preventDefault();
    if (to.hash !== location.hash) history.pushState(history.state, '', to.hash);
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    // the next Tab goes on from there, as after an ordinary jump
    if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
    el.focus({ preventScroll: true });
  });
}
