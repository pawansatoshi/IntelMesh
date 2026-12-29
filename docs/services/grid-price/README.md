# Hourly wholesale electricity prices

Wholesale electricity prices by hour, in US dollars per MWh, for scheduling mining, charging and computing. It covers Californian nodes, Texan hubs, Great Britain and European zones, read from the grid operators and market data services. The reply names the market, the hour and the exchange rate used.

Telegraph Intent: `GRID_POWER_PRICE_GENERAL`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`GRID_POWER_PRICE_GENERAL?node_or_zone=SP15&interval_start=2026-12-27T20:00:00Z`](https://intelmesh.pawansatoshi.workers.dev/v1/GRID_POWER_PRICE_GENERAL?node_or_zone=SP15&interval_start=2026-12-27T20:00:00Z)
   Southern California at midday on 27 December. The price was negative, and `components` shows that congestion caused it.
2. [`GRID_POWER_PRICE_GENERAL?node_or_zone=DE-LU&interval_start=2026-12-27T12:00:00Z`](https://intelmesh.pawansatoshi.workers.dev/v1/GRID_POWER_PRICE_GENERAL?node_or_zone=DE-LU&interval_start=2026-12-27T12:00:00Z)
   Germany and Luxembourg, in euros and converted at a central bank rate.
3. [`GRID_POWER_PRICE_GENERAL?node_or_zone=NOWHERE`](https://intelmesh.pawansatoshi.workers.dev/v1/GRID_POWER_PRICE_GENERAL?node_or_zone=NOWHERE)
   An unknown zone. The reply lists what it covers.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

node_or_zone (for example SP15, HB_HOUSTON, GB or DE-LU), required. interval_start (start of the hour, ISO 8601), optional.

You get the price in US dollars per MWh, the original price and exchange rate for European zones, the market, the hour, and every source with its time and content hash.

## In this repository

- Code: [`miners/infrastructure.mjs`](../../../miners/infrastructure.mjs)
- Registration file for Telegraph: [`intelmesh-grid-price.yaml`](../../registration/single/intelmesh-grid-price.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: California ISO, ERCOT and Elexon (their terms of use), SMARD (CC BY 4.0), Energy-Charts (CC BY 4.0, checked on every reply).

Limits: day-ahead prices, except the intraday market index for Great Britain. Most answers rest on the one official source and say single_source. PJM and New York are not covered. Nobody outside the project has tested the service.
