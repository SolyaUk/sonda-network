/**
 * Pages, their parts and ready lists that the search over the site knows by their words:
 * [name, what is there, address, more words, picture]. The first group stands in the empty search too.
 */
export const PAGES = [
  ['Overview', 'The network now, a map of the stake', '/', 'home dashboard main start tps slot time epoch', 'overview'],
  ['Validators', 'Every validator, with filters', '/validators', 'list table filter sort nodes operators vote accounts', 'validators'],
  ['Datacenters', 'Hosting providers and their share of stake', '/datacenters', 'providers hosting data centers asn networks isp companies', 'datacenters'],
  ['Where to run a node', 'Places compared', '/where', 'best datacenter location server hosting place start a validator new node choose', 'where'],
  ['History', 'How the stake has moved since May 2024', '/history', 'trends changes over time moves migration 2024 2025 past years by provider country city client', 'history'],
  ['Outages', 'State of the clusters, stops of mainnet', '/outages', 'is solana down status halt halted stopped incident downtime restart', 'outage'],
  ['Endpoints', 'Block engines, BAM, public RPC', '/endpoints', 'rpc uptime entrypoint relayer shred receiver harmonic jito url status', 'endpoints'],
  ['Jito pool', 'Who keeps a place at the next scoring', '/jito-stake-pool', 'jitosol steward stake pool scoring rank place bam commission', 'seats'],
  ['Next upgrades', 'What is coming and who is ready', '/upgrades', 'upgrade feature gate activation simd release agave firedancer version queue roadmap 5.0', 'upgrades'],
  ['Methodology', 'How the numbers are counted', '/methodology', 'sources how data checks limits documentation docs', 'book'],
];

export const TOPICS = [
  ['When the inflation cut starts', 'How much of the stake is ready', '/inflation-cut', 'simd-0550 disinflation inflation rate staking rewards issuance emission apy halving twice as fast'],
  ['Is Solana quantum resistant', 'Readiness for post-quantum signatures', '/post-quantum', 'quantum computer ml-dsa dilithium falcon signature pq resistant safe simd-0759 simd-0772 community cluster'],
  ['Cost of a token account', 'What it locks now and after the next step', '/upgrades#token', 'rent lamports per byte storage account price simd-0437'],
  ['Live card for your website', 'A validator with its figures, one line of code', '/embed', 'embed widget iframe badge html site website snippet share'],
  ['Shared risk of the network', 'Stake in the same place or at the same provider', '/#sr-card', 'decentralization concentration correlated failure'],
  ['Who finalizes blocks', 'Whose votes are in the certificates', '/#votes-section', 'finality certificates alpenglow votes signatures continents'],
  ['Missed votes', 'How many validators miss votes', '/#missed-card', 'voting credits tvc rewards lost'],
  ['Decentralization metrics', 'Nakamoto coefficients, Gini, HHI, Shannon', '/#insights', 'nakamoto coefficient gini hhi herfindahl shannon entropy superminority 33% inequality'],
  ['Map of the stake', 'Countries, cities and networks', '/#geography', 'world geography countries continents'],
  ['DoubleZero', 'Devices, links, multicast', '/#dz-summary-card', 'dz fiber network multicast contributors metro'],
  ['Public RPC nodes', 'Where they run', '/#rpc-summary-card', 'rpc node'],
  ['About SONDA', 'What it is and who makes it', '/#about', 'solya who team contact project open source token'],
  ['Roadmap', 'What is done and what is next', '/#roadmap', 'plans future score next'],
  ['Common outages', 'Validators of one provider offline together', '/history#outages', 'down together provider failure'],
  ['Moves of validators', 'Who changed provider or city', '/history#h-moves-card', 'moved migration left came relocation'],
  ['Every stop of mainnet', 'Since the launch in 2020', '/outages#stops', 'halt outage history list 2020 2021 2022 2023 2024 restart'],
  ['How a restart works', 'After a stop of the network', '/outages#restart', 'cluster restart snapshot supermajority 80%'],
  ['How locations are checked', 'Four databases and pings', '/methodology#locations', 'geolocation geo ip ping city wrong location proof'],
  ['Five checks', 'What a validator has to pass', '/methodology#checks', 'good for the network quality score'],
  ['The order of the list', 'Good for the network first', '/methodology#order', 'ranking sorting rank'],
  ['Shared risk, how it is counted', 'Methodology', '/methodology#shared-risk', 'formula same provider same country'],
  ['Time online, how it is counted', 'Methodology', '/methodology#online', 'uptime downtime delinquent 90 days'],
  ['IBRL and skip rate', 'How performance is measured', '/methodology#performance', 'performance slot time slow blocks leader score increase bandwidth reduce latency'],
  ['Vote rewards and missed votes', 'How they are counted', '/methodology#votes', 'tvc credits alpenglow certificates'],
  ['Record of commission', 'Raises of commission since 2024', '/methodology#commission', 'fee rug raised mev history'],
  ['Stake pools', 'Jito, xSHIN, SOL Strategies, JPool, JagPool', '/methodology#pools', 'shinobi stakewiz performance pools rank score jitosol xshin jagsol marinade blazestake sanctum'],
  ['Post-quantum transactions, how they are counted', 'Methodology', '/methodology#post-quantum', 'ml-dsa ed25519 signature sample blocks'],
  ['Readiness for upgrades, how it is counted', 'Methodology', '/methodology#upgrades', 'feature set version gossip supermajority'],
  ['Open data', 'JSON files behind every page', '/methodology#data', 'api json download files dataset csv export integration'],
  ['Data sources', 'Where the numbers come from', '/#data-sources', 'providers jito stakewiz sfdp trillium dbip ipinfo ibrl'],
];

/** Ready lists: the last value names the filter, so that a list which this cluster does not have is left out. */
export const LISTS = [
  ['Validators without fees', 'Take nothing from rewards and MEV', '/validators?fees=none', '0% commission zero commission free no fee cheap best apy delegate'],
  ['Validators without an outage', 'Not one in the last 90 days', '/validators?outages=none', 'never down uptime reliable online stable'],
  ['Validators that never raised fees', 'As far back as the chain remembers', '/validators?raised=never', 'commission honest rug'],
  ['Validators that pass all checks', 'Votes, time online, slots, fees, a name', '/validators?checks=passed', 'best good quality'],
  ['Validators that lower the shared risk', 'Where stake makes the network safer', '/validators?risk=low', 'decentralize delegate small'],
  ['Superminority', 'Those that hold a third of the stake', '/validators?superminority=true', '33% largest biggest top nakamoto'],
  ['Delinquent validators', 'Do not vote now', '/validators?delinquent=true', 'down offline dead not voting'],
  ['Validators not admitted to vote', 'No ticket or no BLS key for this epoch', '/validators?admitted=no', 'alpenglow ticket 0.8 sol bls key admission'],
  ['Validators on Jito BAM', 'Their blocks are built by BAM nodes', '/validators?bam=true', 'block assembly marketplace'],
  ['Validators on DoubleZero', 'Connected to its network', '/validators?dz=connected', 'dz fiber multicast'],
  ['Validators on Rakurai', 'With its scheduler', '/validators?rakurai=true', 'scheduler client'],
  ['Validators of SFDP', 'Approved by the delegation program', '/validators?sfdp=Approved', 'solana foundation delegation program approved'],
  ['Would lose their Jito place', 'At the next scoring', '/validators?jito=loses', 'jito pool steward risk'],
  ['Largest validators', 'By stake', '/validators?sort=stake-desc', 'biggest top stake whales'],
  ['Validators with the most missed votes', 'Last full epoch', '/validators?sort=missed-desc', 'worst bad voting'],
];
