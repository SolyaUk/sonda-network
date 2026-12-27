/**
 * One card of a page alone, for an <iframe> on another site: /frame/<page>/?card=<id>&theme=dark,
 * the other options of the address are those of the page. _redirects sends /frame/... to the same
 * file as the page itself, without a function of Cloudflare. BaseLayout sees the address first: it
 * closes the storage of the browser (nothing is read or kept there) and does not count the visit.
 */
import { FRAMES } from '../data/frames.js';
import { esc, showToast } from './ui.js';

const SITE = 'https://sonda.network', PREFIX = '/frame';
export const isFramed = () => document.documentElement.hasAttribute('data-frame');

/** Hides everything but the card and puts the name of SONDA under it. */
export function initFrame() {
  const root = document.documentElement, q = new URLSearchParams(location.search), card = document.getElementById(q.get('card') || ''), path = location.pathname.slice(PREFIX.length) || '/';
  for (let e = card; e && e !== document.body; e = e.parentElement) e.classList.add(e === card ? 'is-framed' : 'is-frame-way');
  for (const k of ['card', 'theme']) q.delete(k);
  const to = `${path}${q.size ? `?${q}` : ''}`, mark = document.createElement('a');
  mark.className = 'frame-mark'; mark.href = to; mark.target = '_blank'; mark.rel = 'noopener';
  mark.innerHTML = `<img src="/logo-96.png" alt="" width="18" height="18"><b>SONDA</b><span>${card ? 'live from' : 'this chart has moved, open'} sonda.network${esc(path === '/' ? '' : path)}</span>`;
  if (card) card.after(mark); else document.body.prepend(mark);
  const f = card && FRAMES[`${path}#${card.id}`];
  if (f?.head) { card.insertAdjacentHTML('beforebegin', `<p class="frame-head">${esc(f.name)}</p>`); card.classList.add('has-head'); }
  // a link opens beside the page that shows the card, and it leads to the page itself
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    const u = new URL(a.getAttribute('href') || a.getAttribute('xlink:href'), location.href);
    if (u.origin === location.origin && u.pathname.startsWith(`${PREFIX}/`)) { u.pathname = u.pathname.slice(PREFIX.length); for (const k of ['card', 'theme']) u.searchParams.delete(k); a.setAttribute('href', u.href); }
    a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener');
  }, true);
  root.dataset.frame = 'on';
  // the page around may listen and give the frame the height of the card (FIT)
  const tell = () => { const h = Math.ceil(mark.getBoundingClientRect().bottom + root.scrollTop); if (parent !== window && h > 60) parent.postMessage({ sonda: h }, '*'); };
  new ResizeObserver(tell).observe(document.body);
}

/** The card of the list that a button stands in: { page, card, name, height } or null. */
export function frameOf(button) {
  if (!button || isFramed()) return null;
  for (let e = button.closest('[id]'); e; e = e.parentElement?.closest('[id]')) {
    const f = FRAMES[`${location.pathname}#${e.id}`];
    if (f) return { page: location.pathname, card: e.id, name: f.name, height: f.height, search: location.search };
  }
  return null;
}
/** Address of a card for an <iframe>; what is chosen on the page stays chosen. */
export function framePath({ page, card, search = '' }, theme = '') {
  const q = new URLSearchParams(search);
  for (const k of ['card', 'theme']) q.delete(k);
  if (q.get('cluster') === 'mainnet-beta') q.delete('cluster');
  q.set('card', card); if (theme) q.set('theme', theme);
  return `${PREFIX}${page}?${q}`;
}
/** The second line of the code: a frame of SONDA gets the height of its card, on a phone too. Without it the card scrolls inside. */
const FIT = `<script>addEventListener('message',e=>{if(e.data&&e.data.sonda)document.querySelectorAll('iframe').forEach(f=>{if(f.contentWindow===e.source)f.style.height=e.data.sonda+'px'})})</script>`;
export const frameCode = (what, theme = '') => `<iframe src="${SITE}${framePath(what, theme).replace(/&/g, '&amp;')}" title="${esc(what.name)}, SONDA" width="760" height="${what.height}" style="border:0;width:100%${theme ? ';color-scheme:light' : ''}" loading="lazy"></iframe>\n${FIT}`;

const THEMES = [['', 'Auto'], ['dark', 'Dark'], ['light', 'Light']];
/** The pane of the Share dialog and of /embed/: how the card looks, its colours, the code. */
export function drawFrame(el, given) {
  const what = { ...given };
  let theme = '', timer = 0;
  el.innerHTML = `<div class="embed-view is-wide"><iframe title="How the card looks" height="${what.height}"></iframe></div>
    <div class="embed-row"><div class="seg" role="group" aria-label="Colours">${THEMES.map(([k, name]) => `<button type="button" data-theme-of="${k}" aria-pressed="${k === theme}">${name}</button>`).join('')}</div>
      <button type="button" class="share-act is-main" data-code>Copy the code</button></div>
    <textarea class="embed-code" rows="7" readonly spellcheck="false" aria-label="Code for your site"></textarea>
    <p class="share-note">The figures stay live. The second line fits the height to the card on phones, it works without it too. Nothing is kept in the browser of your readers, and they are not counted.</p>`;
  const code = el.querySelector('textarea'), frame = el.querySelector('iframe');
  const write = () => { code.value = frameCode(what, theme); };
  // the height comes from the card itself, once it has its figures
  const measure = (left = 40) => {
    clearTimeout(timer);
    const d = frame.isConnected && frame.contentDocument, card = d?.querySelector('.is-framed'), mark = d?.querySelector('.frame-mark');
    if (card?.offsetHeight > 60 && mark) { const h = Math.ceil(mark.getBoundingClientRect().bottom + d.scrollingElement.scrollTop) + 4; if (Math.abs(h - what.height) > 3 || !frame.style.height) { what.height = h; frame.style.height = `${h}px`; write(); } }
    if (left) timer = setTimeout(measure, 300, left - 1);
  };
  const show = () => { frame.style.colorScheme = theme ? 'light' : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; const to = framePath(what, theme); if (frame.src) frame.contentWindow.location.replace(to); else frame.src = to; write(); measure(); };
  el.querySelector('.seg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    theme = b.dataset.themeOf;
    el.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    show();
  });
  el.querySelector('[data-code]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(code.value); showToast('Code copied'); } catch { code.select(); showToast('Press Ctrl+C to copy the selected code'); }
  });
  show();
}
