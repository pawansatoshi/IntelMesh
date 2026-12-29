# Entry for Miner #7666

Open the [entry form](https://anjoman.ai/dashboard/submit), find **Miners / Providers** and tick registration 7666 (`intelmesh-fx`). Copy each box with its copy button. The headings are in the same order as the form. After you submit, open My submissions and send us a screenshot. The entry can be edited there until the deadline.

## Project name

```text
IntelMesh fx: exchange rates from central banks
```

## GitHub repository

```text
https://github.com/pawansatoshi/IntelMesh/tree/main/docs/services/fx
```

## Working links and reviewer access

```text
https://intelmesh.pawansatoshi.workers.dev/v1/FX_NOW_EUR?currency=EUR
```

## Demo (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/services/fx/README.md
```

## Missions

Tick: Stablecoin, Institutional Markets, Commodities, Personal Agent, Business & Commerce.

## Contribution inventory

```text
One Miner, 3 Miner-Intent pairs.
Miner: registration 7666, slug intelmesh-fx, Ethereum Sepolia.
Intents: FX_NOW_EUR, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT.
Quality: Telegraph's validation graded 1 question for each of the three question types and all 3 passed. That is a small sample. Active since 29 December 2026. Network rank for FX_NOW_EUR that day: 26 with score 0.98 at 15:21 UTC, then 7 with score 1.0 at 19:37 UTC. Ranks change from epoch to epoch.
Availability: 60 of 60 of our own recorded calls to these three question types were answered from 24 to 29 December, 20 for each. Median 0.1 to 0.7 seconds, 95 of 100 within 1.0 second. These are our tests, not use by others.
Serving: public address, no key, price floor 0.01 test USDC.
Version: commit 9dbe089a715f98fe3595d649e2511654b9b59de5 (release of 29 December 2026). The health link shows the current commit, and every release run is listed at https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml.
Missions: Telegraph's mission list names FX_NOW. It does not name CURRENCY_EXCHANGE_CONVERT, so we claim no mission for that one.
```

## Consumption claims (optional)

```text
Own use only: the project asked this Miner through Telegraph as listed under MCP usage evidence. We claim no independent users.
29 December 2026, 19:37:33 UTC, receipt 0xcc6e931f87d48492f9f1db72e928ea6e250f742d097f4c366aef4a124d854201, 0.01 test USDC.
```

## MCP usage evidence

```text
Purpose: the euro rate to value a dollar position (Institutional Markets).
Request, 29 December 2026, 19:37:33 UTC, to Miner 7666: address /v1/FX_NOW_EUR, currency EUR.
Result: 0.9379080499 EUR per USD, reference date 29 December 2026. Our service read the European Central Bank, Norges Bank and the Bank of Canada, and they agreed within 0.5%.
Receipt: 0xcc6e931f87d48492f9f1db72e928ea6e250f742d097f4c366aef4a124d854201
Epoch 305. Cost: 0.01 test USDC. Run and raw answer: https://github.com/pawansatoshi/IntelMesh/actions/runs/52598180394
Check: open.er-api.com, which our service does not read, gave 0.936437, 0.16% apart. We asked only FX_NOW_EUR through Telegraph. FX_NOW_SEK and CURRENCY_EXCHANGE_CONVERT have no receipt.

Client: @telegraphprotocol/telegraph-protocol-mcp 2.4.4. Network: Telegraph testnet on Ethereum Sepolia. This is our own use. We chose the Miner by name, so it is not ranked routing.
```

## How to run it

```text
No key or account is needed. Send a GET request:
https://intelmesh.pawansatoshi.workers.dev/v1/FX_NOW_EUR?currency=EUR
Inputs: FX_NOW_EUR and FX_NOW_SEK take an optional currency. CURRENCY_EXCHANGE_CONVERT takes from_currency and to_currency (ISO codes, required) and amount (optional, 1 by default).
You get the rate or converted amount, the reference date, whether the central banks agree, and every source with its licence, time and content hash.
Through Telegraph: network is the testnet on Ethereum Sepolia. Name the Miner intelmesh-fx and call its address /v1/FX_NOW_EUR. When we asked by question type on 29 December 2026 (15:21, 15:51 and 19:31 UTC), Telegraph replied 503 "could not route" and charged nothing. The first of these did not reach our service; we did not trace the others. The price floor is 0.01 test USDC a call.
Health and deployed commit: https://intelmesh.pawansatoshi.workers.dev/v1/health
To run your own copy: clone https://github.com/pawansatoshi/IntelMesh, then use Node 24. "node server.mjs" starts it at http://127.0.0.1:8765, and "node --test tests/miners/offline.mjs" runs the offline tests. docs/MINERS.md describes the code.
Cost: it runs on Cloudflare's free plan, which allows 100,000 requests a day across the whole account.
```

## Reproduction and test evidence

```text
Release run: https://github.com/pawansatoshi/IntelMesh/actions/runs/52562811109 (29 December 2026). All 116 live cases passed, including 6 for exchange rates. One of the 6, the Canadian dollar rate, is not part of this registration. We chose the cases ourselves.
Cases to try, with what each one shows: https://github.com/pawansatoshi/IntelMesh/tree/main/docs/services/fx
Every call we schedule is kept, good or bad: https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
Sources and licences: European Central Bank and Bank of Canada (reuse with attribution), Norges Bank (NLOD 2.0), National Bank of Poland (its API terms).
Limits: daily reference rates, not tradable quotes. Weekends and holidays return the last published rate. Rarer currencies can rest on one bank and then say single_source. Nobody outside the project has tested the service.
```

## Short public summary

```text
Daily reference exchange rates and conversions for invoices, reports and settlement checks. Up to three central banks are read for each rate and compared. The reply gives the reference date, whether the banks agree, and each source with its licence. These are reference rates, not live trading quotes.
```

## Links to updates, demos, tutorials or evidence of independent testing (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
https://github.com/pawansatoshi/IntelMesh/actions/runs/52562811109
```
