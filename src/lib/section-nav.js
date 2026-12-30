/**
 * The cards of a long page by their tags, in the empty middle of the strip under the head: which one is read now, and one
 * press to any other. It takes no room of its own: it comes once the strip has shrunk, and only where the strip is wide enough.
 */
import { esc } from './ui.js';

const SHORT = { 'for the network': 'Network', 'performance pools': 'Pools', 'status page': 'Announced' };
const nameOf = (card) => { if (card.dataset.nav) return card.dataset.nav; const t = (card.querySelector('.v-card-tag')?.textContent || '').trim().toLowerCase(); return SHORT[t] || t.replace(/^./, x => x.toUpperCase()); };

/** cards: the elements in the order of the page, named by their tag or by data-nav; those that are hidden now come into the list when they are shown. */
export function sectionNav(cards) {
  const right = document.querySelector('#status-strip .strip-right');
  if (!right || !cards.length) return;
  const nav = document.createElement('nav');
  nav.className = 'strip-nav'; nav.setAttribute('aria-label', 'On this page');
  right.before(nav);
  let shown = [], waits = 0;
  const mark = () => {
    waits = 0;
    // the one that begins right below the head, as after a press, else the one that takes the most of the screen
    const top = right.closest('.status-strip').getBoundingClientRect().bottom, seen = (c) => { const r = c.getBoundingClientRect(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, top); };
    let now = shown.find(c => Math.abs(c.getBoundingClientRect().top - top - 16) < 24) || null, most = now ? Infinity : 0;
    for (const c of shown) { const v = seen(c); if (v > most + 1) { most = v; now = c; } }
    nav.querySelectorAll('a').forEach((a, i) => { if (shown[i] === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  };
  const draw = () => {
    const now = cards.filter(c => c.offsetHeight > 0 && nameOf(c));
    if (now.length !== shown.length || now.some((c, i) => c !== shown[i])) { shown = now; nav.innerHTML = now.length > 2 ? now.map(c => `<a href="#${esc(c.id)}">${esc(nameOf(c))}</a>`).join('') : ''; }
    mark();
  };
  const watch = new ResizeObserver(() => requestAnimationFrame(draw));
  new Set(cards.map(c => c.parentElement)).forEach(x => watch.observe(x));
  addEventListener('scroll', () => { waits ||= requestAnimationFrame(mark); }, { passive: true });
  draw();
}
