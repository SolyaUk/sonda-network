/**
 * What happened on the days that brought validators more than the days around them, and the two rules that changed what
 * they get (/best-days). The figures are not here: they come with the data. Every sentence was read at its source on
 * 29 December 2026, the two of early 2024 on 1 January 2027. kind: coin (it began with a memecoin), drop (a token was given
 * away), market (all of crypto moved) or rule; name: a word or two for a
 * mark on the chart. The pictures are drawn for SONDA on the grid of its other icons, 24 by 24, one colour.
 */
export const EVENTS = [
  { epoch: 567, kind: 'drop', name: 'JUP', says: 'Jupiter gives its new token JUP to almost a million wallets.', source: ['Phantom', 'https://phantom.app/learn/developers/jup-airdrop-at-phantom'],
    icon: '<path d="M3.5 10.5a8.5 7.5 0 0 1 17 0z"/><path d="M3.5 10.5l6.7 7M20.5 10.5l-6.7 7M9 10.5l2 7M15 10.5l-2 7"/><rect x="9.6" y="17.5" width="4.8" height="4" rx="1"/>' },
  { epoch: 590, kind: 'coin', name: 'SLERF', says: 'The maker of SLERF burns $10 million of its buyers by mistake, and people trade $2 billion of the coin in a day.', source: ['Decrypt', 'https://decrypt.co/222207/solana-meme-coin-slerf-racks-up-2-billion-in-volume-despite-dev-burning-presale-funds'],
    icon: '<path d="M2 4.3h20"/><path d="M6.6 4.3c0 3.1.7 5 2.1 6.4M17.4 4.3c0 3.1-.7 5-2.1 6.4"/><circle cx="12" cy="14.6" r="5.9"/><path d="M8.5 13.9l2.1-.8M15.5 13.9l-2.1-.8"/><path d="M11.6 15.4h.8"/><path d="M10 17.3c1.2.9 2.8.9 4 0"/>' },
  { epoch: 631, kind: 'coin', name: 'DJT', says: 'A rumor without proof says that Donald Trump is behind a token called DJT.', source: ['Decrypt', 'https://decrypt.co/235871/djt-solana-meme-coin-skyrockets'],
    icon: '<path d="M3.5 10v4a1 1 0 0 0 1 1H8l8 4.5v-15L8 9H4.5a1 1 0 0 0-1 1z"/><path d="M7 15l1.3 5h2.5l-1-3.9"/><path d="M19 9.2a4 4 0 0 1 0 5.6"/>' },
  { epoch: 688, kind: 'coin', name: 'GOAT', says: 'GOAT, a coin praised by an AI bot, is everywhere, and what people pay to use Solana sets records.', source: ['Blockworks', 'https://blockworks.com/news/ai-bots-solana-memecoin-trading'],
    icon: '<rect x="6" y="8.5" width="12" height="10.5" rx="3"/><path d="M8.8 8.5C8.8 5.2 7.2 3 5 3 3.2 3 2.2 4.5 2.7 6"/><path d="M15.2 8.5C15.2 5.2 16.8 3 19 3c1.8 0 2.8 1.5 2.3 3"/><path d="M9.7 12.6v.8M14.3 12.6v.8"/><path d="M10.4 16h3.2"/><path d="M10.8 19l1.2 2.6L13.2 19"/><path d="M3.3 12.5v2.5M20.7 12.5v2.5"/>' },
  { epoch: 700, kind: 'market', name: 'SOL at a record', says: 'SOL passes its record of 2021, and exchanges on Solana trade $100 billion in a month for the first time.', source: ['The Block', 'https://www.theblock.co/post/328019/solanas-monthly-dex-volume-surpasses-100-billion-for-the-first-time'],
    icon: '<path d="M2.5 20L11 8.5 19.5 20z"/><path d="M11 8.5V2.5l5 2-5 2"/><path d="M8.2 12.3l1.6 1.6 1.4-1.4 2.2 2"/>' },
  { epoch: 729, kind: 'coin', name: 'TRUMP and MELANIA', says: 'A coin called MELANIA follows the one called TRUMP. The next day Donald Trump takes office.', source: ['The Block', 'https://www.theblock.co/news/markets/2025-01-20-solanas-daily-fees-hit-record-high-of-33-million-as-trump-family-memecoins-boost-network-volume-335701'],
    icon: '<circle cx="8.6" cy="14.8" r="5.8"/><path d="M10.12 7.25A5.6 5.6 0 1 1 16.25 13.96"/><path d="M8.9 12v5.6M7.2 13.3L8.9 12"/>' },
  { epoch: 731, kind: 'coin', name: 'VINE', says: 'A founder of the video app Vine launches a coin, and Pump.fun earns more than on any day before.', source: ['The Block', 'https://theblock.co/news/ecosystems/2025-01-26-pump-fun-set-single-day-revenue-record-raking-in-15-5-million-in-fees-following-anniversary-337065'],
    icon: '<rect x="2.5" y="7" width="12.5" height="10.5" rx="2.5"/><path d="M15 11l6-3.2v9L15 13.6"/><path d="M7.4 10.2v4.2l3.4-2.1z"/>' },
  { epoch: 741, kind: 'rule', name: 'The whole priority fee', says: 'From now on the whole priority fee goes to the validator. Before, half of it was burned.', source: ['The Defiant', 'https://thedefiant.io/solana-proposal-to-pay-full-priority-fees-to-validators-goes-live'],
    icon: '<path d="M12 21a6 6 0 0 0 6-6c0-3.2-2-4.6-2.6-7.2-1.4.7-2 1.8-2.1 3.1C12 9.4 11.7 6.2 12.6 3 8.8 5 6 9.6 6 15a6 6 0 0 0 6 6z"/><path d="M3.5 4.5l17 16"/>' },
  { epoch: 769, kind: 'market', name: 'Tariffs on pause', says: 'The United States puts most of its new tariffs off for 90 days, and markets jump.', source: ['The Block', 'https://www.theblock.co/post/350257/crypto-reel-china-europe-tariff-us'],
    icon: '<circle cx="12" cy="12" r="9"/><path d="M9.7 8.6v6.8M14.3 8.6v6.8"/>' },
  { epoch: 786, kind: 'coin', name: 'Believe', says: 'An app called Believe turns replies on X into tokens.', source: ['The Block', 'https://www.theblock.co/post/354859/jito-validator-tips-hit-3-6-million-daily-as-believe-ecosystem-siphons-activity-from-pump-fun'],
    icon: '<path d="M5.5 4h13A2.5 2.5 0 0 1 21 6.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h-1A2.5 2.5 0 0 1 3 14.5v-8A2.5 2.5 0 0 1 5.5 4z"/><circle cx="12" cy="10.5" r="3.2"/>' },
  { epoch: 849, kind: 'coin', name: 'Pump.fun', says: 'Trading on Pump.fun passes $1 billion in a day.', source: ['Cointelegraph', 'https://cointelegraph.com/news/pumpfun-trading-volume-1b-memecoin-rally-september'],
    icon: '<path d="M3 21h18"/><path d="M6 17.5v-3M11 17.5v-6M16 17.5V9"/><path d="M12.5 5.5L16 2.5l3.5 3"/><path d="M16 2.5V6"/>' },
  { epoch: 862, kind: 'market', name: 'New tariffs', says: 'The largest liquidation in the history of crypto, $19 billion in a day, after new US tariffs on China.', source: ['Decrypt', 'https://decrypt.co/343941/bitcoin-ethereum-dogecoin-down-record-19-billion-crypto-liquidations'],
    icon: '<path d="M3 5l5.5 5 3.5-2.5 8.5 10"/><path d="M20.5 12v5.5H15"/><path d="M3 21h18"/>' },
  { epoch: 916, kind: 'coin', name: 'PENGUIN', says: 'The White House posts a picture with a penguin, and the coin PENGUIN goes from $387,000 to $136 million.', source: ['Cointelegraph', 'https://cointelegraph.com/news/penguin-memecoin-surge-564-white-house'],
    icon: '<path d="M12 2c-3.3 0-4.9 2.4-4.9 5.5 0 2.1-1.6 4.1-1.6 7 0 3.3 2.7 5.4 6.5 5.4s6.5-2.1 6.5-5.4c0-2.9-1.6-4.9-1.6-7C16.9 4.4 15.3 2 12 2z"/><path d="M12 10.7c-1.9 0-3.2 1.8-3.2 4 0 1.8 1.3 2.8 3.2 2.8s3.2-1 3.2-2.8c0-2.2-1.3-4-3.2-4z"/><path d="M10.1 5.8v.3M13.9 5.8v.3"/><path d="M11.2 7.9h1.6"/><path d="M9.3 22.2H7.7M14.7 22.2h1.6"/>' },
  { epoch: 995, kind: 'coin', name: 'ANSEM', says: 'A coin named after the trader Ansem brings the memecoins back.', source: ['Crypto Briefing', 'https://cryptobriefing.com/solana-token-launches-ansem-memecoin/'],
    icon: '<path d="M7.5 9C4.5 9 2.8 7 2.8 4c1.5 1.8 3.4 2.4 5.9 2.6h6.6C17.8 6.4 19.7 5.8 21.2 4c0 3-1.7 5-4.7 5"/><path d="M7.5 9l1.3 7c.3 2.4 1.5 4 3.2 4s2.9-1.6 3.2-4l1.3-7"/><path d="M10 11.3v.5M14 11.3v.5"/><path d="M10.9 16.8h.1M13 16.8h.1"/>' },
  { epoch: 1064, kind: 'rule', name: 'Alpenglow', says: 'Alpenglow takes the votes out of the blocks, and their fees go with them: about 670 SOL a day.', source: ['Allium', 'https://www.allium.so/blog/solana-transaction-fee/'],
    icon: '<path d="M2 20l6-8.5 3.6 5 2.9-3.8L22 20z"/><path d="M8.6 8.2a4.5 4.5 0 0 1 8.3 3"/><path d="M13 2v1.6M6.9 4.4l1.1 1.2M19.2 4.6L18 5.8M21.6 10.3l-1.7.3"/>' },
];
/** The active stake of Solana in the epoch of the best days, in SOL (src/data/past-lines.json): blocks and their fees go to validators by stake. */
export const STAKE_THEN = { epoch: 729, sol: 386467744 };
export const iconSvg = (e, label = '') => `<svg class="bd-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${e.icon}</svg>`;
