/**
 * What is new on the site, the latest day first: the page /changelog/, its feed and the line on
 * the homepage. big: [title, what it is for, address, picture in public/og]; small: what else changed.
 */
export const NEWS = [
  { day: '2026-12-29', big: [
    ['Alerts', 'A Telegram channel for the network, a feed for every validator and calendars: what comes where.', '/alerts/', 'alerts'],
    ['Four more stake pools, each by its own rules', 'xSHIN, SOL Strategies, JPool and JagPool: who has a place, how close the line is, the answer for your validator.', '/xshin/', 'xshin'],
    ['Does a validator need a spare server?', 'How many have one, where it stands, and how long those without one were offline when something failed.', '/spare-server/', 'spare-server'],
    ['Where is the second server of a validator?', 'On its page: both of them, the one it runs on now, and what a single failure would take with it.', '/validator/?id=HwcVgFSgmfeeF7zGFUBLoVA8Hpx8rtwyfCrJ1npBaSVC#v-second', 'validator'],
  ], small: ['Every card on the page of a validator is seen at one look', 'What a validator earns: what came in and what was paid as two rings, how far it is from its equals, and every one of its servers with its host and a guess of the price', 'The spare server of a validator in the head of its page and on the map there, and work that is announced at either of the two', 'On the page of a hosting provider: who stands where it has announced work', 'Which time a stake pool looks at when it ranks a validator', 'The income of a validator begins with what is left in hand, after its spare server and its node on testnet too', 'If a host goes dark: for how much of its stake a node waits somewhere else', 'A press on the map of lost votes opens the pairs right there, and every card says for which days it counts', 'The logos of the validators that stand where work is announced', 'How many countries, cities or hosts hold half of the stake, in the middle of the ring that filters the lists', 'A filter says how many it has left and goes to the list', 'Every outage of mainnet as CSV and as text', 'What all validators earn together in an epoch, and what their blocks brought since May 2024', 'A new identity of a validator is told before it counts', 'In Safari a post on X opens at once, and the page stands still on the first scroll', 'An iPhone no longer zooms in when a field is tapped', 'Pages with sentences load 40% less script'] },
  { day: '2026-12-28', big: [
    ['What has a validator earned?', 'On the page of each one, epoch by epoch: blocks, tips, commission and what Jito adds for BAM, less the tickets, the fees of stake pools and servers at your price.', '/validator/?id=HwcVgFSgmfeeF7zGFUBLoVA8Hpx8rtwyfCrJ1npBaSVC#v-income-card', 'validator-earnings'],
    ['Compare validators side by side', 'Up to four at once: what reaches their stakers, how they vote and what one failure would take down with them.', '/compare/', 'compare'],
    ['Which validators do not hear each other?', 'Between two servers every vote can get lost while everybody else hears both. Look up yours, and see what to check.', '/who-hears-whom/', 'who-hears-whom'],
    ['Charts for your article', 'The map, the stake by host, clients, outages: live on your own site with one line of code.', '/embed/', 'embed'],
    ['The map of validators week by week', 'Press play and watch where the stake went since May 2024, city by city.', '/map/', 'map'],
    ['An API without a key', 'Sixteen questions by a plain address: a sentence, the figures and the page to link to.', '/api/', 'api'],
  ], small: ['A feed for every hosting provider: who came, who left, common outages and announced work', 'What it costs to run a validator: the ticket, servers by public price lists, what stake from pools costs', 'BAM changes its addresses on 1 February: whose software is ready for it', 'SONDA Network in the directory of Claude: one button on the page for assistants', 'One line under every heading says what the page is for, and the figures stand under it', 'Validators of the Jito pool and of the program of the Foundation by their logos: choose one and see where it stands', 'When a validator without a place in the Jito pool gives its stake back: in turns, the lowest scores first', 'A warning about an old version ends with the update that answers it', 'Dollars next to SOL where the income of a validator is counted, and its server in dollars', 'Continents have marks of their own, as countries have flags', 'A calmer footer'] },
  { day: '2026-12-27', big: [
    ['What would it take to stop Solana?', 'Switch off hosts, cities, countries or software on a map, and see how close it has come, day by day.', '/what-if/', 'what-if'],
    ['Work that hosting providers have announced', 'The hour, the city and how many validators stand there, with a calendar for each provider.', '/maintenance/', 'maintenance'],
    ['Who does not hear your validator?', 'On its page: the leaders that never get its votes, what that costs, and what its operator should do today.', '/validators/', 'validator'],
  ], small: ["What the Foundation itself says of each validator of its program: hours without metrics, epochs that its testnet node has passed, and the last ten epochs of all", "What a late update cost: the Foundation took 1.17M SOL back from 19 validators on 26 December", 'More entrypoints for the community cluster, only those that answer', 'How a validator takes its updates: over a spare server or with a restart, and how long it was offline', 'AI assistants can ask about failures, announced work and lost votes too, and one click adds SONDA to Claude, Cursor or VS Code', 'A link to a part of the validators opens at their list and says what was chosen', 'No place where a validator has been is missing on its map, even if nobody runs one there now', 'A page about what is counted here and what is not: Privacy'] },
  { day: '2026-12-26', big: [
    ['Does a validator pass the SFDP rules?', 'The program of the Solana Foundation: which version by when, votes, fees and place, checked for each of its validators.', '/sfdp/', 'sfdp'],
    ['The stake since May 2021', 'Shares of providers and countries in every epoch, and why most of the validators of 2023 are gone.', '/history/?days=2021', 'history'],
    ['Does it matter where a validator runs?', 'Votes, blocks and stake after more than 4,000 moves of validators.', '/moving/', 'moving'],
    ['How much stake does a validator need?', 'What an epoch brings, what it costs, and who is still there a year later.', '/validator-earnings/', 'validator-earnings'],
    ['When validators leave a host all at once', 'Latitude.sh on 7 December and TeraSwitch on 12 August, minute by minute.', '/departures/', 'departures'],
    ['Solana validators in 2026', 'Who stayed where they were, who moved, who stopped and who is new.', '/solana-validators-2026/', 'solana-validators-2026'],
    ['This week on Solana', 'Validators that came, left, moved or raised their commission; every finished week has an address.', '/week/', 'week'],
    ['A new node joins a cluster', 'Fresh snapshots, the shred version and options for the start script, on all four clusters.', '/join/', 'join'],
    ['Missed votes', 'Look up a validator: how many votes it missed, and what they cost.', '/missed-votes/', 'missed-votes'],
    ['Open data', 'Every file with examples, and the whole history as tables for a spreadsheet.', '/data/', 'data'],
    ['Ask your assistant', 'A server that lets Claude, ChatGPT or Cursor answer from live figures.', '/mcp/', 'mcp'],
    ['Where every validator stands', 'How its place is known, and what it would register on chain under SIMD-0674.', '/validator-location/', 'validator-location'],
    ['Validators by country', '18 countries have a page of their own.', '/in/germany/', 'in/germany'],
  ], small: ["A validator of the Foundation's program sees at the top of its page when its votes fall below 95% of the cluster median or come close, and while it is offline, how many minutes are left", 'Pages about mainnet keep its look, whatever cluster was chosen before', 'Pictures to share show the logo of the pool, the host or the validator that they are about', 'Dates of upgrades for the program of your calendar', 'A raise of the commission is shown before it counts', 'Everything that has happened to a validator in one list, also as a feed', 'Common outages of providers since December 2024', 'Hours when mainnet ran and many of its blocks were missing', 'What distance costs the network', 'Corrected: Solana had 1,727 validators in May 2024 and 789 in January 2026, not 1,765 and 808', 'Corrected: whoever missed a vote or two of 400,000 is no longer counted among those that missed none'] },
  { day: '2026-12-25', big: [
    ['How decentralized is Solana?', 'Who holds a third of the stake, and where its middle has moved since May 2024.', '/decentralization/', 'decentralization'],
    ['Which software runs Solana', 'Every client by its share of the stake, epoch by epoch.', '/clients/', 'clients'],
    ['What do stakers really get?', 'What every validator passed on, measured on chain, with a calculator.', '/staking-rewards/', 'staking-rewards'],
    ['The next upgrades', 'What is in line, and how much of the stake is ready for each.', '/upgrades/', 'upgrades'],
    ['Every stop of Solana', 'Each outage of mainnet since 2020 with its length, cause and report.', '/outages/', 'outages'],
    ['Endpoints', 'Jito, BAM, Harmonic and public RPC: what answers now and how it was day by day.', '/endpoints/', 'endpoints'],
    ['Who keeps a place in the Jito pool?', 'The next scoring, validator by validator, and what to change.', '/jito-stake-pool/', 'jito-stake-pool'],
    ['A card for your site', 'Live figures of a validator, one line of code.', '/embed/', 'embed'],
  ], small: ['A new page of a validator, and one of a provider', 'The stake on a map of the world', 'Search over validators, providers, cities, outages and pages', 'A star on every validator, and what has changed with yours since the last visit', 'Stake, missed rewards and fees of every validator epoch by epoch since May 2024', 'JagPool as the fifth stake pool', 'Every page with numbers also as JSON, CSV and Markdown'] },
  { day: '2026-12-24', big: [
    ['Where to run a node', 'Places compared by shared risk, time offline and what stake pools make of them.', '/where/', 'where'],
    ['Validators by what they do for the network', 'Shared risk, 90 days online, the record of commission and five checks, not only size.', '/validators/', 'validators'],
    ['Methodology', 'How every figure is made, and what it cannot tell.', '/methodology/', 'methodology'],
  ], small: ['Alpenglow on mainnet: exact missed votes, whose stake makes blocks final, thresholds of 20% and 40%', 'Post-quantum transactions on the community cluster', 'Cities proven by ping', 'Every move of a validator since April 2026, and its path before that', 'The code is under the MIT license'] },
  { day: '2026-10-10', big: [], small: ['Age of validators and their ranks in four stake pools', 'The location penalty of SOL Strategies for every provider', 'The bar of a cluster restart', 'Better on touch screens'] },
  { day: '2026-09-28', big: [], small: ['Filters that include or exclude', 'Providers that run infrastructure of Solana without validators', 'Datacenters grouped by hosting provider, with a page for each'] },
  { day: '2026-06-01', big: [], small: ['Lists of validators and datacenters, with a page for every validator'] },
  { day: '2026-05-02', big: [], small: ['sonda.network opens with the state of the clusters of Solana'] },
];
