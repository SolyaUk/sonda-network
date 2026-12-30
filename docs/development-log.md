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
| October 2026 | The Fidelity Center for Applied Technology cites SONDA in "The State of Solana: Network Health and Resilience". |
| October 12, 2026 | Final submission to Crypto World's Fair (pitch and tech demo) and to the Superteam Ukraine track. |
| December 2026 | The site follows mainnet to Alpenglow, opens its history since May 2021, puts first what a validator does for the network, and answers AI assistants (below). |

### Crypto World's Fair, week by week

| Weeks | Shipped | Video |
|---|---|---|
| 1-2 | New validator table and cluster status; datacenters grouped by hosting provider, with a page for every provider | https://youtu.be/rrMwvHKIX8U |
| 3 | Include and exclude filters, performance bands, providers that run Solana infrastructure without validators; Solya moved to Hong Kong and picked its datacenter on SONDA | https://youtu.be/APlhZr4jec0 |
| 4 | Validator age, ranks in four performance pools (Jito, xSHIN, SOL Strategies, JPool), the SOL Strategies location penalty for every provider, DoubleZero on testnet and Alpenglow | https://youtu.be/sVKfJKJGFWU |

During the hackathon: 22 commits with about 7,900 added lines across the two repositories. Built with Claude (Anthropic) as a coding assistant; there is no AI in the data pipeline itself.

### December 2026

Day by day, with pictures: [sonda.network/changelog](https://sonda.network/changelog/).

| Subject | Shipped |
|---|---|
| Alpenglow | Exact missed votes of every validator, whose stake signs the certificates that make blocks final, the thresholds of 20% and 40% |
| Community cluster | Share, size and price of post-quantum transactions (ML-DSA), the same sign on every cluster once it switches |
| Locations | A city is proven by ping, not only looked up; a city and its suburbs count as one place |
| History | Shares of providers, countries and cities [since May 2021](https://sonda.network/history/?days=2021) and of clients since May 2024, every move of a validator, how many validators, providers and cities hold a third of the stake epoch by epoch, and why most of the validators of 2023 are gone |
| Failures | [Switch off a hosting provider, a city, a country or a client](https://sonda.network/what-if/) and see how much of the stake is left and whether Solana goes on |
| Value for the network | Shared risk, 90 days online, record of commission and five checks; the list of validators starts with those who make the network harder to stop |
| Places | [Where to run a node](https://sonda.network/where/): every place with the risk a newcomer would share, how steady it is and what the pools make of it; 18 countries with a page of their own; common outages of providers since December 2024 |
| Running a validator | [What a move changes](https://sonda.network/moving/) for votes, blocks and stake, [how much stake it takes](https://sonda.network/validator-earnings/), what every epoch brought each validator and what its tickets, pools and servers cost, what all of them earn together, and who is still there a year later: measured on every validator since May 2024 |
| Foundation's program | [The rules, checked for each of its validators](https://sonda.network/sfdp/): software by epoch, votes, commission, place, and how the Foundation itself judged each of them: hours without metrics, epochs that its testnet node has passed; a warning at the top of a validator's page when it is close to the 95% of votes |
| Hosting providers | [Hours in which one was left](https://sonda.network/departures/), minute by minute; [what the hosts have announced](https://sonda.network/maintenance/) on their status pages, with a calendar |
| Lost votes | [Pairs of validators that do not hear each other](https://sonda.network/who-hears-whom/): operators call them vote blackholes. Every pair on a map, what it costs, since which epoch and what the log of a node says about it, found from what leaders are paid |
| Joining a cluster | [Snapshots, shred version and start options](https://sonda.network/join/) of the four clusters, checked every ten minutes |
| Outages | [Every stop of mainnet](https://sonda.network/outages) since the launch in 2020 with its length, cause and report, next to the state of the four clusters now, and the stops of the test clusters since April; hours when mainnet ran and many of its blocks were missing; the list is open data too |
| Upgrades | [What comes next](https://sonda.network/upgrades/): how much of the stake is ready for each feature, dates for the program of a calendar, when the inflation cut can start, how far post-quantum signatures are, the place every validator would register on chain |
| Roadmap of Solana | [What is planned for 2027](https://sonda.network/roadmap/): eighteen big changes, how far each one is by the chain and the releases, the dates that their authors named, and how long changes took before |
| Endpoints | [Block engines, BAM nodes, entrypoints and public RPC](https://sonda.network/endpoints): what answers now and how it was day by day, by service or by region |
| Epoch by epoch | Stake, missed vote rewards and fees of every mainnet validator since May 2024, next to the validator in the middle |
| Stakers | [What really reaches them](https://sonda.network/staking-rewards/) from every validator, raises of the commission before they count, and [up to four validators side by side](https://sonda.network/compare/) |
| Pools | Outlook for the Jito pool: who would keep a place at the next scoring and why; JagPool as the fifth pool, with what its stake is made of; [xSHIN](https://sonda.network/xshin/), [SOL Strategies](https://sonda.network/sol-strategies/) and [JPool](https://sonda.network/jpool/) by their own rules: who has a place and what it takes |
| Map and ranges | The stake on a map of the world, with a closer view of every continent, and [week by week since May 2024](https://sonda.network/map/); continents, cities and ranges of stake, shared risk, commissions, age and missed votes as filters of the list |
| Following | A star on every validator; the homepage then says what has changed with yours since the last visit: outages, fees, places in pools, location, stake. The list stays in the browser, a link takes it to another device |
| A spare server | [What it is really for](https://sonda.network/spare-server/): 9,247 updates watched minute by minute, what failures did to validators with and without a second server, and on the page of each one where both of its servers stand |
| Alerts | [A Telegram channel for the network, a feed for every validator, calendars](https://sonda.network/alerts/): what comes where, and the last messages of each |
| Unstaking | [When SOL that is unstaked now is free](https://sonda.network/unstake/), on the clock of the reader, with the next ten epochs; the strip at the top of every page says when the epoch ends |
| Homepage | How few it takes to stop Solana, what the nodes are, what they run and what they are connected to: rings over lists, the same on every cluster |
| Income of a validator | Any days, months or years on its card, with a table for a spreadsheet and a picture of the same days |
| Best days | [What blocks brought all validators a day](https://sonda.network/best-days/) since May 2024, with what happened on thirteen days that stood out and the source of each |
| Week and year | [What happened this week](https://sonda.network/week/), with every finished week since April, and [the year 2026](https://sonda.network/solana-validators-2026/) |
| Method | [Methodology](https://sonda.network/methodology): how every figure is made and what it cannot tell |
| Reading | Both themes keep the contrast of WCAG AA, controls and pictures have names for screen readers, and nothing is cut off on screens from 320 to 1920 pixels wide; every card fits the screen of a laptop, a list begins with the rows that matter |
| Speed | The first figures come in about half the time: a page asks for its data at once, keeps it for a minute and then loads only what is new; fonts are served with the site; on a phone a tap on a filter is answered more than twice as fast; a page with sentences loads only its own, which cut its scripts by 40%; every page is checked in the engines of Chrome and of Safari |
| Live cards | [Charts of SONDA](https://sonda.network/embed/#charts) stand live in articles and on other sites with one line of code; a validator can put a [small card](https://sonda.network/embed/validator/?id=HwcVgFSgmfeeF7zGFUBLoVA8Hpx8rtwyfCrJ1npBaSVC) with its checks, time online and shared risk on its own site: they update themselves, keep nothing in the browser and count nobody |
| Open data | [Every file with examples](https://sonda.network/data/): the current state, the history as CSV tables that open in a spreadsheet, and every page with numbers as JSON, CSV and Markdown |
| AI assistants | [An MCP server](https://sonda.network/mcp/): an assistant finds validators, compares places and explains outages out of the same live figures; [openapi.json](https://sonda.network/openapi.json) describes the files |
| Finding | One search over validators, providers, cities, outages and pages; a menu sorted by what a visitor came for; at the end of every page three others to read next |
| Privacy | [What is counted and what is not](https://sonda.network/privacy/): no accounts, no cookies, no ads |
| Links | Every page has a picture of its own in posts and chats, and a link to a validator or a provider shows its name and figures there; [llms.txt](https://sonda.network/llms.txt) describes pages and data files for AI assistants; numbers on the homepage open the validators behind them |

## Roadmap

From the roadmap on [sonda.network](https://sonda.network/#about):

- **First scripts, done (2023 - March 2026).** Written to choose a datacenter for the Solya validator by the results of validators that already run there. They grew into a pipeline that checks the location of every node.
- **The site, done (April - May 2026).** sonda.network opens with four clusters: decentralization metrics and the state of the services that validators depend on.
- **Every validator and datacenter, done (May - December 2026).** Lists with filters and a page for every validator and every provider: shared risk, votes and finality, missed votes, what a validator earns and what reaches its stakers, countries, the methodology, a list of validators to follow, alerts.
- **History, in progress (since December 2026).** Where the stake was since May 2021, moves of validators, outages, and the results of every validator and provider by epoch.
- **Open data, in progress (since December 2026).** Done: files with examples, CSV tables since May 2021, a calendar, the MCP server, [a public API](https://sonda.network/api/), cards and charts for other sites. Next: credits for tools built on SONDA.
- **Validator Score and Datacenter Score, vision.** One score for a validator and one for a datacenter, with public weights, so that anyone can repeat the count. On top of them ratings and a stake pool that delegates by the score. More languages.
