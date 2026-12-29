# Storm risk for a place

Storm risk at a place for the coming hours, for farms, sites and deliveries. It scores wind, gusts, heavy rain and thunderstorms by a published rule, and adds official US alerts for US places. Missing data gives UNKNOWN, never LOW. Not a replacement for official warnings.

Telegraph Intent: `STORM_ALERT_GENERAL`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`STORM_ALERT_GENERAL?location=Miami,+Florida`](https://intelmesh.pawansatoshi.workers.dev/v1/STORM_ALERT_GENERAL?location=Miami,+Florida)
   A US place, with official alerts checked. `rule` explains the score and `drivers` shows its parts.
2. [`STORM_ALERT_GENERAL?location=Manila`](https://intelmesh.pawansatoshi.workers.dev/v1/STORM_ALERT_GENERAL?location=Manila)
   Outside the US. `official_alerts_checked` is false, so the reply does not suggest that there are no warnings.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

location (city, "City, Country" or latitude,longitude), required. window_hours (up to 216), optional.

You get a score and level, what drives it, peak wind, gusts and rain where published, official US alerts, the rule used, and every source with its licence, time and content hash.

## In this repository

- Code: [`miners/science.mjs`](../../../miners/science.mjs)
- Registration file for Telegraph: [`intelmesh-storm.yaml`](../../registration/single/intelmesh-storm.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: US National Weather Service (US public domain), MET Norway (CC BY 4.0), GeoNames (CC BY 4.0).

Limits: official alerts are read for US places only. Outside the US one source answers, sometimes without gusts. The score follows our own rule and was not tested against storm damage. Not for safety decisions. Nobody outside the project has tested the service.
