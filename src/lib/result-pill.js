/**
 * What a filter has left, said where the filter was pressed: a pill at the foot of the screen while the list itself is still
 * further down. A press on it goes to the list. mark = what stands above the list; the function that comes back takes the
 * words of the pill ("89 of 693 validators"), or '' when no filter is on.
 */
export function resultPill(mark) {
  const b = document.createElement('button');
  let below = false, words = '';
  b.type = 'button'; b.className = 'to-result'; b.hidden = true;
  document.body.append(b);
  // the observer says when the list comes into sight or leaves it; after a filter the page has another height, so it is measured then
  const show = () => { b.hidden = !words || !below; }, measure = () => { const r = mark.getBoundingClientRect(); below = r.height > 0 && r.top > innerHeight - 90; show(); };
  new IntersectionObserver(measure, { rootMargin: '0px 0px -90px 0px' }).observe(mark);
  b.addEventListener('click', () => mark.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  return (text) => {
    requestAnimationFrame(measure);
    if (text === words) return;
    words = text;
    b.innerHTML = '<span></span><svg width="13" height="16" viewBox="0 0 13 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 1.5v12M1.8 9l4.7 4.7L11.2 9"/></svg>';
    b.firstElementChild.textContent = text; b.setAttribute('aria-label', `${text}. Go to the list`);
  };
}
