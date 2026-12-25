/**
 * Suggestions under a search field: rows that the arrows walk through, Enter takes and Escape
 * closes, with the roles of an ARIA combobox. The field stands in an element of the class "sg".
 *   find(q)    rows for the text, [{ html, item }]; an empty text may have rows too
 *   take(item) what a chosen row does
 */
export function suggest(input, { find, take, label = 'Suggestions' }) {
  const box = document.createElement('ul'), id = `${input.id}-list`;
  let rows = [], at = -1;
  box.id = id; box.className = 'sg-list'; box.hidden = true;
  box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', label);
  for (const [k, v] of Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id, autocomplete: 'off', spellcheck: 'false' })) input.setAttribute(k, v);
  input.after(box);

  const close = () => { box.hidden = true; at = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  function mark(i) {
    at = rows.length ? (i + rows.length) % rows.length : -1;
    [...box.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === at)));
    const li = box.children[at];
    if (li) { input.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); }
  }
  function draw() {
    rows = find(input.value.trim());
    box.innerHTML = rows.map((r, i) => `<li id="${id}-${i}" role="option" aria-selected="false">${r.html}</li>`).join('');
    if (!rows.length) { close(); return; }
    box.hidden = false; at = -1;
    input.setAttribute('aria-expanded', 'true');
    input.removeAttribute('aria-activedescendant');
  }
  const choose = (i) => { const r = rows[i]; if (!r) return; close(); take(r.item); };

  input.addEventListener('input', draw);
  input.addEventListener('focus', draw);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (box.hidden) draw(); mark(e.key === 'ArrowDown' ? at + 1 : at < 0 ? -1 : at - 1); }
    else if (e.key === 'Enter' && rows.length) { e.preventDefault(); choose(Math.max(0, at)); }
    else if (e.key === 'Escape' && !box.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
  });
  // the field keeps the focus while a row is pressed, so that the list does not vanish under the finger
  box.addEventListener('pointerdown', (e) => e.preventDefault());
  box.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) choose([...box.children].indexOf(li)); });
  input.addEventListener('blur', close);
  return { close, draw };
}
