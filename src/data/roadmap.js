/**
 * What is planned for Solana in 2027 and after it (/roadmap). Written by hand from the sources below and from the text of
 * every proposal, read on 30 December 2026. How far each change is, is not here: it is counted from the chain and from the
 * releases (lib/roadmap.js).
 *   promised   only when its authors named a date, in their words; null when nobody did
 *   by         the month to put it under in the list of dates: "2027-02", "2027-12", or "2027" for some time in that year
 *   simds      its proposals; features: ids of features without a number; title: only features with these words count
 *   steps      how many features it takes in all, when not all of them are in the software yet; part: what is live is only the first part
 * The pictures are drawn for SONDA on the grid of its other icons, 24 by 24, one colour.
 */
export const SOURCES = {
  anza: ['Solana, 19 November 2026', 'https://x.com/solana/status/2123370703865131119'],
  quantum: ['Solana Foundation, 17 December 2026', 'https://solana.com/news/solana-accelerates-post-quantum-roadmap-to-february-including-consensus'],
  vote: ['Solana Foundation', 'https://solana.com/upgrades/faster-sol-disinflation'],
  geo: ['Solana Foundation, 14 October 2026', 'https://solana.com/news/geo-aware-leader-schedule'],
};
export const GROUPS = [['faster', 'Faster'], ['cheaper', 'Cheaper'], ['programs', 'For programs'], ['quantum', 'Quantum computers'], ['rules', 'Rules']];
/** The five stations of a change, from the first to the last: key, name, what it means. */
export const STATIONS = [
  ['announced', 'Announced', 'The plan is public, but there is no proposal with a number yet.'],
  ['proposal', 'Proposal', 'The text is public and has a number: SIMD and four digits.'],
  ['software', 'In the software', 'Validators run versions that know it, but it is not in the queue yet.'],
  ['next', 'Next in line', 'It is in the queue for mainnet.'],
  ['live', 'Live', 'It is switched on for everybody.'],
];

export const ITEMS = [
  { id: 'blocks', group: 'faster', name: 'Blocks twice as big', what: 'Twice as much room in every block', more: 'From 50 to 100 million compute units, in five steps.', promised: '2027', by: '2027', source: 'anza', simds: ['0698'],
    icon: '<rect x="3.5" y="12.5" width="8" height="8" rx="1.4"/><path d="M3.5 8.7V5.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-3.2"/><path d="M12.6 11.4l4.4-4.4M12.9 7H17v4.1"/>' },
  { id: 'handover', group: 'faster', name: 'Faster handover', what: 'The next leader starts without waiting', more: 'It no longer waits for the signatures under the block before it.', promised: null, by: null, source: null, simds: ['0326'], title: 'fast leader handover',
    icon: '<circle cx="5.7" cy="12" r="3.2"/><circle cx="18.3" cy="12" r="3.2"/><path d="M10.7 8.9l3 3.1-3 3.1"/>' },
  { id: 'geo', group: 'faster', name: 'Leaders by location', what: 'Leaders that stand close follow one another', more: 'Blocks travel less, so there is less waiting between two leaders.', promised: null, by: null, source: 'geo', simds: ['0675'],
    icon: '<path d="M8 20.5c3.2-3.6 4.8-6.4 4.8-8.6a4.8 4.8 0 1 0-9.6 0c0 2.2 1.6 5 4.8 8.6z"/><circle cx="8" cy="11.8" r="1.5"/><path d="M15.8 15.4c3-3.3 4.5-5.8 4.5-7.7a4.4 4.4 0 0 0-8.3-2.1"/><path d="M15.9 7.7h.1"/>' },
  { id: 'rotor', group: 'faster', name: 'Rotor', what: 'Blocks spread faster', more: 'Rotor, a shorter way for a block from its leader to everybody.', promised: '2027', by: '2027', source: 'anza', simds: [],
    icon: '<circle cx="5.2" cy="12" r="2.5"/><circle cx="18.8" cy="5" r="2.1"/><circle cx="18.8" cy="12" r="2.1"/><circle cx="18.8" cy="19" r="2.1"/><path d="M7.7 12h9M7.4 10.8L16.9 6M7.4 13.2l9.5 4.8"/>' },
  { id: 'token', group: 'cheaper', name: 'Cheaper token accounts', what: 'Opening a token account takes 81% less computation', more: 'The program behind it, one of the busiest on Solana, is written anew.', promised: '2027', by: '2027', source: 'anza', simds: ['0567'],
    icon: '<circle cx="9.7" cy="13.8" r="6.7"/><path d="M9.7 10.9v5.8M6.8 13.8h5.8"/><path d="M18.7 3.2v7M15.9 7.6l2.8 2.8 2.8-2.8"/>' },
  { id: 'rent', group: 'cheaper', name: 'Storage 90% cheaper', what: 'Keeping data on Solana gets 90% cheaper', more: 'In five steps.', promised: '2027', by: '2027', source: 'anza', simds: ['0437'], steps: 5,
    icon: '<ellipse cx="9.7" cy="6" rx="6.4" ry="2.7"/><path d="M3.3 6v11.4c0 1.5 2.9 2.7 6.4 2.7 1.1 0 2.1-.1 3-.3"/><path d="M3.3 11.7c0 1.5 2.9 2.7 6.4 2.7 1.2 0 2.3-.1 3.2-.4M16.1 6v4.2"/><path d="M18.3 13v7M15.5 17.4l2.8 2.8 2.8-2.8"/>' },
  { id: 'accounts', group: 'programs', name: '96 accounts at once', what: '96 accounts in one transaction instead of 64', more: 'A second proposal wants 128.', promised: '2027', by: '2027', source: 'anza', simds: ['0596'],
    icon: '<rect x="3.5" y="3.8" width="17" height="4.6" rx="1.4"/><rect x="3.5" y="9.7" width="17" height="4.6" rx="1.4"/><rect x="3.5" y="15.6" width="17" height="4.6" rx="1.4"/><path d="M6.6 6.1h.1M6.6 12h.1M6.6 17.9h.1"/>' },
  { id: 'mapping', group: 'programs', name: 'Data without copies', what: 'Programs read account data without copying it', more: 'The first part, direct mapping, is done.', promised: '2027', by: '2027', source: 'anza', simds: [], features: ['CR3dVN2Yoo95Y96kLSTaziWDAQT2MNEpiWh5cqVq2pNE'], part: true,
    icon: '<rect x="3.5" y="3.5" width="10" height="17" rx="1.6"/><path d="M6.5 7.6h4M6.5 16.4h4"/><path d="M21 12H8.6M12 8.6L8.6 12l3.4 3.4"/>' },
  { id: 'vector', group: 'programs', name: 'AI models on the chain', what: 'AI models that run on the chain', more: 'Programs get instructions that work on many numbers at once.', promised: '2027', by: '2027', source: 'anza', simds: [],
    icon: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/><path d="M10 3.4v3.1M14 3.4v3.1M10 17.5v3.1M14 17.5v3.1M3.4 10h3.1M3.4 14h3.1M17.5 10h3.1M17.5 14h3.1"/><path d="M12 9.7l.8 1.5 1.5.8-1.5.8-.8 1.5-.8-1.5-1.5-.8 1.5-.8z"/>' },
  { id: 'constellation', group: 'programs', name: 'Constellation', what: 'Several validators build every block together', more: 'Constellation: no single leader decides any more which transaction comes first.', promised: '2027', by: '2027', source: 'anza', simds: [],
    icon: '<circle cx="4.8" cy="17.2" r="1.9"/><circle cx="9.4" cy="8.4" r="1.9"/><circle cx="15.2" cy="13.4" r="1.9"/><circle cx="19.4" cy="5.2" r="1.9"/><path d="M5.7 15.5l2.8-5.4M10.9 9.7l2.8 2.4M16.1 11.7l2.4-4.8"/><path d="M13.8 19.6h.1M4.4 5.2h.1M20.4 17.6h.1"/>' },
  { id: 'simpler', group: 'programs', name: 'Fewer special cases', what: 'Old special cases go away', more: 'Durable nonces and the second format of transactions, for example.', promised: '2027', by: '2027', source: 'anza', simds: ['0723', '0741'],
    icon: '<path d="M3.8 5.5h16.4M3.8 11.5h9.4M3.8 17.5h5.4"/><path d="M14.6 14.6l5.6 5.6M20.2 14.6l-5.6 5.6"/>' },
  { id: 'wallets', group: 'quantum', name: 'Post-quantum wallets', what: 'Quantum-resistant signatures for wallets', more: 'ML-DSA-44 next to the Ed25519 of today.', promised: 'February 2027', by: '2027-02', source: 'quantum', simds: ['0759'],
    icon: '<path d="M16.5 7.5V5.4a1.9 1.9 0 0 0-2.4-1.8L4.9 6A1.9 1.9 0 0 0 3.5 7.9v9.6a2 2 0 0 0 2 2h12.9a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2H4.2"/><path d="M16.3 13.5h.1"/>' },
  { id: 'size', group: 'quantum', name: 'Transactions of 8 KB', what: 'Room for them: transactions of 8 KB, then 12', more: 'Such a signature is 38 times as long as one of today.', promised: 'January and February 2027', by: '2027-01', source: 'quantum', simds: ['0742'],
    icon: '<rect x="2.8" y="7.3" width="18.4" height="9.4" rx="1.8"/><path d="M6.4 12h11.2M8.8 9.6L6.4 12l2.4 2.4M15.2 9.6l2.4 2.4-2.4 2.4"/>' },
  { id: 'finality', group: 'quantum', name: 'Post-quantum finality', what: 'Finality that a quantum computer cannot forge', more: 'Every validator registers one more key, with its withdrawer key.', promised: 'February 2027', by: '2027-02', source: 'quantum', simds: ['0772'],
    icon: '<path d="M12 3l7.2 2.7v5.6c0 4.5-3 8-7.2 9.9-4.2-1.9-7.2-5.4-7.2-9.9V5.7z"/><path d="M8.7 12l2.4 2.4 4.3-4.6"/>' },
  { id: 'quantumglow', group: 'quantum', name: 'Quantumglow', what: 'Quantumglow: the whole consensus on new signatures', more: 'Hash-based signatures take the place of elliptic curves under every vote.', promised: 'by the end of 2027', by: '2027-12', source: 'quantum', simds: [],
    icon: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="9.4" ry="3.7"/><ellipse cx="12" cy="12" rx="9.4" ry="3.7" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.4" ry="3.7" transform="rotate(120 12 12)"/>' },
  { id: 'inflation', group: 'rules', name: 'Faster inflation cut', what: 'Inflation falls twice as fast', more: 'By 30% a year instead of 15%.', promised: null, by: null, source: 'vote', simds: ['0550'],
    icon: '<path d="M3.8 3.8v16.4h16.4"/><path d="M7.4 6.6c1.2 6.1 4.6 9.4 12.4 9.8"/><path d="M17.2 13.7l2.7 2.7-2.8 2.5"/>' },
  { id: 'location', group: 'rules', name: 'Location on the chain', what: 'Validators write their location on the chain', more: 'First as they like, later no vote without it.', promised: null, by: null, source: null, simds: ['0674'],
    icon: '<path d="M12 21.2c4.7-5.2 7-9.1 7-12a7 7 0 1 0-14 0c0 2.9 2.3 6.8 7 12z"/><circle cx="12" cy="9.2" r="2.5"/>' },
  { id: 'revenue', group: 'rules', name: 'Shared block rewards', what: 'Validators can share what their blocks bring', more: 'Stakers would get it straight from the protocol.', promised: null, by: null, source: null, simds: ['0123'],
    icon: '<path d="M11 4.4a8.4 8.4 0 1 0 8.6 8.6H11z"/><path d="M15 3.2a8.5 8.5 0 0 1 5.8 5.8H15z"/>' },
];
export const itemIcon = (e) => `<svg class="rm-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${e.icon}</svg>`;
