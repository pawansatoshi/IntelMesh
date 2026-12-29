# Weather forecast for a place

Weather forecast for any place, up to 10 days ahead, for field work, deliveries and events. It gives the high, low, chance and amount of rain and conditions for the hours asked. Where no official chance of rain exists, the reply marks its own as an estimate. US places are compared between two public weather services. Not for safety decisions: follow official warnings.

Telegraph Intent: `WEATHER_FORECAST_GENERAL`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`WEATHER_FORECAST_GENERAL?location=Boston,+US&window_hours=24`](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_GENERAL?location=Boston,+US&window_hours=24)
   The next 24 hours in Boston, compared between the US National Weather Service and MET Norway.
2. [`WEATHER_FORECAST_GENERAL?location=Sydney,+Australia&window_hours=120`](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_GENERAL?location=Sydney,+Australia&window_hours=120)
   Five days in Sydney. Outside the US one source answers, and the reply says `single_source`.
3. [`WEATHER_FORECAST_GENERAL?location=Qwzxville`](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_GENERAL?location=Qwzxville)
   A place that does not exist.
4. [`WEATHER_FORECAST_GENERAL?location=London&window_hours=900`](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_GENERAL?location=London&window_hours=900)
   Too many hours ahead. The reply gives the limit.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

location (city, "City, Country" or latitude,longitude), required. window_hours (1 to 240), optional.

You get the high, low, chance of precipitation, rain amount and conditions, the exact hours covered, and every source with its licence, time and content hash.

## In this repository

- Code: [`miners/science.mjs`](../../../miners/science.mjs)
- Registration file for Telegraph: [`intelmesh-outlook.yaml`](../../registration/single/intelmesh-outlook.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: MET Norway (CC BY 4.0), US National Weather Service (US public domain), GeoNames (CC BY 4.0), OpenStreetMap search for places not in GeoNames (ODbL 1.0).

Limits: outside the United States one source answers, and outside the Nordic region the chance of rain is our own estimate from that forecast's rain and humidity. The reply marks it as a rough estimate and gives it in steps of 10. It was fitted on 29 December 2026 to the US National Weather Service's chances at 142 US places. Before rounding it was 8.8 points off on average at 143 other US places. [`rain_chance_fit.py`](../../../scripts/rain_chance_fit.py) repeats this from [the data](rain-chance-2026-12-29.csv). A [separate check](https://github.com/pawansatoshi/IntelMesh/actions/runs/52498196514) of the rounded estimate, one to five days ahead, found it 13.1 points off on average at 42 US places and 15.0 at 25 Nordic places, on average 6 and 8 points too low. It was on the right side of 50% in about 9 of 10 cases. Where the official chance was between 20 and 80%, it was 20 to 23 off, so read it as likely or unlikely. Other regions have no official chance to compare with, and estimates beyond five days are untested. Telegraph rejected the first version on 29 December 2026 with 2 of 5 answers passed. It often left out expected rain, which this version repairs. Not for safety decisions. Nobody outside the project has tested the service.
