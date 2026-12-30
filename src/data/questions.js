/**
 * The questions of the public API for people: groups of [question of mcp.js, its name, what it answers, values to start with].
 * The page /api/ and openapi.json read them; a question that is missing here stops the build.
 */
export const QUESTION_GROUPS = [
  ['The network', [
    ['network_overview', 'Solana now', 'Validators, stake and its shares by country, city, host and client, how many of them hold a third of it, and when the epoch ends.', {}],
    ['what_if_it_fails', 'What if it fails', 'How much stake goes silent when a host, a city or a country fails, and whether Solana stops.', { hosting_providers: 'AWS' }],
    ['solana_outages', 'Outages', 'Whether Solana runs, every stop since 2020, and the hours when many validators went offline together.', {}],
    ['stake_history', 'History of the stake', 'Totals, countries, cities, hosts or clients month by month since May 2021.', { what: 'client', names: 'Firedancer', from: '2026-01' }],
    ['week_on_solana', 'One week', 'Who came, left, moved or changed the commission in the last seven days or in a finished week.', {}],
  ]],
  ['Validators', [
    ['find_validators', 'Find validators', 'The live list by place, host, commission and five checks.', { country: 'Japan', max_commission_pct: 0, limit: 5 }],
    ['validator_details', 'One validator', 'Where it runs, its stake, commissions, missed votes, moves, last events and readiness for upgrades.', { validator: 'Solya' }],
    ['who_hears_whom', 'Who hears whom', 'Leaders that do not get the votes of a validator, what that costs, and what the two operators should look at.', {}],
    ['validator_economics', 'What a validator earns', 'The stake that pays for the ticket of an epoch, what distance costs, what followed a move or a new commission.', { stake_sol: 80000, commission_pct: 0 }],
    ['foundation_program', 'SFDP rules', 'The program of the Solana Foundation: which version it needs by when, and whether a validator passes.', { validator: 'Solya' }],
    ['jito_stake_pool_forecast', 'Jito stake pool', 'The next scoring by the rules of the pool on live data: who keeps a place and what the last one costs.', {}],
  ]],
  ['Running a node', [
    ['compare_places', 'Compare places', 'Hosts and cities side by side: shared risk, outages, who came and left.', { limit: 5 }],
    ['join_cluster', 'Start a node', 'Shred version, entrypoints, fresh snapshots and ready options for Agave or Firedancer.', { cluster: 'testnet' }],
    ['next_upgrades', 'Next upgrades', 'Features that wait for mainnet, the share of stake that is ready for each, and the dates ahead.', { simd: '0550' }],
    ['announced_work', 'Announced maintenance', 'Work and incidents from the status pages of five hosts, and how many validators stand in that city.', {}],
    ['endpoint_status', 'Endpoints', 'Jito, BAM, Harmonic and public RPC: which answer now, and how they did in the last 90 days.', { service: 'jito' }],
  ]],
];
