/**
 * Small shared UI behaviours, initialised once per page from BaseLayout:
 *  - sticky offset: writes --sticky-offset (bottom of the sticky Header / StatusStrip /
 *    ClusterBanner stack) so table headers can stick right under it (F-11);
 *  - copy buttons: any element with data-copy copies that value to the clipboard and
 *    shows a toast; the click never reaches row/card click handlers (F-9);
 *  - copy menus: a button with data-copy-menu opens a list of what can be copied (the keys of
 *    a validator in a row of a list);
 *  - collapsible sections: [data-collapsible] sections with a .section-header toggle
 *    their body on a click at the title, remembered per section id (F-36).
 */

export const COPY_ICON = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const CHEVRON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

/** Escape a value for HTML text or a quoted attribute. */
export function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/**
 * The URL when it is a plain http(s) link, otherwise null (javascript:, data:, relative
 * paths, anything with quotes or spaces). Validator-info fields (name, website, icon_url,
 * details) are written on-chain by the validator, so they are untrusted input.
 */
export function safeUrl(u) {
  const s = String(u ?? '').trim();
  return /^https?:\/\/[^\s"'<>`]+$/i.test(s) ? s : null;
}

/**
 * Address of a validator logo, or null when there is none to load. Our own copy goes first
 * (record.logo, a path on data.sonda.network). Without one the logo comes straight from the
 * address the validator wrote on-chain, so the visitor's browser talks to that host. A host
 * that asks the browser for a client certificate makes Android show a system dialog
 * ("No certificates found") on top of the site, so logos kept there are skipped and the
 * generated identicon is drawn instead. A short link hides its target: the known ones are
 * listed by their own address.
 */
const LOGO_SKIP = [
  /^https?:\/\/we-assets\.pinit\.io\//i,
  /^https?:\/\/bit\.ly\/4bbsShS$/i,
  /^https?:\/\/tinyurl\.com\/3473y36v$/i,
];
export function logoUrl(r) {
  if (/^assets\/[\w./-]+(\?v=[\w-]+)?$/.test(r?.logo || '')) return `https://data.sonda.network/${r.logo}`;
  const s = safeUrl(r?.icon_url);
  return s && !LOGO_SKIP.some(re => re.test(s)) ? s : null;
}

/** HTML for a copy button. value = what gets copied, tip = tooltip text. */
export function copyButtonHtml(value, tip = 'Copy', label = '') {
  const v = String(value ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const t = tip.replace(/"/g, '&quot;');
  const l = label ? ` data-copy-label="${label.replace(/"/g, '&quot;')}"` : '';
  return `<button type="button" class="copy-btn" data-copy="${v}"${l} data-tip="${t}" aria-label="${t}">${COPY_ICON}</button>`;
}

/** The same button for several values: [[name, value, what the toast says], ...]; a click opens the list. */
export function copyMenuHtml(items, tip = 'Copy') {
  return `<button type="button" class="copy-btn" data-copy-menu="${esc(JSON.stringify(items.filter(x => x[1])))}" data-tip="${esc(tip)}" aria-label="${esc(tip)}" aria-haspopup="menu" aria-expanded="false">${COPY_ICON}</button>`;
}
/** A key by its two ends, a link by its host and page. */
const shortValue = (v) => (/^https:/.test(v) ? v.replace(/^https:\/\/|\?.*$/g, '') : v.length > 26 ? `${v.slice(0, 8)}...${v.slice(-8)}` : v);
let menu = null, menuOf = null;
function closeCopyMenu(focus = false) {
  if (!menuOf) return;
  menu.hidden = true; menuOf.setAttribute('aria-expanded', 'false');
  if (focus) menuOf.focus();
  menuOf = null;
}
function openCopyMenu(button) {
  if (!menu) {
    menu = document.createElement('div');
    menu.className = 'copy-menu'; menu.setAttribute('role', 'menu');
    document.body.appendChild(menu);
    menu.addEventListener('keydown', (e) => {
      const list = [...menu.children], i = list.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
      if (e.key === 'Escape' || e.key === 'Tab') { closeCopyMenu(true); e.preventDefault(); e.stopPropagation(); } else if (to != null) { list[(to + list.length) % list.length].focus(); e.preventDefault(); }
    });
  }
  menu.innerHTML = JSON.parse(button.dataset.copyMenu).map(([name, value, said]) => `<button type="button" role="menuitem" tabindex="-1" data-copy="${esc(value)}"${said ? ` data-copy-label="${esc(said)}"` : ''}><span>${esc(name)}</span><b>${esc(shortValue(value))}</b></button>`).join('');
  menu.hidden = false; menuOf = button; button.setAttribute('aria-expanded', 'true');
  // under the button, above it when there is no room below, never outside the window
  const r = button.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight, up = r.bottom + 6 + h > innerHeight && r.top > h + 6;
  menu.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left - 10)) + scrollX}px`;
  menu.style.top = `${(up ? r.top - h - 6 : r.bottom + 6) + scrollY}px`;
  menu.firstElementChild?.focus({ preventScroll: true });
}

let toastEl = null;
let toastTimer = null;
/** A word at the bottom of the window. value: what was copied, shown under it as it is, so that one sees what will be pasted. */
export function showToast(text, value = '') {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'sonda-toast';
    toastEl.setAttribute('role', 'status');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = text;
  if (value) { const code = document.createElement('code'); code.textContent = value; toastEl.append(code); }
  toastEl.classList.toggle('has-value', !!value);
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), value.length > 80 ? 3600 : value ? 2200 : 1400);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through to the legacy path */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function initCopyButtons() {
  window.addEventListener('resize', () => closeCopyMenu());
  window.addEventListener('sonda:cluster-change', () => closeCopyMenu());
  // Capture phase: the copy click must not bubble into row links or card toggles.
  document.addEventListener('click', async (e) => {
    const list = e.target instanceof Element ? e.target.closest('[data-copy-menu]') : null;
    if (list) {
      e.preventDefault(); e.stopPropagation();
      if (menuOf === list) closeCopyMenu(true); else { closeCopyMenu(); openCopyMenu(list); }
      return;
    }
    const t = e.target instanceof Element ? e.target.closest('[data-copy]') : null;
    // a click anywhere else only closes the menu and opens no row under it
    if (menuOf && !t) { closeCopyMenu(); e.preventDefault(); e.stopPropagation(); return; }
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    if (menu?.contains(t)) closeCopyMenu(true);
    const value = t.getAttribute('data-copy') || '';
    const label = t.getAttribute('data-copy-label');
    const ok = await copyText(value);
    // The toast shows what was copied, with a word for it where the value alone does not say (a link to a datacenter page)
    showToast(ok ? `Copied${label ? ` ${label}` : ''}` : 'Copy failed', ok ? value : '');
    t.classList.add('is-done');
    setTimeout(() => t.classList.remove('is-done'), 900);
  }, true);
}

/** Bottom edge of the sticky stack (header, status strip, cluster banner), in px. */
function stickyBottom() {
  let bottom = 0;
  document.querySelectorAll('header, .status-strip, #status-strip, .cluster-banner, #cluster-banner').forEach(el => {
    if (!(el instanceof HTMLElement)) return;
    const cs = getComputedStyle(el);
    if (cs.position !== 'sticky' && cs.position !== 'fixed') return;
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (r.height === 0) return;
    // Only elements currently pinned at the top count (their top is at or above their sticky top)
    bottom = Math.max(bottom, r.bottom);
  });
  return Math.round(bottom);
}

export function initStickyOffset() {
  let ticking = false;
  const update = () => {
    ticking = false;
    document.documentElement.style.setProperty('--sticky-offset', `${stickyBottom()}px`);
  };
  const schedule = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  // The cluster banner appears/disappears and the strip shrinks; observe attribute changes.
  const obs = new MutationObserver(schedule);
  document.querySelectorAll('header, .status-strip, #status-strip, .cluster-banner, #cluster-banner').forEach(el => obs.observe(el, { attributes: true, attributeFilter: ['class', 'style', 'data-state', 'hidden'] }));
  window.addEventListener('sonda:cluster-change', () => setTimeout(update, 50));
}

export function initCollapsibleSections() {
  document.querySelectorAll('[data-collapsible]').forEach(section => {
    if (!(section instanceof HTMLElement)) return;
    const title = section.querySelector('.section-header .section-title');
    if (!title) return;
    const key = `sonda-collapse-${section.dataset.collapsible}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'section-collapse';
    btn.setAttribute('aria-label', 'Collapse section');
    btn.innerHTML = CHEVRON;
    title.appendChild(btn);
    title.classList.add('is-collapsible');
    const apply = (open) => {
      section.classList.toggle('is-collapsed', !open);
      btn.setAttribute('aria-expanded', String(open));
    };
    apply(localStorage.getItem(key) !== '0');
    title.addEventListener('click', () => {
      const open = section.classList.contains('is-collapsed');
      apply(open);
      localStorage.setItem(key, open ? '1' : '0');
    });
  });
}

/**
 * Include / exclude filters (F-NOT, 2026-09-25). A list param holds both kinds of values:
 * "client=Jito,!Agave" means include Jito, exclude Agave. Includes combine with OR,
 * excludes always remove. Single-value params accept "!value" as "everything but".
 */
export function splitFilterValues(values) {
  const inc = [], exc = [];
  for (const v of values || []) {
    if (!v) continue;
    if (v.startsWith('!')) exc.push(v.slice(1)); else inc.push(v);
  }
  return { inc, exc };
}

/**
 * Apply an include/exclude list to an array with an accessor (record -> value). The accessor
 * may return an array when a record has several values at once: includes then match a record
 * that has any of them, or, with opts.all, only a record that has every one of them.
 */
export function applyListFilter(list, values, accessor, opts = {}) {
  const { inc, exc } = splitFilterValues(values);
  let out = list;
  if (inc.length) out = out.filter(r => { const v = accessor(r); return Array.isArray(v) ? (opts.all ? inc.every(x => v.includes(x)) : v.some(x => inc.includes(x))) : inc.includes(v); });
  if (exc.length) out = out.filter(r => { const v = accessor(r); return Array.isArray(v) ? !v.some(x => exc.includes(x)) : !exc.includes(v); });
  return out;
}

/** State of one value inside a list param: 'include' | 'exclude' | null. */
export function listValueState(values, value) {
  if ((values || []).includes(value)) return 'include';
  if ((values || []).includes(`!${value}`)) return 'exclude';
  return null;
}

/**
 * Next list after a click on `value` in `mode` ('include' by default, 'exclude' from the
 * "not" button or a long press): clicking the active state clears it, otherwise the
 * value takes the clicked state (and leaves the opposite one).
 */
export function nextListValues(values, value, mode = 'include') {
  const cur = listValueState(values, value);
  const rest = (values || []).filter(v => v !== value && v !== `!${value}`);
  if (cur === mode) return rest;
  return rest.concat(mode === 'exclude' ? `!${value}` : value);
}

/** Long press on touch devices = exclude. Calls cb(target) after 550ms without movement. */
export function initLongPress(root, selector, cb) {
  let timer = null, startX = 0, startY = 0, fired = false;
  root.addEventListener('touchstart', (e) => {
    const t = e.target instanceof Element ? e.target.closest(selector) : null;
    if (!t) return;
    fired = false;
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    timer = setTimeout(() => { fired = true; cb(t); }, 550);
  }, { passive: true });
  const cancel = () => { if (timer) clearTimeout(timer); timer = null; };
  root.addEventListener('touchmove', (e) => { if (Math.abs(e.touches[0].clientX - startX) > 8 || Math.abs(e.touches[0].clientY - startY) > 8) cancel(); }, { passive: true });
  root.addEventListener('touchend', cancel);
  root.addEventListener('touchcancel', cancel);
  // a click right after a fired long press must not toggle include as well
  root.addEventListener('click', (e) => { if (fired) { e.stopPropagation(); e.preventDefault(); fired = false; } }, true);
}

/**
 * Mark of a link that leaves the site and opens in a new tab (provider website, pool page).
 * An inline SVG in the colour of its link; the place that uses it sets the size.
 */
export const EXT_ICON = '<svg class="ext-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4L10 14"/><path d="M18 14v6H4V6h6"/></svg>';

export const NOT_BUTTON = '<button type="button" class="vagg-not" data-tip="Exclude" aria-label="Exclude"><svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M5.5 5.5l9 9"/></svg></button>';

/** Clear buttons for search inputs: shown when the field has text, clearing fires "input". */
export function initSearchClear() {
  document.querySelectorAll('.search-clear[data-for]').forEach(btn => {
    const input = document.getElementById(btn.dataset.for);
    if (!input) return;
    const sync = () => { btn.hidden = !input.value; };
    input.addEventListener('input', sync);
    btn.addEventListener('click', () => { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus(); });
    sync();
  });
}
