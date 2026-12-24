/**
 * Parts of a page about figures that the data does not carry yet wait for them:
 * data-since and data-until name the version of the analyzer that brings the figures.
 */
const older = (a, b) => {
  const [x, y] = [a, b].map(v => String(v || '0').split('.').map(Number));
  return (x[0] - y[0] || (x[1] || 0) - (y[1] || 0)) < 0;
};
export function revealByVersion(version) {
  document.querySelectorAll('[data-since]').forEach(e => { e.hidden = older(version, e.dataset.since); });
  document.querySelectorAll('[data-until]').forEach(e => { e.hidden = !older(version, e.dataset.until); });
}
