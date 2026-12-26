/**
 * Links to a place inside a page.
 *
 * The pages are filled by scripts, so when the browser looks for a section named in the address
 * (/history/#outages) it is still hidden or far from its place. The page goes there again each time
 * something above it grows, and once when it appears, until the visitor scrolls, taps or types.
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
  const go = () => shown(hash)?.scrollIntoView({ behavior: 'instant', block: 'start' }), watch = new ResizeObserver(go);
  // a page that has kept room for its data does not grow when they come: then the section itself is waited for
  const came = new MutationObserver(() => { if (shown(hash)) { came.disconnect(); go(); } });
  const stop = () => { watch.disconnect(); came.disconnect(); for (const type of HANDS) removeEventListener(type, stop); };
  for (const type of HANDS) addEventListener(type, stop, { passive: true });
  setTimeout(stop, 10000);
  watch.observe(document.body);
  came.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
}

/**
 * Something above may have grown or shrunk on the way, and the bars that stick to the top get their final height only while
 * the page scrolls. So the page is watched until it rests, then the place is put right, unless the visitor has taken over.
 */
function settle(el) {
  const from = scrollY, begun = performance.now();
  let y = from, moved = false, still = 0, right = 0;
  const drop = () => { clearInterval(watch); for (const type of HANDS) removeEventListener(type, drop); };
  const watch = setInterval(() => {
    const past = performance.now() - begun;
    moved ||= scrollY !== from || past > 700;   // a busy page may take a while before it begins to move
    still = scrollY === y ? still + 1 : 0;
    y = scrollY;
    if (past > 6000) drop();
    else if (moved && still >= 2) {
      el.scrollIntoView({ behavior: 'instant', block: 'start' });
      if (scrollY !== y) y = scrollY; else if ((right += 1) > 3) drop();
    }
  }, 80);
  for (const type of HANDS) addEventListener(type, drop, { passive: true });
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
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
    settle(el);
    // the next Tab goes on from there, as after an ordinary jump
    if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
    el.focus({ preventScroll: true });
  });
}
