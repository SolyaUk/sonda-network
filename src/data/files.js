/**
 * Public files. FILES: those on data.sonda.network, [path, what is in it]; ~ stands for a cluster, a
 * path without it is there for mainnet only. TABLES: the tables of the pages, which have the same
 * address with .csv, .json and .md, [address, what is in it].
 */
export const TABLES = [
  ['validators', 'Every validator: place, stake, commissions, time online, missed votes'],
  ['datacenters', 'Hosting providers: stake, validators, cities, change in 30 days'],
  ['overview', 'Countries: stake and validators'],
  ['in/germany', 'Validators of one country; the same for other places that have a page'],
  ['where', 'Places for a node: shared risk, time offline, common outages'],
  ['history', 'Largest providers and countries, month by month since May 2024'],
  ['decentralization', 'How many hold a third of the stake; in CSV every epoch since May 2024'],
  ['clients', 'Clients by stake; in CSV every epoch since May 2024'],
  ['staking-rewards', 'What every validator passed on to its stakers'],
  ['missed-votes', 'Share of its votes that every validator missed in the last full epoch'],
  ['jito-stake-pool', 'The next scoring of the Jito stake pool'],
  ['endpoints', 'Endpoints of Jito, BAM, Harmonic and Solana'],
  ['upgrades', 'The next features and how much of the stake is ready'],
  ['validator-location', 'Where every validator stands, how that is known, and its numbers for SIMD-0674'],
  ['join', 'The four clusters: snapshots, shred version, entrypoints, known validators'],
];

export const FILES = [
  ['Now', 'Mainnet and the community cluster every one to two minutes, testnet and devnet every five', [
    ['current/~/network_summary', 'State of the cluster and all totals: shares of stake, concentration, votes and finality, upgrades'],
    ['current/~/cards', 'Every validator in one short row; the names of the columns are in "fields"'],
    ['current/~/validators', 'Every validator with all that we know about it'],
    ['current/~/infrastructure', 'Endpoints of Solana, Jito and Harmonic, devices of DoubleZero'],
    ['current/~/snapshots', 'What a new node needs: entrypoints, shred version, where the latest snapshots of the ledger are'],
    ['current/mainnet-beta/jito', 'The next scoring of the Jito stake pool, validator by validator'],
  ]],
  ['Epoch by epoch', 'Once an epoch, on mainnet about once a day', [
    ['epochs/~/trends', 'Shares of stake by country, provider, city and client, and concentration, since April 2026'],
    ['epochs/mainnet-beta/past', 'The same from May 2024 to April 2026; the arrays of the two can be joined'],
    ['epochs/~/moves', 'Where every validator was and when it moved'],
    ['epochs/~/record', 'Outages and changes of commission of every validator'],
    ['epochs/~/outages', 'Validators of one provider that went offline together, and how steady every place is'],
    ['epochs/mainnet-beta/past_outages', 'The same from December 2024 to May 2026, found from vote credits'],
    ['epochs/~/endpoints', 'How every public endpoint answered, day by day'],
    ['epochs/~/halts', 'Times when a whole cluster made no blocks'],
    ['epochs/mainnet-beta/releases', 'How fast mainnet took every release of Agave since May 2024'],
    ['epochs/~/index', 'The full snapshots that are kept, one per epoch, with checksums'],
  ]],
  ['One validator, one provider', 'Epoch by epoch, on mainnet since May 2024; the dates are in axis.json next to them', [
    ['epochs/mainnet-beta/series/<vote account>', 'Stake, performance and commissions of a validator, epoch by epoch'],
    ['epochs/~/providers/<name>', 'Stake and validators of a provider, who came and who left, time offline'],
  ]],
];
