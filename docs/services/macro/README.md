# Economic indicators with sources

Unemployment, inflation, GDP growth and central bank policy rates for reports and models, read from the World Bank, OECD, Eurostat and six central banks. Each answer names the exact statistic, period and source, with its licence and a content hash. If a statistic is not covered, it says so instead of giving a similar one. Try it without a key below.

Telegraph Intent: `MACRO_ECONOMIC_INDICATOR_GENERAL`. Active on Telegraph as Miner 7337.

## Guided demo

It takes about two to three minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. **One figure, with its source.** [Unemployment in India, 2020](https://intelmesh.pawansatoshi.workers.dev/v1/MACRO_ECONOMIC_INDICATOR_GENERAL?country=India&indicator=unemployment+rate&year=2020). Look at `rate_pct`, the definition, and the World Bank link, licence, time and hash under `provenance`.
2. **Monthly prices.** [Latest United States inflation](https://intelmesh.pawansatoshi.workers.dev/v1/MACRO_ECONOMIC_INDICATOR_GENERAL?country=United+States&indicator=inflation) gives the month and the index used. [The 2022 figure](https://intelmesh.pawansatoshi.workers.dev/v1/MACRO_ECONOMIC_INDICATOR_GENERAL?country=United+States&indicator=inflation&year=2022) is the annual average instead, and says so.
3. **A central bank rate.** [United States policy rate](https://intelmesh.pawansatoshi.workers.dev/v1/MACRO_ECONOMIC_INDICATOR_GENERAL?country=United+States&indicator=policy+rate) comes from the Federal Reserve Bank of New York.
4. **A refusal.** [Government debt for Japan](https://intelmesh.pawansatoshi.workers.dev/v1/MACRO_ECONOMIC_INDICATOR_GENERAL?country=Japan&indicator=government+debt+to+gdp) is not covered. The reply is a 400 that lists what is, not a different number.
5. **The record.** Every scheduled call since 24 December is [kept here](https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md), and the [release run](https://github.com/pawansatoshi/IntelMesh/actions/runs/52425461645) shows all 94 cases.

## In this repository

- Code: [`miners/macro.mjs`](../../../miners/macro.mjs)
- Registration file for Telegraph: [`intelmesh-macro.yaml`](../../registration/specialists/intelmesh-macro.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources and licences: World Bank (CC BY 4.0), OECD (CC BY 4.0), Eurostat (reuse with attribution), and six central banks under their own terms.

Limits: annual figures can trail the current year by one or two. For the current year the reply gives the newest month from Eurostat or the OECD where one is published, or else the latest annual figure, and says which. Most answers rest on one official source and say single_source. Policy rates cover the United States, euro area, United Kingdom, Canada, Norway and Sweden, and only the current rate. Debt, deficits, wages and per-capita figures are not covered. Nobody outside the project has tested the service.
