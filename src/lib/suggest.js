/**
 * Suggestions for a search field: rows that the arrows walk through, Enter takes and Escape
 * closes, with the roles of an ARIA combobox. They open under the field, which then stands in
 * an element of the class "sg", or live in a list of their own that stays open (`list`).
 *   find(q)          rows for the text, [{ html, item, group }]; an empty text may have rows too,
 *                    a new group starts with its name as a heading
 *   take(item, new)  what a chosen row does; new: Ctrl or Cmd was held
 * A row that is a link is followed by the browser itself when it is clicked.
 */
export function suggest(input, { find, take, label = 'Suggestions', list = null }) {
  const box = list || document.createElement('ul'), id = `${input.id}-list`, stays = !!list;
  let rows = [], at = -1;
  box.id = id; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', label);
  for (const [k, v] of Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': String(stays), 'aria-controls': id, autocomplete: 'off', spellcheck: 'false' })) input.setAttribute(k, v);
  if (!stays) { box.className = 'sg-list'; box.hidden = true; input.after(box); }

  const options = () => [...box.querySelectorAll('[role="option"]')];
  const close = () => { if (stays) return; box.hidden = true; at = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  function mark(i, show = true) {
    const all = options();
    at = all.length ? (i + all.length) % all.length : -1;
    all.forEach((li, k) => li.setAttribute('aria-selected', String(k === at)));
    if (at < 0) { input.removeAttribute('aria-activedescendant'); return; }
    input.setAttribute('aria-activedescendant', all[at].id);
    if (show) { if (!at) box.scrollTop = 0; all[at].scrollIntoView({ block: 'nearest' }); }
  }
  /** same: the text is the same and only the data are new, so the marked row stays marked. */
  function draw(same = false) {
    const q = input.value.trim(), was = same && at > 0 ? rows[at]?.item : null;
    rows = find(q);
    let group = null, n = 0;
    box.innerHTML = rows.map((r) => {
      const head = r.group && r.group !== group ? `<li class="sg-head" role="presentation">${r.group}</li>` : '';
      group = r.group;
      return `${head}<li id="${id}-${n++}" role="option" aria-selected="false">${r.html}</li>`;
    }).join('');
    if (stays) {
      const again = was == null ? -1 : rows.findIndex(r => r.item === was);
      if (again > 0) mark(again, false); else if (q && rows.length) mark(0, !same); else { at = -1; input.removeAttribute('aria-activedescendant'); if (!same) box.scrollTop = 0; }
      return;
    }
    if (!rows.length) { close(); return; }
    box.hidden = false; at = -1;
    input.setAttribute('aria-expanded', 'true');
    input.removeAttribute('aria-activedescendant');
  }
  const choose = (i, aside = false) => { const r = rows[i]; if (!r) return; close(); take(r.item, aside); };

  input.addEventListener('input', () => draw());
  if (!stays) { input.addEventListener('focus', () => draw()); input.addEventListener('blur', close); }
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (box.hidden) draw(); mark(e.key === 'ArrowDown' ? at + 1 : at < 0 ? -1 : at - 1); }
    else if (e.key === 'Enter' && rows.length && (at >= 0 || !stays)) { e.preventDefault(); choose(Math.max(0, at), e.ctrlKey || e.metaKey); }
    else if (e.key === 'Escape' && !stays && !box.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
  });
  // the field keeps the focus while a row is pressed, so that the list does not vanish under the finger
  box.addEventListener('pointerdown', (e) => { if (!stays) e.preventDefault(); });
  box.addEventListener('click', (e) => { const li = e.target.closest('[role="option"]'); if (li && !e.target.closest('a')) choose(options().indexOf(li)); });
  return { close, draw };
}
