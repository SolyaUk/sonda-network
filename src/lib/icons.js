/**
 * Line icons of the site, one set for menus, cards and the search: 24 x 24, drawn with the color of
 * the text. icon('stake') gives the markup; the words next to it carry the meaning, so all of them
 * are hidden from screen readers.
 */
const PATHS = {
  // what is measured
  network: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M10.8 7.2L6.4 15.7M13.2 7.2l4.4 8.5M7.5 18h9"/>',
  risk: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  online: '<path d="M2.5 12h4.2l2.6-7 5 14 2.7-7h4.5"/>',
  ibrl: '<path d="M4.2 18a9 9 0 1 1 15.6 0"/><path d="M12 14l4.2-5"/>',
  missed: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9l6 6M15 9l-6 6"/>',
  skip: '<path d="M5 5.5l9.5 6.5L5 18.5z"/><path d="M19 5.5v13"/>',
  slot: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V9.5M9.5 3h5"/>',
  votes: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.3 12.3l2.6 2.6 4.8-5.4"/>',
  latency: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
  credits: '<circle cx="12" cy="9" r="5.5"/><path d="M8.7 13.7L7.5 21l4.5-2.6 4.5 2.6-1.2-7.3"/>',
  stake: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  commission: '<path d="M18.5 5.5l-13 13"/><circle cx="7.2" cy="7.2" r="2.7"/><circle cx="16.8" cy="16.8" r="2.7"/>',
  change: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14.5 7H21v6.5"/>',
  // what a validator is
  name: '<path d="M5 19l7-14.5L19 19M7.6 14h8.8"/>',
  client: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  version: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7L20.5 12l-8 8.3z"/><path d="M7.8 7.8h.01"/>',
  age: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10.2h16M8.3 3v4.5M15.7 3v4.5"/>',
  validator: '<rect x="4" y="4" width="16" height="6.6" rx="1.8"/><rect x="4" y="13.4" width="16" height="6.6" rx="1.8"/><path d="M7.8 7.3h.01M7.8 16.7h.01"/>',
  // where it is
  country: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.4 3.2 3.4 14.8 0 18M12 3c-3.4 3.2-3.4 14.8 0 18"/>',
  city: '<path d="M12 21.5s7-6.4 7-11.8a7 7 0 1 0-14 0c0 5.4 7 11.8 7 11.8z"/><circle cx="12" cy="9.8" r="2.5"/>',
  penalty: '<path d="M12 21.5s7-6.4 7-11.8a7 7 0 1 0-14 0c0 5.4 7 11.8 7 11.8z"/><path d="M9.3 9.8h5.4"/>',
  provider: '<path d="M4 21V5.5L13 3v18M13 9l7 2v10M2.5 21h19"/><path d="M7.5 9h2M7.5 13h2M7.5 17h2"/>',
  // its state and its connections
  delinquent: '<path d="M12 3v8.5"/><path d="M6.6 7a8 8 0 1 0 10.8 0"/>',
  sfdp: '<path d="M12 3l7.5 2.8V11c0 4.8-3.2 8.2-7.5 10-4.3-1.8-7.5-5.2-7.5-10V5.8z"/><path d="M8.8 11.8l2.3 2.3 4.2-4.5"/>',
  link: '<path d="M9 15l6-6"/><path d="M11 6.2l1.2-1.2a4.6 4.6 0 0 1 6.5 6.5L17.5 12.7M13 17.8L11.8 19a4.6 4.6 0 0 1-6.5-6.5L6.5 11.3"/>',
  in: '<path d="M4 14v5.5h16V14M12 3.5v11M7.6 10.4l4.4 4.4 4.4-4.4"/>',
  out: '<path d="M4 14v5.5h16V14M12 14.5v-11M7.6 7.6L12 3.2l4.4 4.4"/>',
  // what it earns and pays
  tips: '<circle cx="12" cy="12" r="8.4"/><path d="M12 8.2v7.6M8.2 12h7.6"/>',
  past: '<rect x="8" y="12" width="8" height="8" rx="1.7"/><path d="M3.5 15.5C3.5 8 7 4.5 12 4.5s8.5 3.5 8.5 11"/><path d="M17.6 12.8l2.9 2.9 2.6-3.2"/>',
  gift: '<path d="M4.5 12v8h15v-8M3 8h18v4H3zM12 8v12"/><path d="M12 8c-4.2 0-5.6-1.2-5.6-2.9 0-2.7 4.3-2.6 5.6 2.9zM12 8c4.2 0 5.6-1.2 5.6-2.9 0-2.7-4.3-2.6-5.6 2.9z"/>',
  ticket: '<path d="M3.5 7.5h17v3a1.8 1.8 0 0 0 0 3.6v3h-17v-3a1.8 1.8 0 0 0 0-3.6z"/><path d="M14.5 8v1.4M14.5 11.7v1.4M14.5 15.4v1.4"/>',
  blocks: '<rect x="3.5" y="13" width="7.5" height="7.5" rx="1.5"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.5"/><rect x="8.2" y="3.5" width="7.5" height="7.5" rx="1.5"/>',
};

export function icon(name, size = 16) {
  return PATHS[name] ? `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>` : '';
}
