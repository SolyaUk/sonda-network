/**
 * "Embed" in the Share dialog of a validator: the live card (/embed/validator/) as it will look
 * on another site, a choice of its colours and the code to paste.
 */
import { esc, showToast } from './ui.js';

const THEMES = [['', 'Auto'], ['dark', 'Dark'], ['light', 'Light']];
const path = ({ id, cluster }, theme) => `/embed/validator/?${new URLSearchParams({ id, ...(cluster === 'mainnet-beta' ? {} : { cluster }), ...(theme ? { theme } : {}) })}`;

/** color-scheme: see embed.css, the corners of the card stay clear on any page. */
export const embedCode = (what, theme = '') => `<iframe src="https://sonda.network${path(what, theme).replace(/&/g, '&amp;')}" title="${esc(what.name)} on SONDA" width="420" height="160" style="border:0;max-width:100%${theme ? ';color-scheme:light' : ''}" loading="lazy"></iframe>`;

/** Fills the pane of the dialog; what: { id, cluster, name }. */
export function drawEmbed(el, what) {
  let theme = el.querySelector('[data-theme-of][aria-pressed="true"]')?.dataset.themeOf || '';   // another validator, the same colours
  el.innerHTML = `<div class="embed-view"><iframe title="How the card looks" width="420" height="160"></iframe></div>
    <div class="embed-row"><div class="seg" role="group" aria-label="Colours">${THEMES.map(([k, name]) => `<button type="button" data-theme-of="${k}" aria-pressed="${k === theme}">${name}</button>`).join('')}</div>
      <button type="button" class="share-act is-main" data-code>Copy the code</button></div>
    <textarea class="embed-code" rows="4" readonly spellcheck="false" aria-label="Code for your site"></textarea>
    <p class="share-note">The card updates itself, keeps nothing in the browser of your visitors and does not count them.</p>`;
  const code = el.querySelector('textarea');
  // replace(): a change of colours is not a step for the Back button
  const frame = el.querySelector('iframe'), show = () => { frame.style.colorScheme = theme ? 'light' : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; if (frame.src) frame.contentWindow.location.replace(path(what, theme)); else frame.src = path(what, theme); code.value = embedCode(what, theme); };
  el.querySelector('.seg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    theme = b.dataset.themeOf;
    el.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    show();
  });
  el.querySelector('[data-code]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(code.value); showToast('Code copied', code.value); } catch { code.select(); showToast('Press Ctrl+C to copy the selected code'); }
  });
  show();
}
