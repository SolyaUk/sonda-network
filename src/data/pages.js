/**
 * Every page by what people come for: the menu and the footer list them from here.
 * [key, address, name, what is there]; the key is the "part" that a page gives to the header.
 */
export const PAGE_GROUPS = [
  ['The network', [
    ['overview', '/', 'Overview', 'The network now, a map of the stake'],
    ['week', '/week/', 'This week', 'Who came, left, moved, raised fees'],
    ['year-2026', '/solana-validators-2026/', 'The year 2026', 'How the validators have changed'],
    ['history', '/history/', 'History', 'Stake by place since 2021'],
    ['decentralization', '/decentralization/', 'Decentralization', 'How few hold a third of the stake'],
    ['clients', '/clients/', 'Clients', 'Which software runs Solana'],
    ['what-if', '/what-if/', 'What if it fails', 'Switch off hosts, cities, software'],
    ['upgrades', '/upgrades/', 'Upgrades', 'What is next and who is ready'],
    ['validator-location', '/validator-location/', 'Location on chain', 'What a validator would register'],
    ['post-quantum', '/post-quantum/', 'Post-quantum', 'Is it ready for quantum computers'],
    ['outages', '/outages/', 'Outages', 'Every stop of Solana'],
  ]],
  ['Validators', [
    ['validators', '/validators/', 'All validators', 'Places, fees, checks, with filters'],
    ['staking-rewards', '/staking-rewards/', 'Staking rewards', 'What reached the stakers'],
    ['missed-votes', '/missed-votes/', 'Missed votes', 'How many, and what they cost'],
    ['sfdp', '/sfdp/', 'SFDP rules', 'Who passes, who has to update'],
    ['jito-stake-pool', '/jito-stake-pool/', 'Jito pool', 'Who keeps a place at the next scoring'],
  ]],
  ['Running a node', [
    ['where', '/where/', 'Where to run a node', 'Places by risk, outages and votes'],
    ['moving', '/moving/', 'What a move changes', 'Votes, blocks and stake by place'],
    ['maintenance', '/maintenance/', 'Announced work', 'What hosts plan, with a calendar'],
    ['departures', '/departures/', 'When a host is left', 'Many validators at once, by the minute'],
    ['datacenters', '/datacenters/', 'Datacenters', 'Hosting providers and their cities'],
    ['join', '/join/', 'Join a cluster', 'Snapshots, shred version, start lines'],
    ['endpoints', '/endpoints/', 'Endpoints', 'Jito, BAM, Harmonic, RPC: up or down'],
    ['validator-earnings', '/validator-earnings/', 'Validator earnings', 'How much stake pays for the ticket'],
    ['embed', '/embed/', 'Card for your site', 'Live figures of a validator'],
  ]],
  ['Data', [
    ['data', '/data/', 'Open data', 'Every file, tables for a spreadsheet'],
    ['mcp', '/mcp/', 'For AI assistants', 'Ask Claude or ChatGPT about Solana'],
    ['methodology', '/methodology/', 'Methodology', 'How every figure is made'],
    ['changelog', '/changelog/', 'What is new', 'New pages and data, day by day'],
    ['privacy', '/privacy/', 'Privacy', 'What is counted, and how to opt out'],
  ]],
];
