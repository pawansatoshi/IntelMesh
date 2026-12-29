# Entry for Miner #7337

Open the [entry form](https://anjoman.ai/dashboard/submit), find **Miners / Providers** and tick registration 7337 (`intelmesh-macro`). Copy each box with its copy button. The headings are in the same order as the form. After you submit, open My submissions and send us a screenshot. The entry can be edited there until the deadline.

## Project name

```text
IntelMesh macro: official economic indicators with sources
```

## GitHub repository

```text
https://github.com/pawansatoshi/IntelMesh/tree/main/docs/services/macro
```

## Working links and reviewer access

```text
https://intelmesh.pawansatoshi.workers.dev/v1/MACRO_ECONOMIC_INDICATOR_GENERAL?country=India&indicator=unemployment+rate&year=2020
```

## Demo (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/entries/demo-macro.md
```

## Missions

Tick: Institutional Markets, Asset Management, Business & Commerce.

## Contribution inventory

```text
One Miner, one Miner-Intent pair.
Miner: registration 7337, slug intelmesh-macro, Ethereum Sepolia.
Intent: MACRO_ECONOMIC_INDICATOR_GENERAL.
Quality: Telegraph's validation asked 5 questions. All 5 were answered and 4 passed; 3 were needed. Approved 28 December 2026, 10:04 UTC. Network ranking score: 0.958 on 28 December, then 0.50 (place 6) one reading later on 29 December. Scores change from epoch to epoch.
Availability: 19 of 19 of our own recorded calls were answered from 24 to 29 December, 18 of them started by the schedule, median 0.2 seconds, 95 of 100 within 1.6 seconds. These are our tests, not use by others.
Serving: public address, no key, price floor 0.01 test USDC.
Version: commit 213454f39ef901ff3a09173a1d46f9b245ae832a (release of 29 December 2026). Later releases change other services at the same address. The health link shows the current commit, and every release run is listed at https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml.
```

## Consumption claims (optional)

```text
Own use only: the project asked this Miner through Telegraph as listed under MCP usage evidence. We claim no independent users.
29 December 2026, receipt 0x223e937baa5cf698bced0420e525069b605371bcad4c1832761eaca0a7316cf8, 0.01 test USDC.
```

## MCP usage evidence

```text
Purpose: the labour input for a country risk review (Institutional Markets).
Request, 29 December 2026, 01:12:31 UTC, to Miner 7337, intent MACRO_ECONOMIC_INDICATOR_GENERAL: unemployment rate, Germany, 2024.
Result: 3.4%.
Receipt: 0x223e937baa5cf698bced0420e525069b605371bcad4c1832761eaca0a7316cf8
Client: @telegraphprotocol/telegraph-protocol-mcp 2.4.4. Network: Telegraph testnet on Ethereum Sepolia, epoch 299. Cost: 0.01 test USDC, paid from escrow.
Run and raw answer: https://github.com/pawansatoshi/IntelMesh/actions/runs/52423145771
Check: the World Bank, read directly, gives 3.4%. That is the publisher our service reads, so this proves delivery, not the figure itself.
This is our own use. We chose the Miner by name, so it is not ranked routing.
```

## How to run it

```text
No key or account is needed. Send a GET request:
https://intelmesh.pawansatoshi.workers.dev/v1/MACRO_ECONOMIC_INDICATOR_GENERAL?country=India&indicator=unemployment+rate&year=2020
Inputs: country (name or ISO code, required), indicator (unemployment rate, youth unemployment rate, inflation, core inflation, gdp growth or policy rate), year (optional).
The reply has rate_pct, the exact definition, the country, the year, and the source with its licence, time and content hash.
Through Telegraph: network is the testnet on Ethereum Sepolia. Ask with intent MACRO_ECONOMIC_INDICATOR_GENERAL through Telegraph MCP, or name the Miner. The price floor is 0.01 test USDC a call.
Health and deployed commit: https://intelmesh.pawansatoshi.workers.dev/v1/health
To run your own copy: clone https://github.com/pawansatoshi/IntelMesh, then use Node 24. "node server.mjs" starts it at http://127.0.0.1:8765, and "node --test tests/miners/offline.mjs" runs the offline tests. docs/MINERS.md describes the code.
Cost: it runs on Cloudflare's free plan, which allows 100,000 requests a day across the whole account.
```

## Reproduction and test evidence

```text
Release run: https://github.com/pawansatoshi/IntelMesh/actions/runs/52425461645 (29 December 2026). All 94 live cases passed, including 7 for this service. We chose the cases ourselves. The next release, d2ac49f, passed 92 of 94, so its run is marked failed: https://github.com/pawansatoshi/IntelMesh/actions/runs/52461592070. The two misses were in other services (wallet balance and paper search). All 7 cases for this service passed.
Working cases: India unemployment 2020, Kenya unemployment (latest), United States inflation 2022, United States inflation (latest) and policy rate.
Failure cases: "government debt to gdp" for Japan and "moon phase" for India both return a 400 that lists the supported indicators. The service does not answer a different indicator than the one asked.
Every call we schedule is kept, good or bad: https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
Sources and licences: World Bank (CC BY 4.0), OECD (CC BY 4.0), Eurostat (reuse with attribution), and six central banks under their own terms.
Limits: annual figures can trail the current year by one or two. Most answers rest on one official source and say single_source. Policy rates cover the United States, euro area, United Kingdom, Canada, Norway and Sweden, and only the current rate. Debt, deficits, wages and per-capita figures are not covered. Nobody outside the project has tested the service.
```

## Short public summary

```text
Unemployment, inflation, GDP growth and central bank policy rates for reports and models, read from the World Bank, OECD, Eurostat and six central banks. Each answer names the exact statistic, period and source, with its licence and a content hash. If a statistic is not covered, it says so instead of giving a similar one. Try it without a key at the working link.
```

## Links to updates, demos, tutorials or evidence of independent testing (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
https://github.com/pawansatoshi/IntelMesh/actions/runs/52425461645
```
