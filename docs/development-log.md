# SONDA: development log

SONDA shows where the Solana network runs, and how well: validators, RPC nodes and the datacenters behind them, on all four Solana clusters. Live at [sonda.network](https://sonda.network), open source and free.

- Pitch (2 min): https://youtu.be/EjsoDe2cKYA
- Tech demo (3 min): https://youtu.be/WpjFsaGEFj4
- Colosseum Crypto World's Fair project: https://colosseum.com/arena/projects/sonda-1
- Code: this repository (site) and [SolyaUk/sonda](https://github.com/SolyaUk/sonda) (data pipeline)

## How SONDA developed

| When | What happened |
|---|---|
| 2023 | First private scripts to compare datacenters, written while looking for a better home for the Solya validator. Public tools showed how many validators sit in a datacenter, but not how well they do there. |
| April-May 2026 | sonda.network launched on four Solana clusters, with network snapshots running continuously since April 25, 2026. SONDA entered the Colosseum Frontier hackathon. |
| Autumn 2026 | SONDA went through Solana Startup Terminal 2.0 by Superteam Ukraine and was pitched at a program checkpoint. |
| September 14 - October 12, 2026 | Colosseum Crypto World's Fair: four weeks of releases, all live on sonda.network (below). |
| October 12, 2026 | Final submission to Crypto World's Fair (pitch and tech demo) and to the Superteam Ukraine track. |
| December 2026 | The site follows mainnet to Alpenglow, opens its history and puts first what a validator does for the network (below). |

### Crypto World's Fair, week by week

| Weeks | Shipped | Video |
|---|---|---|
| 1-2 | New validator table and cluster status; datacenters grouped by hosting provider, with a page for every provider | https://youtu.be/rrMwvHKIX8U |
| 3 | Include and exclude filters, performance bands, providers that run Solana infrastructure without validators; Solya moved to Hong Kong and picked its datacenter on SONDA | https://youtu.be/APlhZr4jec0 |
| 4 | Validator age, ranks in four performance pools (Jito, xSHIN, SOL Strategies, JPool), the SOL Strategies location penalty for every provider, DoubleZero on testnet and Alpenglow | https://youtu.be/sVKfJKJGFWU |

During the hackathon: 22 commits with about 7,900 added lines across the two repositories. Built with Claude (Anthropic) as a coding assistant; there is no AI in the data pipeline itself.

### December 2026

| Subject | Shipped |
|---|---|
| Alpenglow | Exact missed votes of every validator, whose stake signs the certificates that make blocks final, the thresholds of 20% and 40% |
| Community cluster | Share, size and price of post-quantum transactions (ML-DSA), the same sign on every cluster once it switches |
| Locations | A city is proven by ping, not only looked up; a city and its suburbs count as one place |
| History | Shares of providers, countries, cities and clients since April 2026, every move of a validator, and its path before that from archives that go back to 2021 |
| Value for the network | Shared risk, 90 days online, record of commission and five checks; the list of validators starts with those who make the network harder to stop |
| Places | "Where to run a node": every place with the risk a newcomer would share, how steady it is and what the pools make of it; common outages of providers |
| Outages | [Every stop of mainnet](https://sonda.network/outages) since the launch in 2020 with its length, cause and report, next to the state of the four clusters now, and the stops of the test clusters since April; the list is open data too |
| Endpoints | [Block engines, BAM nodes, entrypoints and public RPC](https://sonda.network/endpoints): what answers now and how it was day by day, by service or by region |
| Epoch by epoch | Stake, missed vote rewards and fees of every mainnet validator since May 2024, next to the validator in the middle |
| Pools | Outlook for the Jito pool: who would keep a place at the next scoring and why; JagPool as the fifth pool, with what its stake is made of |
| Map and ranges | The stake on a map of the world, with a closer view of every continent; continents, cities and ranges of stake, shared risk, commissions, age and missed votes as filters of the list |
| Method | [Methodology](https://sonda.network/methodology): how every figure is made and what it cannot tell |
| Reading | Both themes keep the contrast of WCAG AA, controls and pictures have names for screen readers, and nothing is cut off on screens from 320 to 1920 pixels wide |
| Speed | The first figures come in about half the time: a page asks for its data at once, keeps it for a minute and then loads only what is new; fonts are served with the site; on a phone a tap on a filter is answered more than twice as fast |
| Live card | A validator can put a [small card](https://sonda.network/embed/validator/?id=HwcVgFSgmfeeF7zGFUBLoVA8Hpx8rtwyfCrJ1npBaSVC) with its checks, time online and shared risk on its own site: it updates itself, keeps nothing in the browser and counts nobody |
| Links | Every page has a picture of its own in posts and chats, and a link to a validator or a provider shows its name and figures there; [llms.txt](https://sonda.network/llms.txt) describes pages and data files for AI assistants; numbers on the homepage open the validators behind them |

## Roadmap

From the roadmap on [sonda.network](https://sonda.network/#about):

- **Phase 0, done (2023 - March 2026).** Backend pipeline: validator analyzer with multi-source geolocation cross-checks, data distribution on Cloudflare R2, automated snapshots, Telegram bot for live network events.
- **Phase 1, done (April - May 2026).** sonda.network launched on four clusters.
- **Phase 2, in progress (since May 2026).** Per-page deep dives. Done: validators table with include and exclude filters, validator profiles, validator age, performance pool ranks, datacenters by provider, cluster status and chain vitals, votes and finality, value for the network, methodology, a map with regions and ranges. Next: validator profile redesign.
- **Phase 3, in progress (since December 2026).** Historical analytics. Done: location history since 2021, trends of decentralization, common outages and steady places, every stop of mainnet since 2020 and of the test clusters since April, a validator epoch by epoch since May 2024, public endpoints day by day. Next: the same charts for datacenters.
- **Phase 4, planned.** Open data and discoverability: public API, JSON exports, attribution program for downstream tools, provider and location pages built for search engines and AI assistants.
- **Phase 5, vision.** Validator Score and Datacenter Score, ratings built on them, custom alerts, watchlists, internationalization, more embeddable widgets (the first one, a live card of a validator, is out).
