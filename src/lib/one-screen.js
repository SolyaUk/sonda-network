/**
 * A card is read at one look when all of it stands on the screen. Its words need the room that they need;
 * what is left goes to its charts: roomFor() says how much that is, for all of them together.
 */
export function roomFor(card, plots, { min, max, gap = 12 }) {
  const head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sticky-offset')) || 70, now = plots.reduce((a, p) => a + p.offsetHeight, 0);
  return Math.round(Math.max(min, Math.min(max, window.innerHeight - head - gap - (card.offsetHeight - now))));
}
/** How many pixels of a card do not fit between the head of the page and the end of the screen; 0 or less when all of it does. */
export const lacks = (card, gap = 12) => card.offsetHeight - (window.innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sticky-offset')) || 70) - gap);
/** Draws again when the height of the window has really changed: a bar of a phone that slides away is no reason. */
export function onTaller(draw) {
  let tall = window.innerHeight;
  window.addEventListener('resize', () => { if (Math.abs(window.innerHeight - tall) > 90) { tall = window.innerHeight; draw(); } });
}
