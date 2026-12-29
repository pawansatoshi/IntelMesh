# Exchange rates from central banks

Daily reference exchange rates and conversions for invoices, reports and settlement checks. Up to three central banks are read for each rate and compared. The reply gives the reference date, whether the banks agree, and each source with its licence. These are reference rates, not live trading quotes.

Telegraph Intents: `FX_NOW_EUR`, `FX_NOW_SEK`, `CURRENCY_EXCHANGE_CONVERT`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`FX_NOW_EUR?currency=EUR`](https://intelmesh.pawansatoshi.workers.dev/v1/FX_NOW_EUR?currency=EUR)
   Euros per US dollar. `verification` shows whether the central banks agree, and `reference_date` shows which day the rate is for.
2. [`FX_NOW_SEK?currency=SEK`](https://intelmesh.pawansatoshi.workers.dev/v1/FX_NOW_SEK?currency=SEK)
   The same for Swedish kronor.
3. [`CURRENCY_EXCHANGE_CONVERT?from_currency=USD&to_currency=INR&amount=250`](https://intelmesh.pawansatoshi.workers.dev/v1/CURRENCY_EXCHANGE_CONVERT?from_currency=USD&to_currency=INR&amount=250)
   250 US dollars in Indian rupees, with the rate used.
4. [`CURRENCY_EXCHANGE_CONVERT?from_currency=USD&to_currency=XXX`](https://intelmesh.pawansatoshi.workers.dev/v1/CURRENCY_EXCHANGE_CONVERT?from_currency=USD&to_currency=XXX)
   A currency that none of the banks publishes. The service says so instead of guessing.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

FX_NOW_EUR and FX_NOW_SEK take an optional currency. CURRENCY_EXCHANGE_CONVERT takes from_currency and to_currency (ISO codes, required) and amount (optional, 1 by default).

You get the rate or converted amount, the reference date, whether the central banks agree, and every source with its licence, time and content hash.

## In this repository

- Code: [`miners/money.mjs`](../../../miners/money.mjs)
- Registration file for Telegraph: [`intelmesh-fx.yaml`](../../registration/single/intelmesh-fx.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: European Central Bank and Bank of Canada (reuse with attribution), Norges Bank (NLOD 2.0), National Bank of Poland (its API terms).

Limits: daily reference rates, not tradable quotes. Weekends and holidays return the last published rate. Rarer currencies can rest on one bank and then say single_source. Nobody outside the project has tested the service.
