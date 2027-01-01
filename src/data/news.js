/**
 * What is new on the site, the latest day first: the page /changelog/, its feed and the line on
 * the homepage. big: [title, what it is for, address, picture in public/og/small]; small: what else changed,
 * as a sentence or [sentence, address]. The pictures in then/ are the site as it was on that day, built
 * again from its code; but for March they show the figures of 1 January 2027.
 */
/** What every month was about: [a few words, a sentence, its picture]. */
export const MONTHS = {
  '2027-01': ['2026 is counted', 'The figures of the whole year 2026, and pages for people who choose a validator.', 'solana-validators-2026'],
  '2026-12': ['Most of its pages', 'Mainnet moved to Alpenglow in October, and the site follows it. The history now goes back to 2021, and there are pages for stake pools, outages, hosting providers, income, stakers and assistants.', 'home'],
  '2026-10': ['How good is a validator?', 'Every validator gets its age and its place in four stake pools.', 'then/2026-10-10-validator'],
  '2026-09': ['Hosting providers', 'Datacenters are counted by company, each with a page of its own, and lists are filtered with a click.', 'then/2026-09-24-datacenters'],
  '2026-06': ['Every validator', 'Lists of all validators and all datacenters on four clusters, and a page for each of them.', 'then/2026-06-01-validators'],
  '2026-05': ['The site opens', 'Mainnet, testnet and devnet on one page, and three weeks later the community cluster of Alpenglow.', 'then/2026-05-02'],
  '2026-04': ['The record begins', 'The whole network is written down around the clock: what the history is made of today.', 'history'],
  '2026-03': ['The first page', 'A program that finds where every node of Solana stands, and one page with what it has found.', 'then/2026-03-31'],
};

export const NEWS = [
  { day: '2027-01-01', big: [
    ['Solana validators with 0% commission', 'Who takes nothing from its stakers, where they run, who never raised a fee, and why other lists show 6%.', '/zero-commission/', 'zero-commission'],
  ], small: ["What Solana's staking APY is now, as the first answer on the page of staking rewards", 'How many times Solana stopped in every year since 2020, as dots next to the list', 'The homepage is half as heavy on a phone', 'The calculator of income takes the price of the servers of the validator that you choose, a guess until you put in your own', 'The stake on Jito and on JitoBAM without a gap in January and February 2026, by who was connected to BAM', ['The best days of validators since January 2024 and not since May: JUP and SLERF are among them', '/best-days/'], 'This page goes back to March 2026, with the site as it was in every month', 'A newcomer gets its first epoch counted in what its stakers got', 'What tips add to a year of staking is counted anew every day', 'The page of 2026 has the figures of the whole year: 789 validators at its start, 647 at its end'] },
  { day: '2026-12-30', big: [
    ['A year of Solana in one minute', 'The validators of 2026 as a film: who stopped and who came, where the stake went, and the two bad days.', '/solana-validators-2026/#film', 'solana-validators-2026'],
    ["Solana's roadmap for 2027", 'Eighteen big changes that are planned, and how far each one is, from an announcement to mainnet.', '/roadmap/', 'roadmap'],
    ['What were the best days for validators?', 'What blocks brought a day since May 2024, and what happened then: TRUMP, tariffs, a penguin.', '/best-days/', 'best-days'],
    ['When is my unstaked SOL free?', 'The hour on your clock, the next ten epochs, and what it costs to change the validator.', '/unstake/', 'unstake'],
    ['The network at one look', 'The homepage as rings over lists: how few it takes, what runs on the nodes, who hosts them.', '/', 'home'],
    ['Own dates for what a validator earned', 'A month, a year or any days between two of them, with a table for a spreadsheet and a picture.', '/validator/?id=HwcVgFSgmfeeF7zGFUBLoVA8Hpx8rtwyfCrJ1npBaSVC#v-income-card', 'validator-earnings'],
  ], small: ['Short answers to what people ask: how many validators Solana has, whether devnet or testnet is down, whether a node is profitable', 'Every card on the site fits the screen of a laptop', 'Four validators side by side without a scroll', 'On a laptop the list of validators shows seven rows at once instead of five, the list of places for a node ten', 'The strip at the top says when the epoch ends', 'The list of a stake pool begins around its last place', 'What the program of the Foundation runs on, as one bar', 'Did Solana lose half of its validators in 2026? The count of every year, on the page of the year', 'SOL Strategies chooses by the average of 30 days: where the last share goes, and how far every validator is from it', 'What blocks brought all validators, SOL a day, now for every epoch since May 2024', 'How much stake moves in and out: in 90 days, month by month and in every week, and how far what leaves has stayed from the limit', 'A picture for everything that a validator earns, and the address of the server that it runs on next to its name', 'Work announced where the spare server of a validator stands is among the lines for its operator', 'How many times Solana has gone down, over its outage history', 'The dates of the next releases, what went live lately and what is further ahead as tables, for assistants too'] },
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
  { day: '2026-10-10', big: [
    ['How old is a validator?', 'The epochs in which it has voted, counted on the chain from its first one. Stake pools look at it as well.', '/validators/?sort=age-desc', 'then/2026-10-10-validator'],
    ['Ranks in four stake pools', 'The place of every validator in Jito, xSHIN, SOL Strategies and JPool, which choose by performance.', '/jito-stake-pool/', 'then/2026-10-10-list'],
    ['What does a crowded place cost?', 'SOL Strategies takes points for a full host, city and country: how many, for every hosting provider.', '/sol-strategies/', 'then/2026-10-10-provider'],
    ['DoubleZero on testnet', 'Who is connected to it on testnet and on the community cluster, not only on mainnet.', '/?cluster=testnet', 'then/2026-10-10-testnet'],
  ], small: ['How much of the stake is back when a cluster starts again, as a bar', 'The list of validators in the order of the IBRL score of Jito', 'Easier to use on touch screens', ['Cited in "The State of Solana" by the Fidelity Center for Applied Technology', 'https://www.fcatalyst.com/trends-and-signals/the-state-of-solana-network-health-and-resilience']] },
  { day: '2026-09-28', big: [
    ['Filters that include or exclude', 'Only Firedancer, anywhere but Germany: every choice stays in the address, so a list can be sent to somebody.', '/validators/', 'then/2026-09-28-filters'],
    ['Who hosts Solana without a validator?', 'Providers of RPC nodes, block engines and DoubleZero devices stand next to those with validators.', '/datacenters/', 'then/2026-09-28-providers'],
  ], small: ['Hosting providers in four bands, by how well their validators vote', 'Names of the nodes behind every number, under the pointer'] },
  { day: '2026-09-24', big: [
    ['A page for every hosting provider', 'Its cities, networks and validators, the infrastructure of Solana that it runs, and how much of the stake stands on it.', '/datacenter/?provider=ovhcloud', 'then/2026-09-24-provider'],
    ['Datacenters by company, not by network', 'One company often has several networks. Counted together they show how much stake a single failure would take.', '/datacenters/', 'then/2026-09-24-datacenters'],
  ], small: ['How well a validator votes: its vote credits against the best one and the delay of its votes, on all four clusters', 'A panel that names every source of the data', 'Flags of countries and logos of hosts', 'Block engines of Harmonic among the services that are checked'] },
  { day: '2026-09-15', big: [], small: ['One table of validators for all four clusters, and cards in its place on a phone', 'The state of a cluster is judged by all its RPC nodes together, so that a stale one cannot report a halt', 'Figures update by themselves and show what has changed', '55 more networks checked by hand: which company they belong to'] },
  { day: '2026-09-12', big: [
    ['The pulse of the chain', 'Consensus, slot time, transactions a second, validators and how unequal the stake is, in one strip on top of the homepage.', '/', 'then/2026-09-12'],
  ], small: [] },
  { day: '2026-09-11', big: [
    ['Click a chart and the list follows', 'Clients, versions, countries and providers as charts above the list of validators: every part of them is a filter.', '/validators/', 'then/2026-09-11'],
  ], small: [] },
  { day: '2026-09-07', big: [], small: ['Which consensus every cluster runs, TowerBFT or Alpenglow, read from the chain', 'Keys for Alpenglow (BLS) of every validator, on all clusters', 'Validators that do not vote or are not seen in gossip are in the list too'] },
  { day: '2026-06-01', big: [
    ['Every validator of Solana in one list', 'Software, stake, commission, place, connections and performance, on four clusters.', '/validators/', 'then/2026-06-01-validators'],
    ['A page for every validator', 'Where it stands and how sure that is, what it runs, and the node of the same operator on the other clusters.', '/validator/?id=HwcVgFSgmfeeF7zGFUBLoVA8Hpx8rtwyfCrJ1npBaSVC', 'then/2026-06-01-validator'],
    ['Every datacenter with validators', 'How much of the stake one network has, all over the world or in one city, and a mark where it is too much.', '/datacenters/', 'then/2026-06-01-datacenters'],
  ], small: [] },
  { day: '2026-05-26', big: [
    ['Alpenglow before it came to mainnet', 'The cluster where the community ran the new consensus, five months before mainnet changed to it: who votes, who has the keys and which version runs.', '/?cluster=alpenglow-community', 'then/2026-05-26'],
  ], small: ['A new start of a cluster from its first block is told apart from a normal epoch'] },
  { day: '2026-05-07', big: [], small: ['RPC nodes and DoubleZero by provider and country', 'How much stake is connected to BAM, the block builder of Jito, in every part of the world'] },
  { day: '2026-05-02', big: [
    ['sonda.network opens', 'Mainnet, testnet and devnet on one page: how few it takes to hold a third of the stake, where the nodes stand, and which services answer.', '/', 'then/2026-05-02'],
  ], small: ['How concentrated the stake is by five measures, each with a word on what it means'] },
  { day: '2026-04-24', big: [
    ['A record of the whole network begins', 'Since epoch 961 every validator, its place, stake and software are written down around the clock. The history on SONDA is made of that.', '/history/', 'history'],
  ], small: ['Earlier places of validators, from the programs of Jito and of the Solana Foundation'] },
  { day: '2026-03-31', big: [
    ['The first page', 'Epoch 949 on one screen: 783 validators, 182 RPC nodes, and how unequal the stake is by country, network and validator.', '/', 'then/2026-03-31'],
  ], small: [] },
  { day: '2026-03-02', big: [], small: [['The program behind SONDA, with open code: about 5,000 nodes in every pass, and each place compared in four databases', 'https://github.com/SolyaUk/sonda'], 'How concentrated the stake is by country, network, city and validator', 'Three weeks later: DoubleZero, its devices and links, and who publishes through multicast'] },
];
