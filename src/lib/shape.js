/**
 * Lists of validators and providers have two shapes: a table and, on screens up to 1000 px,
 * cards (vtable.css). Only the one that can be seen is drawn, so a page holds a third less.
 * Paper has a width of its own: before printing both are drawn and the styles choose.
 */
const narrow = window.matchMedia('(max-width: 1000px)');
let paper = false;

export const drawsTable = () => paper || !narrow.matches;
export const drawsCards = () => paper || narrow.matches;

/** redraw() runs when a window crosses the line, and around printing. */
export function onShape(redraw) {
  narrow.addEventListener('change', redraw);
  window.addEventListener('beforeprint', () => { paper = true; redraw(); });
  window.addEventListener('afterprint', () => { paper = false; redraw(); });
}
