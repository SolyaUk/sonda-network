/**
 * "Share" on a card: a picture of 1200 x 675, the size of a post on X, drawn on a canvas in
 * the colours of the current theme and cluster. A phone hands it over to
 * any app. On a computer it is copied or saved, and the post opens with its text and link:
 * X takes no picture from another site, so it has to be pasted.
 */
import { identiconSvg } from './charts.js';
import { drawEmbed } from './embed.js';
import { drawFrame, frameOf } from './frame.js';
import { nameOf, saidName } from './formatters.js';
import { dateText } from './history.js';
import { esc, logoUrl, showToast } from './ui.js';

export const PICTURE = { w: 1200, h: 675, pad: 56 };
const SCALE = 2, WAIT = 6000;
const FONTS = { display: '"Space Grotesk Variable", sans-serif', body: '"Inter Variable", sans-serif', mono: '"JetBrains Mono Variable", monospace' };

export { nameOf, saidName };

/** Loads a picture that may be drawn and saved; null when the other site does not allow it. */
export const loadImage = (src) => new Promise((done) => {
  if (!src) { done(null); return; }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => done(img);
  img.onerror = () => done(null);
  setTimeout(() => done(null), WAIT);
  img.src = src;
});
export const flagUrl = (cc) => (/^[A-Z]{2}$/.test(cc || '') ? `https://flagcdn.com/w160/${cc.toLowerCase()}.png` : null);
export const flagImage = (cc) => loadImage(flagUrl(cc));
export const svgImage = (svg) => loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);

/** Tools to draw with. Colours are names of CSS variables without the dashes: text-primary, line-3. */
function painter(ctx) {
  const css = getComputedStyle(document.body);
  const color = (name) => (/^[#r]/.test(name) ? name : css.getPropertyValue(`--${name.replace(/^var\(--|\)$/g, '')}`).trim() || '#888');
  const p = {
    ctx, color,
    font(size, weight = 400, face = 'body') { ctx.font = `${weight} ${size}px ${FONTS[face]}`; },
    /** Writes one line, cut to max when it is longer; returns its width. */
    text(str, x, y, { size = 24, weight = 400, face = 'body', fill = 'text-primary', align = 'left', max = 0 } = {}) {
      p.font(size, weight, face);
      ctx.fillStyle = color(fill); ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
      let s = String(str);
      if (max && ctx.measureText(s).width > max) {
        const chars = Array.from(s);
        while (chars.length > 1 && ctx.measureText(`${chars.join('').trimEnd()}\u2026`).width > max) chars.pop();
        s = `${chars.join('').trimEnd()}\u2026`;
      }
      ctx.fillText(s, x, y);
      return ctx.measureText(s).width;
    },
    /** Writes a text in lines not wider than max; returns the y of the line after the last one. */
    lines(str, x, y, max, height, opts) {
      p.font(opts.size || 24, opts.weight || 400, opts.face || 'body');
      let line = '';
      for (const word of String(str).split(' ')) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > max) { p.text(line, x, y, opts); y += height; line = word; } else line = next;
      }
      if (line) { p.text(line, x, y, opts); y += height; }
      return y;
    },
    box(x, y, w, h, r, fill, alpha = 1) {
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color(fill); ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); ctx.fill(); ctx.restore();
    },
    line(points, width, stroke) {
      ctx.save(); ctx.strokeStyle = color(stroke); ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
    },
    /** A picture as it is, in a square: an icon. */
    icon(img, x, y, d) { if (img) ctx.drawImage(img, x, y, d, d); },
    /** A picture in a circle, filled to its edges; without one the first letter. */
    round(img, x, y, d, letter = '') {
      ctx.save(); ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
      ctx.fillStyle = img && isDark(img) ? '#e8e8ee' : color('bg-card-hover'); ctx.fill();
      ctx.save(); ctx.clip();
      if (img) { const k = Math.max(d / img.width, d / img.height), w = img.width * k, h = img.height * k; ctx.drawImage(img, x + (d - w) / 2, y + (d - h) / 2, w, h); }
      ctx.restore();
      ctx.lineWidth = 1.5; ctx.strokeStyle = color('border'); ctx.stroke(); ctx.restore();
      if (!img && letter) { p.text(letter.toUpperCase(), x + d / 2, y + d / 2 + d * 0.17, { size: d * 0.48, weight: 600, face: 'mono', fill: 'text-secondary', align: 'center' }); ctx.textAlign = 'left'; }
    },
  };
  return p;
}

/** The logo of a validator, or its drawing where it has none. */
export async function avatar(r, p) {
  const seed = r.identity_pubkey || r.vote_account || r.name;
  return await loadImage(logoUrl(r)) || svgImage(identiconSvg(seed, 200).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replaceAll('var(--cluster-accent)', p.color('cluster-accent')));
}

/** Logos drawn in black on nothing cannot be seen on a dark card: they get a light plate. */
function isDark(img) {
  const c = document.createElement('canvas'), n = 24;
  c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data;
  let all = 0, black = 0, white = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 40) continue;
    const v = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    all++; if (v < 80) black++; else if (v > 190) white++;
  }
  return all < 0.85 * n * n && black > 0.2 * all && white < 0.08 * all;
}

/**
 * On the left a validator (record), somebody else with a logo (name, face = its address) or a
 * title, on the right SONDA; draw() fills the rest. A title has the logo of whom it is about in
 * front (face, or a list of up to three), wide = that logo is a word and not a round mark. under() draws what lies below
 * the words at the top, a map for example.
 */
async function paint({ record, name: other, face: logo, wide, title, subtitle, footer, under, draw }) {
  const canvas = document.createElement('canvas'), { w, h, pad } = PICTURE;
  canvas.width = w * SCALE; canvas.height = h * SCALE;
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  const p = painter(ctx), name = record ? saidName(record) : other || title;
  await Promise.all(['700 44px "Space Grotesk Variable"', '600 24px "Inter Variable"', '500 24px "Inter Variable"', '400 24px "Inter Variable"', '500 20px "JetBrains Mono Variable"', '600 20px "JetBrains Mono Variable"'].map(f => document.fonts.load(f, name).catch(() => null)));
  const [faces, mark] = await Promise.all([Promise.all(record ? [avatar(record, p)] : [logo].flat().slice(0, 3).map(loadImage)), loadImage('/logo-500.png')]), face = faces[0], own = faces.filter(Boolean);

  ctx.fillStyle = p.color('bg-primary'); ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w, 0, 0, w, 0, 620);
  ctx.save(); ctx.globalAlpha = 0.16; glow.addColorStop(0, p.color('cluster-accent')); glow.addColorStop(1, 'transparent'); ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h); ctx.restore();

  await under?.(p, PICTURE);
  if (record || other) {
    p.round(face, pad, 44, 84, name[0]);
    p.text(name, pad + 106, 84, { size: 42, weight: 700, face: 'display', max: 700 });
    p.text(subtitle, pad + 106, 119, { size: 23, fill: 'text-secondary', max: 760 });
  } else {
    const d = own.length > 1 ? 66 : 84, step = 48, room = !own.length ? 0 : wide ? (46 * face.width) / face.height + 28 : d + (own.length - 1) * step + 22, x = pad + room, max = room ? 850 - room : 800;
    if (wide && face) ctx.drawImage(face, pad, 53, room - 28, 46);
    // the logos of two or three lie one on another, the first on top
    else for (let i = own.length - 1; i >= 0; i--) { const [left, top] = [pad + i * step, 44 + (84 - d) / 2]; if (i < own.length - 1) p.box(left - 4, top - 4, d + 8, d + 8, d, 'bg-primary'); p.round(own[i], left, top, d); }
    p.font(40, 700, 'display');
    const size = ctx.measureText(title).width > 1.875 * max ? 34 : 40, y = p.lines(title, x, 86, max, 48, { size, weight: 700, face: 'display' });
    if (subtitle) p.lines(subtitle, x, y - 8, max, 30, { size: 22, fill: 'text-secondary' });
  }
  const word = p.text('SONDA', w - pad, 80, { size: 30, weight: 700, face: 'display', align: 'right' });
  if (mark) p.round(mark, w - pad - word - 56, 47, 44);
  p.text('sonda.network', w - pad, 119, { size: 18, face: 'mono', fill: 'text-muted', align: 'right' });
  // a picture lives on without the page: it says of which day its figures are
  p.text(dateText(window.sondaShownAt || Date.now()), w - pad, 145, { size: 18, face: 'mono', fill: 'text-muted', align: 'right' });
  if (footer) p.text(footer, pad, h - 34, { size: 19, fill: 'text-muted', max: w - 2 * pad });
  await draw(p, PICTURE);
  return new Promise((done) => canvas.toBlob(done, 'image/png'));
}

const X_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
export const SHARE_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

// which card is it: the last share button that was pressed knows (Safari does not focus a button)
let pressed = null;
document.addEventListener('click', (e) => { const b = e.target.closest?.('.share-btn'); if (b) pressed = b; }, true);

const APPLE = /^Apple/.test(navigator.vendor || '');
let box = null;
function dialog() {
  if (box) return box;
  box = document.createElement('dialog');
  box.className = 'share';
  box.setAttribute('aria-label', 'Share');
  box.innerHTML = `<div class="share-head"><b>Share</b><button type="button" class="share-close" aria-label="Close">&times;</button></div>
    <div class="share-pic" aria-live="polite"></div>
    <div class="share-acts">
      <button type="button" class="share-act is-main" data-do="send" hidden>${SHARE_ICON}<span>Share the picture</span></button>
      <button type="button" class="share-act" data-do="post">${X_ICON}<span>Post on X</span></button>
      <button type="button" class="share-act" data-do="copy" hidden><span>Copy the picture</span></button>
      <button type="button" class="share-act" data-do="save"><span>Save</span></button>
      <button type="button" class="share-act" data-do="embed" aria-expanded="false" hidden><span>Embed</span></button>
    </div>
    <p class="share-note"></p>
    <div class="share-embed" hidden></div>`;
  document.body.appendChild(box);
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.share-close')) box.close(); });
  return box;
}

/** How often a Share button is pressed and on which page, for Plausible; not by whom (/privacy/). Counting must never break a button. */
export const count = (name, props = {}) => { try { window.plausible?.(name, { props: { page: location.pathname, ...props } }); } catch { /* blocked or not loaded */ } };
/**
 * Opens the dialog. what: { record, or name and face, or title; subtitle, footer, under, draw,
 * text, url, file, embed }.
 * text and url go into the post, file is the name of the saved picture; embed offers the live
 * card of a validator for another site (embed.js); a card of data/frames.js can stand there as it is.
 */
export async function openShare(what) {
  count('Share');
  const d = dialog(), pic = d.querySelector('.share-pic'), act = (k) => d.querySelector(`[data-do="${k}"]`), note = d.querySelector('.share-note');
  pic.innerHTML = '<span>Drawing\u2026</span>';
  const pane = d.querySelector('.share-embed'), embed = act('embed');
  pane.hidden = true; pane.innerHTML = '';
  const card = what.embed ? null : frameOf(pressed);
  embed.hidden = !what.embed && !card; embed.setAttribute('aria-expanded', 'false');
  embed.onclick = () => { pane.hidden = !pane.hidden; embed.setAttribute('aria-expanded', String(!pane.hidden)); if (!pane.innerHTML) { if (card) drawFrame(pane, card); else drawEmbed(pane, what.embed); } if (!pane.hidden) pane.scrollIntoView({ block: 'nearest' }); };
  d.querySelectorAll('.share-act').forEach(b => { b.disabled = true; });
  d.showModal();
  const blob = await paint(what).catch(() => null);
  if (!d.open) return;   // closed while it was being drawn
  if (!blob) { pic.innerHTML = '<span>The picture could not be drawn in this browser</span>'; return; }
  const file = new File([blob], `${what.file}.png`, { type: 'image/png' }), src = URL.createObjectURL(blob);
  pic.innerHTML = `<img alt="" width="${PICTURE.w}" height="${PICTURE.h}">`;
  pic.firstChild.src = src;
  d.addEventListener('close', () => { URL.revokeObjectURL(src); pic.innerHTML = ''; }, { once: true });

  const canSend = !!navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches;
  const canCopy = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
  const copy = async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); return true; } catch { return false; } };
  act('send').hidden = !canSend; act('copy').hidden = !canCopy;
  note.textContent = canSend ? '' : canCopy ? 'Post on X copies the picture too: paste it into the post.' : 'Save the picture and add it to the post.';
  act('send').onclick = () => { count('Shared'); navigator.share({ files: [file], text: `${what.text}\n${what.url}` }).catch(() => {}); };
  act('copy').onclick = async () => showToast(await copy() ? 'Picture copied' : 'Could not copy, save it instead');
  act('save').onclick = () => { const a = document.createElement('a'); a.href = src; a.download = file.name; a.click(); };
  act('post').onclick = async () => {
    count('Shared');
    const post = `https://x.com/intent/post?${new URLSearchParams({ text: what.text, url: what.url })}`, copying = canCopy && !canSend ? copy() : false, open = () => window.open(post, '_blank', 'noopener');
    // Safari opens a window only straight from the click, and copies on behind it; elsewhere a tab that lost the focus may not copy any more
    if (APPLE) open();
    const copied = await copying;
    if (!APPLE) open();
    note.innerHTML = `${copied ? 'The picture is copied: paste it into the post.' : 'Add the saved picture to the post.'} <a href="${esc(post)}" target="_blank" rel="noopener">Open the post again</a>`;
  };
  d.querySelectorAll('.share-act').forEach(b => { b.disabled = false; });
}
