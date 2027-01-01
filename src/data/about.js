/**
 * The line right under the heading of a page: what one finds out or does here, in up to 90 characters, without a date and with
 * two figures at most; where the heading asks, the short answer. The sentences with the figures stand under it, quieter.
 * Here are the lines that never change; those with live figures are made in words.js together with the sentences.
 */
export const ABOUT = {
  '/': 'Where Solana validators run, how they vote and what one failure would take down.',
  '/validators/': 'Find yours, filter the list, or open one to see its place, votes, fees and past.',
  '/datacenters/': 'Who hosts Solana, how much of it each company holds, and who gains or loses.',
  '/where/': 'Cities and hosts compared: shared risk, time offline, outages that hit several nodes.',
  '/history/': 'By provider, country, city and client, epoch by epoch, with the moves and the outages.',
  '/upgrades/': 'What is in the queue, who is ready for it, and when the next release is due.',
  '/roadmap/': 'What is planned and how far each change is, by the chain and the releases.',
  '/validator-location/': 'The three numbers your validator would register, and the proof of where it stands.',
  '/missed-votes/': 'Look up any validator: what it missed in this epoch and the last, next to all others.',
  '/join/': 'Who gives one right now on each cluster, with the shred version and the entrypoints.',
  '/sfdp/': 'Look up any member: software, votes, metrics, fees and place, rule by rule.',
  '/compare/': 'Up to four side by side: what reaches the stakers, votes, time online and shared risk.',
  '/alerts/': 'Telegram, feeds and a calendar: what each of them tells you, and how soon.',
  '/who-hears-whom/': "Pairs of servers that lose each other's votes: what it costs and what to do about it.",
  '/map/': 'Every week since May 2024. Press Play, or stop at any of them.',
  '/data/': 'Eleven tables since May 2021 and the live files. No key, no sign-up.',
  '/mcp/': 'Add one address to Claude, ChatGPT or Cursor and ask. No key, no account.',
  '/api/': 'Plain web addresses that answer in JSON. No key, no account.',
  '/embed/': 'Copy one line of HTML, and the figures on your page stay fresh by themselves.',
  '/changelog/': 'What SONDA has added since March 2026, by date.',
  '/privacy/': 'No accounts, no cookies, no ads, and nothing is sold.',
};
/** What stands there until the live line has come, and for a reader for whom it never does. */
export const UNTIL = {
  '/endpoints/': 'Which of them answer now, and how they did day by day for 90 days.',
  '/decentralization/': "How many validators, hosts and cities it takes to hold a third of Solana's stake.",
  '/clients/': 'Every client by its share of the stake, epoch by epoch.',
  '/post-quantum/': 'How much of the stake is ready for post-quantum signatures, and where they work already.',
  '/inflation-cut/': 'How much of the stake is ready for it, and what has to happen first.',
  '/staking-rewards/': 'What each validator really passed on to its stakers, measured on chain.',
  '/jito-stake-pool/': 'See who stays, who drops out and what would change it.',
  '/xshin/': 'Its places go to validators that run far from the rest of the stake.',
  '/sol-strategies/': 'Equal shares for the validators with the best Wiz Score of stakewiz.com.',
  '/jpool/': 'Some of its places go to the highest yield. See how far yours is.',
  '/jagpool/': 'Where they stand, and how they rank in their groups.',
  '/zero-commission/': 'They take nothing from their stakers, neither of the rewards nor of MEV.',
  '/week/': 'Who came, who left, who moved and who raised the commission.',
  '/moving/': 'What changed for validators that moved: votes, blocks and stake.',
  '/departures/': 'Which hosts, when, how many validators, and where they went.',
  '/validator-earnings/': 'What an epoch brings, what it costs, and how much stake covers it.',
  '/spare-server/': 'What an update costs with one and without, and how often the first one fails.',
  '/what-if/': '40% of the stake offline at the same moment. Switch things off and see how close you get.',
  '/maintenance/': 'Planned work and failures of the hosts in one list, with a calendar.',
  '/in/': 'Who runs there, who hosts them and where a new node would fit.',
};
export const aboutOf = (path) => ABOUT[path] || UNTIL[path] || '';
