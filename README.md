# sonda.network

[![SONDA, Solana validator network analytics](public/og/home.jpg)](https://sonda.network)

Public dashboard for **SONDA**, the Solana Observatory for Network Decentralization Analysis.

Analytics of the Solana validator network for mainnet, testnet, devnet and the community cluster.

Live at **[sonda.network](https://sonda.network)**.

## What this is

SONDA maps the Solana network: where validators run, who hosts them, how concentrated stake is by country, city and network provider, how validators perform, and how live infrastructure (DoubleZero, Jito BAM, Solana RPC, Harmonic) is doing.

It is built around questions that an operator has to answer: where to run a node, which places are steady, what a move would change, which pools would delegate there. The list of validators starts with those that make the network harder to stop, the largest ones do not come first. The [methodology](https://sonda.network/methodology) says how the numbers are counted. An overall score for validators and datacenters, with public weights, is on the [roadmap](https://sonda.network/#about).

The data is collected and cross-checked by an independent backend (four geolocation sources and pings that prove a city, Solana RPC, DoubleZero, Jito, SFDP and the other sources listed in the site footer), then published as JSON to [data.sonda.network](https://data.sonda.network). This repository is the public dashboard that reads that data.

Built by [Solya validator](https://solya.studio).

Cited in [The State of Solana: Network Health and Resilience](https://www.fcatalyst.com/trends-and-signals/the-state-of-solana-network-health-and-resilience) by the Fidelity Center for Applied Technology, October 2026.

## What it looks like

Drawn by the Share buttons of the site on 25 December 2026; the live figures are at [sonda.network](https://sonda.network).

| | |
|---|---|
| ![Map: half of all Solana stake sits within 360 km of Frankfurt am Main](docs/pictures/map.jpg) | ![Card of the Solya validator: shared risk, time online, record of commission, five checks](docs/pictures/validator.jpg) |
| ![Where to run a Solana node: places compared by shared risk, time offline and location score](docs/pictures/places.jpg) | ![Days that Solana mainnet ran before each of its stops since 2020](docs/pictures/outages.jpg) |
| ![Of the 789 validators that ran on 1 January 2026, 264 are still where they were](docs/pictures/year.jpg) | ![Shared risk of Solana stake since May 2024: how much of it stands at the same provider or in the same country](docs/pictures/shared-risk.jpg) |

## Audience

- Validator operators checking their own standing, choosing a datacenter or comparing providers
- Stake pool operators and delegation programs doing due diligence
- Researchers, journalists and developers in the Solana ecosystem

## Pages

- `/` overview: chain vitals, what stands out now, live infrastructure, software and connections of validators, the shared risk of the network, votes and finality (whose stake signs the certificates that make blocks final, by continent, country, provider and city; how many validators miss votes), decentralization metrics with the finality thresholds of Alpenglow (20% and 40% of stake), geographic distribution with a map of the stake and the change in 30 days, roadmap. Someone who follows validators (the star next to a name) sees here how they are doing and what has changed since the last visit. On the community cluster also the share and size of post-quantum transactions
- `/validators` every vote account with stake, ordered by what it does for the network (five checks, shared risk, time online); filters with include and exclude, a map to pick continents and cities, ranges of stake, shared risk, commissions, age and missed votes, sorting, live refresh; on mainnet also ranks in five stake pools (Jito, xSHIN, SOL Strategies, JPool, JagPool) and who would lose a place at the next scoring of the Jito pool
- `/validator?id=<vote account>` validator profile: what it does for the network, the places it has been in (on mainnet from archives back to 2021), location, infrastructure, performance, missed votes and breaks in voting, pool ranks, the outlook for the Jito pool, stake, missed vote rewards and fees epoch by epoch since May 2024, its two servers, what it earned and paid in any stretch of days
- `/datacenters` network providers with locations, hosted validators, infrastructure, performance, places in the pools and the change of their share of stake in 30 days
- `/datacenter?provider=<slug>` one provider: its stake and validators since May 2024, who came and who left month by month, time offline next to the network, common outages, what it has announced on its status page, how the pools see it city by city, cities, networks, validators
- `/where` places for a node, a provider in a city, compared: shared risk of a newcomer, time offline in 90 days, common outages, location scores of the pools
- `/history` shares of stake by provider, country, city and client, on mainnet since May 2024, by provider and country since May 2021; how many validators there are and how much the largest places hold; the shared risk and what moved it, every move of a validator since April 2026, common outages
- `/decentralization` how decentralized Solana is: who holds a third of the stake, by which parts of the world it lies, the number of validators, what a failure of the largest would do, where the middle of the stake is; `/clients` which software runs it, by stake and by validators. Both since May 2024, every epoch in `/decentralization.csv` and `/clients.csv`
- `/in/<place>` the validators of one country or of a city that is counted like one (`/in/germany`, `/in/hong-kong`): their stake, cities and hosts, the share since May 2024, which places there are steady; the list of these pages is `src/data/places.js`
- `/outages` the state of the four clusters now, every stop of mainnet since 2020 with its length, cause and report, stops of the test clusters since April, the times when mainnet ran and many of its blocks were missing, how close it has come to a stop day by day; the list is open data, `/outages.json`
- `/endpoints` block engines, BAM nodes, entrypoints and public RPC: what answers now and how it was in 90 days, by service or by region
- `/join` what a new node needs to join a cluster today: shred version, entrypoints, who gives a snapshot and how old it is, ready options for Agave and Firedancer, what became of the validators that the documentation names
- `/sfdp` the rules of the Solana Foundation Delegation Program checked for each of its validators: find one and see every rule that can be seen from outside, who has to update before which epoch, how many do not meet a rule now, and how the Foundation itself judged the last ten epochs: metrics, votes, testnet, stake. One that passes gets a picture for a post. A validator of the program whose votes are below 95% of the cluster median or close to it, in the last epoch or in the one that runs now, sees it at the top of its own page; while it is offline, the minutes that are left
- `/jito-stake-pool` the next scoring of the Jito stake pool: find a validator and see whether it keeps its place, what to change and by when, when its stake goes, what the last place costs (mainnet)
- `/xshin`, `/sol-strategies`, `/jpool` three more stake pools by their own rules: who has a place, the score of the last one, what a place on the map costs, the answer for one validator (mainnet)
- `/jagpool` the validators of JagPool in Asia-Pacific and Latin America: rank, stake from the pool and what it is made of, proven place (mainnet)
- `/compare` up to four validators side by side: what reaches their stakers, votes, shared risk, next to the validator in the middle; `?ids=` keeps the choice in the address, and the preview of such a link names them
- `/staking-rewards` what stakers really got: how much of the possible reward of the last 30 epochs each validator passed on, a calculator for an amount and a validator
- `/zero-commission` validators that take nothing from their stakers, neither of the rewards nor of MEV: what all validators take as a ring, those that never raised a fee and had no outage in 90 days, and the others, each with its place, what it paid, its missed votes and the stake that goes dark together with it
- `/unstake` when SOL that is unstaked now is free, on the clock of the reader: this epoch as a ring, what happens to stake that is taken out, added or moved, the next epochs, how long every epoch took and how much stake left at the end of it since May 2024, next to the limit of the stake program, and what moved in and out month by month
- `/moving` whether it matters where a validator runs: vote rewards, blocks and stake after every move since May 2024, next to peers, and what followed another commission or an outage
- `/map` the map of validators week by week since May 2024: cities by share of stake or by number of validators, a line of time over the shares of continents that plays by itself, the largest changes of a city, a list of cities; an address keeps the week and the part of the world
- `/what-if` switch off hosting providers, cities, countries or client software on a map and see how much of the stake is left, whether finality gets slower or stops, and the fewest of each kind that would stop it; how close mainnet has come, day by day since May 2026; an address keeps what is off
- `/changelog` what is new, month by month since March 2026, with the site as it was in each of them, also as a feed (`/changelog.xml`); the list is `src/data/news.js`
- `/maintenance` what hosting providers have announced on their status pages: the days ahead on one axis with the hour, the city and how many validators stand there, a calendar for each provider, how many common outages were announced work, and what became of the last notices
- `/spare-server` what a second server is for: how long updates take a validator offline, how many go over a spare, and how long validators with and without one were offline when something failed
- `/alerts` what SONDA tells by itself: the Telegram channel, a feed for every validator, calendars, and which message comes where
- `/departures` hours in which many validators left one hosting provider at once: how many and with how much stake, minute by minute, where they went, whether the network felt it
- `/validator-earnings` how much stake a validator needs: what an epoch brings next to the ticket that it costs, with a calculator and a look-up
- `/best-days` what the blocks brought all validators for a day since January 2024: a chart with a pin for each day that stood out, what happened then and its source, then and now, month by month
- `/week` what changed on mainnet in the last seven days: who came, left, moved or raised the commission, where the stake went and how much of it moved in and out. `/week/2026-W51/` is a finished week: the same page, the function in `functions/week/` gives it its words, title and address
- `/solana-validators-2026` the year of mainnet in figures: who stayed, moved, stopped and came, where the stake went, clients, releases and outages. Drawn when the site is built from `src/data/year-2026.json`, which `node tools/year.mjs 2026` makes from the public files. At its top a film of one minute, `public/film/year-2026.*`, named in `src/data/films.js`
- `/missed-votes` votes that validators missed in this epoch and in the last one: how many missed none, a look at any validator with its breaks in voting, who has less than the 95% that the Foundation's program asks for
- `/who-hears-whom` pairs of validators that do not hear each other: the map, the hosts, every pair with the votes that were lost, a look at any validator and what its operator should check
- `/upgrades` what comes next on mainnet: the queue of features in plain words, how much of the stake is ready for each, which versions they need, the next release and how fast the last ones were taken; `/inflation-cut` and `/post-quantum` are pages of their own for the two that people ask about most
- `/roadmap` what is planned for Solana in 2027: eighteen big changes at the station that each has reached, from an announcement to mainnet, the dates that their authors named, and how long changes took from the proposal to mainnet. The list is `src/data/roadmap.js`, written by hand from its sources; how far each one is comes from the data
- `/validator-location` for SIMD-0674, by which validators will write their location on chain: the place of every validator, what proves it and the three numbers it would register; what a false place looks like from outside
- `/data` the open data: every public file and table, with examples; the lists are in `src/data/files.js`
- `/api/` the public API: sixteen questions by a plain GET, for example `/api/find-validators?country=Japan&limit=5`, and for people a page with a form for each
- `/mcp` SONDA for AI assistants: a server of the Model Context Protocol for programs, and for people the page about it; `/openapi.json` describes the public files
- `/methodology` how the numbers are counted: sources, checks and limits
- `/privacy` what is counted about a visitor and what stays in the browser
- `/embed` live data for another site: the card of a validator (`/embed/validator?id=<vote account>`) and the charts of SONDA; look at it, copy one line. A chart is the card of a page alone: `/frame/<page>/?card=<id>`, the same file through `public/_redirects`, with no storage and no count of the visit

Cards with a Share button turn into a picture for a post: the map of the stake, the shared risk, who finalizes blocks, places for a node, a provider, the outages, four cards of a validator.

Every page works on four clusters: `mainnet-beta`, `testnet`, `devnet`, `alpenglow-community`. All four run the Alpenglow consensus; the community cluster tests protocol changes before testnet gets them, since December 2026 post-quantum transaction signatures.

## Stack

- [Astro 6](https://astro.build/), static shell with client-side rendering from JSON
- [Tailwind CSS v4](https://tailwindcss.com/) via `@tailwindcss/vite`
- Cloudflare Pages, auto-deploy from this repository; `public/_headers` sets what a browser may keep
- Cloudflare Pages Functions for the addresses in `public/_routes.json`; the rest of the site stays static. They write words and numbers into the HTML before it leaves the server, the same for people, for search engines and for programs that draw previews of links: a few sentences, answers, a table with the time of the data. The same words go out as `/<page>.md`, `.json` and `.csv` (`/overview.md`, `/validators.csv`). Without data everybody gets the static page. `/sitemap-live.xml` names the pages of all validators and providers for search engines
- Fonts Inter, Space Grotesk and JetBrains Mono (SIL Open Font License) from [Fontsource](https://fontsource.org/), served with the site; `src/fonts` holds the letters of Inter that names of cities need, cut out of its large file
- Data fetched in the browser from Cloudflare R2 (`data.sonda.network`)

## Local development

Requires Node 22.12 or newer.

```bash
npm install
npm run dev
```

Dev server runs at `http://localhost:4321`. Data is fetched live from `data.sonda.network`, so the dashboard works locally the same way as in production.

```bash
npm run build      # static output in dist/
npm run preview    # preview the built site locally
```

## Project layout

```
src/
  components/   Header, StatusStrip, ClusterBanner, Footer; Words, the places in a page that a function fills
  layouts/      BaseLayout: document shell, theme init, shared UI init; only="mainnet" for a page about mainnet, only="all" for one that is the same for every cluster: it keeps the look of mainnet, and the cluster that a visitor has chosen stays as it was
  pages/        index, validators, validator, compare, datacenters, datacenter, where, in/<country>, map, join, history, week, solana-validators-2026, departures, moving,
                outages, maintenance, what-if, endpoints, clients, decentralization, upgrades, roadmap, inflation-cut, post-quantum, validator-location, sfdp, jito-stake-pool, xshin,
                sol-strategies, jpool, jagpool, staking-rewards, zero-commission, unstake, validator-earnings, best-days, missed-votes, who-hears-whom, spare-server, alerts, methodology, data, api, mcp, changelog,
                privacy, 404;
                embed shows how to put the card of a validator on another site, embed/validator is the card
  data/         mainnet-outages.js: every stop of mainnet since 2020, kept by hand; a new one goes on top
                topics.js: pages, their parts and ready lists by the words people look for them with
  lib/
    data.js             cluster bootstrap, records, validator filtering and sorting
    load.js             reads data files: the copy of the browser first, then only what is new
    validator-table.js  shared validators table and mobile cards
    providers.js        provider aggregation for the datacenter pages
    sort-menu.js        sort menu
    filter-tiles.js     the filters of a list as tiles that open one at a time
    group-facts.js, group-places.js   figures and places of a group of validators, a provider for example
    network-value.js    the order of the list, five checks, shared risk, time online, record of commission
    network-card.js     profile card "What it does for the network"
    among.js            six figures of a validator, each among all the others
    works-card.js       its blocks and votes: IBRL, missed slots, missed votes, breaks in voting
    ticket.js           paid epochs of voting: how much of the ticket for votes is left
    shared-risk.js      shared risk of the network: its line and what moved it
    history.js          trends and moves of a cluster; line-chart.js draws them, moves-list.js lists moves
    provider-history.js, validator-history.js   history of one provider, every place of one validator
    validator-epochs.js stake, missed vote rewards and fees of a validator epoch by epoch (mainnet)
    outages.js          common outages and how steady places are
    stops.js            stops of mainnet in numbers, and their picture (/outages); stops of the test clusters
    endpoints.js        public endpoints now and day by day (/endpoints)
    pools.js            performance pool ranks: status, chips, tooltips, filter and sort helpers (mainnet)
    pools-picture.js    the ranks of a validator in the pools, as a picture
    provider-pools.js   what the pools make of a place
    jito-outlook.js     who would keep a place at the next scoring of the Jito pool, and why
    sfdp.js             the rules of the Foundation's program and how each is checked (/sfdp)
    jito.js             the same for the whole pool, with what has to change (/jito-stake-pool)
    pool-pages.js       three more pools, from their small files or from the records: ranks, places, middles; pool-page.js draws
                        the page, pool-reasons.js has the words of a pool for a place refused
    compare.js          what validators are compared by, the best figure of a row, the validator in the middle (/compare)
    rewards.js          what validators passed on to stakers: groups of them, where the reward of one went (/staking-rewards)
    zero-commission.js  who takes nothing, in which order, and a row of the tables (/zero-commission)
    epochs.js           when this epoch ends, when the next ones begin, how long the past ones took (/unstake)
    stake-flow.js       how much stake moves in and out at the end of an epoch (epochs/mainnet-beta/stake_flow.json); stake-flow-card.js draws the two bars
    income.js           what every epoch brought one validator and what it paid; costs.js has its servers and their prices
                        (data/server-prices.js), column-chart.js draws the epochs
    all-earnings.js     what all validators earn together, and what their blocks brought since January 2024 (/validator-earnings)
    best-days.js        the days on which blocks brought the most, and what happened then (/best-days; the events: data/best-days.js)
    one-screen.js       how much height a card leaves for its charts, so that all of it is seen at one look
    second-server.js    the two servers of a validator: where both stand, which one it runs on, what they have in common
    updates.js, last-updates.js   how validators take new releases, over a spare server or in place (/spare-server)
    what-if.js          what goes silent when a host, a city, a country or a client fails (/what-if)
    closest.js, closest-view.js   how close mainnet has come to a stop, day by day
    pairs.js, unheard.js   pairs of validators that do not hear each other, and who does not hear one of them (/who-hears-whom)
    todo.js             what the operator of a validator should know today, the first thing on its page
    notices.js, maintenance.js   what hosting providers say on their status pages, and the work they have announced (/maintenance);
                        standing.js the logos of those who stand there
    departures.js, departures-view.js   hours in which a hosting provider was left by many at once (/departures)
    map-weeks.js        the map of validators week by week (/map)
    pace.js             what it costs that validators do not stand in one place, timed on the chain
    jagpool.js          JagPool: its validators and groups (/jagpool)
    ecef.js             the place of a validator as SIMD-0674 writes it into a vote account (/validator-location)
    ibrl.js             the block production score of Jito, before and after Alpenglow
    signatures.js       what transactions are signed with, and the marks for it
    outage-files.js     every outage of mainnet as CSV and as text
    decentralization.js, clients.js   parts of the world, the middle of the stake, whose code a client goes back to (/decentralization, /clients)
    middle-map.js       the way of the middle of the stake on the map
    stack-chart.js      shares of a whole over time as bands that lie on one another
    past-lines.js       lines of every epoch out of past.json and trends.json, for the page and for the function
    upgrades.js         the next features in plain words, who is ready, versions, the rate of inflation; upgrades-view.js draws them,
                        upgrade-strip.js is the line on the page of a validator
    roadmap.js          how far the changes planned for 2027 are, and how long the ones before them took (/roadmap; the list: data/roadmap.js,
                        the days of the proposals: data/simd-dates.js, written by tools/simd-dates.mjs from the repository of proposals)
    suggest.js          suggestions of a search field: arrows, Enter, roles for screen readers
    card-picker.js      a search field over the validators of mainnet, by the small list cards.json
    search.js           search over the whole site, opened from the header, by / or Ctrl+K
    share.js            draws a card as a picture and opens a post with it
    embed.js            "Embed" in the Share dialog: the live card of a validator and its code
    frame.js            the same for the cards of data/frames.js: one card of a page alone in an <iframe>, the height it needs, the code
                        (tools/previews/frames.py takes their pictures for /embed)
    cards.js            rows of cards.json and how their figures read in previews and in the live card
    names.js            the few names that are not shown, with the key of the node instead
    follow.js           validators that a visitor follows: the star, the list kept in localStorage, what each was like at the last visit
    following.js        "You follow" on the homepage: how they are doing and what has changed since
    places-table.js     what is known about every place, for /where and for the picture of a provider
    sources.js          outside sources that have gone quiet, logos that do not load
    votes.js            missed votes, share in finality certificates, breaks in voting
    home-votes.js       homepage section on votes and finality
    home-facts.js       the sentences under the vitals: what stands out now
    post-quantum.js     post-quantum transactions of the community cluster, a card of the homepage and of /post-quantum
    clusters.js         cluster keys, the names people see, which pages show the chosen cluster
    keep-cluster.js     links from a page about mainnet lead to mainnet
    status.js           LIVE, DELAYED, DEGRADED or HALTED, and why
    filters.js          filters without data on the selected cluster, empty results
    ranges.js           ranges of the validators list: sliders with bars, the address, the words
    result-pill.js      what a filter has left, said where it was pressed
    world-map.js        map of the world with a circle per city; world-dots.js and world-dots-fine.js are the land (Natural Earth, public domain)
    icons.js, continent-mark.js   line icons, and the shapes of the continents
    ui.js               copy buttons, toasts, sticky offset, filter helpers, HTML escaping
    charts.js           donut chart, identicons
    tooltip.js          tooltip engine
    refresh.js          in-place auto refresh
    anchors.js          links to a place inside a page that scripts fill
    since.js            parts of a page that wait for figures the data does not carry yet
    shape.js            lists are drawn as a table or as cards, whichever is seen
    formatters.js       number formatting, client palette, rating thresholds
    plain.js            numbers and dates in English without the slow functions of the browser
    words/<page>.js     what a page says: sentences with the answer, questions people ask, a table; only strings and numbers. A page takes
                        its own module alone, base.js has what they share
    words.js            the words of all pages together, for the functions
    words-html.js       the same as HTML, Markdown, CSV and JSON
    words-page.js       the function that writes them into the pages and answers /<page>.md, .json and .csv;
                        data/past-months.json, past-lines.json and past-2021.json (tools/past-months.mjs) are what it knows of the time before our own snapshots
    api.js              the public API: the tools of mcp.js by a plain GET (functions/api/[tool].js)
    mcp.js              the MCP server: sixteen tools that read the public files; node tools/mcp-check.mjs <address> checks it
    link-preview.js     the function of the pages of one validator and one provider, and the sitemap of these pages
    countries.js        names of countries, also inside a sentence
    join.js             how to join a cluster: the lines of a start script, whose snapshots to take (/join)
    year.js             a year of mainnet in sentences, cards and rows, from data/year-<year>.json (tools/year.mjs)
    structured.js       schema.org: the way to a page and its open data
    week.js             a week of mainnet: its dates, lists and rows (epochs/mainnet-beta/week.json, weeks/)
    events.js, timeline.js   what has happened to one validator, one line for each event, and its feed
    commission-ahead.js a commission that is changed and not paid yet
    earnings.js         what an epoch brings to a validator next to its ticket
    decisions.js        what followed a move, another commission or an outage (after_move.json, what_followed.json, block_income.json)
    survival.js         who still votes after half a year and a year, by stake and by place
    calendar.js         dates of releases, new rules and scorings, and the calendars that keep them
    endpoint-rows.js, place-limits.js   what the pages and their words count the same way
    place-proof.js      how the place of a validator is known, in one sentence
  styles/       global.css and cards.css for every page, the rest by page or component
functions/      the addresses for which src/lib/words-page.js and link-preview.js answer
public/og/      pictures of links in posts and chats
public/llms.txt pages, data files and their main fields, for AI assistants
tools/previews/ draws them from the parts of the site: python3 tools/previews/make.py
```

## Data

The dashboard reads three files per cluster from `data.sonda.network/current/{cluster}/`:

- `network_summary.json`: aggregated metrics (decentralization, distributions, chain vitals, votes and finality, BAM, DoubleZero)
- `validators.json`: one record per validator
- `infrastructure.json`: DoubleZero devices, Jito, Harmonic and Solana endpoints

`current/mainnet-beta/jito.json` has the next scoring of the Jito pool for every validator at once, `current/mainnet-beta/sfdp.json` the rules of the Foundation's program and who meets them. The files that change once per epoch are in `data.sonda.network/epochs/{cluster}/`:

- `trends.json`: shares of stake, concentration and shared risk per epoch
- `past.json`: the same for mainnet from May 2024 to our first own snapshot in April 2026, found from the addresses that the chain keeps; `past_2021.json`: from May 2021 to May 2024, out of public records of the Solana Foundation and Marinade Finance
- `past_voted.json`: in which epochs every validator voted, from May 2024 to April 2026
- `providers/<slug>.json` and `providers/axis.json`: one provider epoch by epoch, and the whole network to compare with
- `moves.json`: where every validator was and when it moved
- `record.json`: outages and changes of commission of every validator
- `outages.json`: validators of one provider that went offline together, and how steady every place is; `past_outages.json`: the same on mainnet from December 2024 to May 2026, found from vote credits
- `halts.json`: times when the whole cluster made no blocks, and the largest share of the stake that was offline at one time, day by day
- `endpoints.json`: availability and breaks of every public endpoint, day by day
- `series/<vote account>.json` and `series/axis.json`: stake, performance and commissions of a validator for up to 512 epochs, dates and medians (mainnet)
- `index.json`: the full snapshots that are kept, one per epoch, with checksums

`datasets/*.csv` is the history as tables for spreadsheets and pandas; `datasets/index.json` says what every column means, and `src/data/datasets.json` keeps a copy of it for the page `/data` (`src/lib/tables.js`).

`cards.json` (all validators in short rows) gives the words for previews of links and the figures of the live card. `rpc.json` (RPC nodes) is published next to them and is not used by the dashboard yet. The files are produced by the backend in [SolyaUk/sonda](https://github.com/SolyaUk/sonda).

## Cluster switching

The selected cluster is stored in `localStorage` under `sonda-cluster` (default `mainnet-beta`) and mirrored in the `?cluster=` query parameter, so links can be shared. The `<html data-cluster>` attribute drives the `--cluster-accent` CSS variable that tints the interface per cluster.

| Cluster | Accent |
|---|---|
| mainnet-beta | blue |
| testnet | magenta |
| devnet | amber |
| alpenglow-community (shown as "community") | rose |

## Theming

The theme follows the system until it is switched in the header; the choice is stored in `localStorage` under `sonda-theme`. An inline init script in the document head prevents a flash on load. Texts keep a contrast of at least 4.5 in both themes: use the tokens of `global.css` (`--accent-ink`, `--on-accent` and the class `.ink` for a colour of a chart as text) instead of new colours.

## Roadmap

| Step | Status | What |
|---|---|---|
| First scripts | Done, 2023 to March 2026 | Compared datacenters by how validators do there; grew into a pipeline that checks where every node runs |
| The site | Done, April to May 2026 | Four clusters: how decentralized each of them is and how the services around are doing |
| Every validator and datacenter | Done, May to December 2026 | Lists with filters, a page for each of them, ranks in five stake pools, missed votes and finality, shared risk, a map, the methodology, alerts, a live card for other sites |
| History | In progress, since December 2026 | Where the stake was since May 2021, week by week on a map too; moves, outages, announced work of hosting providers, places for a node compared, every validator and provider epoch by epoch, how to join a cluster, what happens when a host fails |
| Open data | In progress, since December 2026 | Every file with examples, tables since May 2021, a calendar, the numbers of every page as Markdown, JSON and CSV, a server for AI assistants, a public API, cards and charts for other sites. Next: credits for tools built on SONDA |
| Validator Score and Datacenter Score | Vision | One score for a validator and one for a datacenter, with public weights; ratings and a stake pool that delegates by the score; more languages |

## Links

- Dashboard: [sonda.network](https://sonda.network)
- Live data: [data.sonda.network](https://data.sonda.network)
- X: [@SondaNetwork](https://x.com/SondaNetwork)
- Telegram channel with live network events: [t.me/sonda_network_events](https://t.me/sonda_network_events)
- Backend: [SolyaUk/sonda](https://github.com/SolyaUk/sonda)
- Built by: [Solya validator](https://solya.studio)

## License

MIT, see [LICENSE](LICENSE).

## Contributing

This is a public good built with limited time. Issues and pull requests are welcome. If you find a problem, open an issue with the cluster, the browser and a screenshot if possible.

For commercial inquiries or sponsorship, reach out via Telegram or X.
