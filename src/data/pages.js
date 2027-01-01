/**
 * Every page by who comes for it: the menu and the footer list them from here.
 * [key, address, name, what is there]; the key is the "part" that a page gives to the header.
 */
export const PAGE_GROUPS = [
  ['Run a validator', [
    ['where', '/where/', 'Where to run a node', 'Places by risk, outages and votes'],
    ['join', '/join/', 'Join a cluster', 'Snapshots, shred version, start lines'],
    ['sfdp', '/sfdp/', 'SFDP rules', 'Who passes, who has to update'],
    ['who-hears-whom', '/who-hears-whom/', 'Who hears whom', 'Servers that lose each other'],
    ['missed-votes', '/missed-votes/', 'Missed votes', 'How many, and what they cost'],
    ['maintenance', '/maintenance/', 'Announced work', 'What hosts plan, with a calendar'],
    ['alerts', '/alerts/', 'Alerts', 'Telegram, a feed, a calendar'],
    ['spare-server', '/spare-server/', 'A spare server', 'What it is really for'],
    ['upgrades', '/upgrades/', 'Upgrades', 'What is next and who is ready'],
    ['validator-location', '/validator-location/', 'Location on chain', 'What a validator would register'],
    ['moving', '/moving/', 'What a move changes', 'Votes, blocks and stake by place'],
    ['validator-earnings', '/validator-earnings/', 'Validator earnings', 'How much stake pays for the ticket'],
    ['best-days', '/best-days/', 'Best days', 'What blocks brought, and what happened'],
    ['endpoints', '/endpoints/', 'Endpoints', 'Jito, BAM, Harmonic, RPC: up or down'],
  ]],
  ['Stake SOL', [
    ['validators', '/validators/', 'All validators', 'Places, fees, checks, with filters'],
    ['compare', '/compare/', 'Compare', 'Up to four, side by side'],
    ['staking-rewards', '/staking-rewards/', 'Staking rewards', 'What reached the stakers'],
    ['zero-commission', '/zero-commission/', 'No commission', 'Who takes nothing from stakers'],
    ['unstake', '/unstake/', 'Unstake', 'When your SOL is free again'],
    ['inflation-cut', '/inflation-cut/', 'Inflation cut', 'When it starts and who is ready'],
    ['post-quantum', '/post-quantum/', 'Post-quantum', 'Is it ready for quantum computers'],
  ]],
  ['Stake pools', [
    ['jito-stake-pool', '/jito-stake-pool/', 'Jito pool', 'Who keeps a place at the next scoring'],
    ['xshin', '/xshin/', 'xSHIN', 'Who has a place, and the last score'],
    ['sol-strategies', '/sol-strategies/', 'SOL Strategies', 'What a place on the map costs'],
    ['jpool', '/jpool/', 'JPool', 'Places for what reaches the stakers'],
    ['jagpool', '/jagpool/', 'JagPool', 'Asia-Pacific and Latin America'],
  ]],
  ['See the network', [
    ['overview', '/', 'Overview', 'The network now, a map of the stake'],
    ['map', '/map/', 'Map', 'Where validators run, since 2024'],
    ['decentralization', '/decentralization/', 'Decentralization', 'How few hold a third of the stake'],
    ['datacenters', '/datacenters/', 'Datacenters', 'Hosting providers and their cities'],
    ['clients', '/clients/', 'Clients', 'Which software runs Solana'],
    ['what-if', '/what-if/', 'What if it fails', 'Switch off hosts, cities, software'],
    ['outages', '/outages/', 'Outages', 'Every stop of Solana'],
    ['departures', '/departures/', 'When a host is left', 'Many validators at once, by the minute'],
    ['history', '/history/', 'History', 'Stake by place since 2021'],
    ['year-2026', '/solana-validators-2026/', 'The year 2026', 'How the validators have changed'],
    ['week', '/week/', 'This week', 'Who came, left, moved, raised fees'],
    ['roadmap', '/roadmap/', 'Solana roadmap', 'Plans for 2027, and how far they are'],
  ]],
  ['Use the data', [
    ['data', '/data/', 'Open data', 'Every file, tables for a spreadsheet'],
    ['api', '/api/', 'API', 'Ask by a plain address, get JSON'],
    ['mcp', '/mcp/', 'For AI assistants', 'Ask Claude or ChatGPT about Solana'],
    ['embed', '/embed/', 'Charts for your site', 'Live charts and validator cards'],
  ]],
  ['SONDA', [
    ['changelog', '/changelog/', 'What is new', 'New pages and data, day by day'],
    ['methodology', '/methodology/', 'Methodology', 'How every figure is made'],
    ['privacy', '/privacy/', 'Privacy', 'What is counted, and how to opt out'],
    ['about', '/#about', 'About SONDA', 'What it is and who makes it'],
  ]],
];
