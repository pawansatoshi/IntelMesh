# Did the weather forecast hold?

Checks whether a past weather forecast held at a place, for crop, energy and logistics decisions. It compares official station records and airport reports with NASA analysis, gives the observed high, low and rainfall, and says whether each forecast value held and by which rule. Through Telegraph it returns the weather record without the verdict. If the day is not over or data is missing, it says so. Try it without a key below.

Telegraph Intent: `WEATHER_FORECAST_VERIFY_GENERAL`. Active on Telegraph as Miner 7329.

## Guided demo

It takes about two to three minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. **A forecast that failed.** [Mumbai, 26 July 2005, "no rain"](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=Mumbai&date=2005-07-26&forecast_precipitation_mm=0). Look at `forecast_held`, the observed rainfall, and the rule under `verdicts`.
2. **A wrong temperature.** [Lisbon, 21 December 2026, "45 °C"](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=Lisbon&date=2026-12-21&forecast_temp_max_c=45) compares nearby airport stations with NASA analysis. `verification` shows each one.
3. **Observation only.** [Chicago, 25 December 2026](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=Chicago&date=2026-12-25) has no forecast to check, so it gives the weather and no verdict. Check `basis` and `verification`. They show which sources were used. If no station archive replies, NASA answers alone and `verification` says `single_source`.
4. **A refusal.** [London, 1 January 2030](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=London&date=2030-01-01) is not over yet, and the service says so.
5. **The record.** Every scheduled call since 24 December is [kept here](https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md), and the [release run](https://github.com/pawansatoshi/IntelMesh/actions/runs/52425461645) shows all 94 cases.

## In this repository

- Code: [`miners/observed.mjs`](../../../miners/observed.mjs)
- Registration file for Telegraph: [`intelmesh-weather-verify.yaml`](../../registration/specialists/intelmesh-weather-verify.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources and licences: NOAA Aviation Weather Center, US National Weather Service and NOAA NCEI daily station records (US public domain), Iowa Environmental Mesonet of Iowa State University (public domain), NASA POWER (CC BY 4.0), GeoNames (CC BY 4.0).

Limits: a forecast can be sent only at the direct address, not through Telegraph. Days older than two weeks use NOAA's daily station records and archived airport reports. Outside the main US stations, airport reports nearby overrule a daily record that differs by more than 3 °C or lies much farther away. Most of NOAA's British files store the high one day early, so it is moved back to its own day. Where neither covers the place, NASA's analysis answers alone, and its cell is about 50 km wide. The registered file still says that older days use NASA only, because a registered file cannot change. The answer can change slightly with the station archive that replies first. On 29 December, for Chicago on 25 December, the main archive gave 2.8 and -6.7 °C and the spare gave 3 and -7 °C. Before a fix the same day, NASA sometimes answered alone and gave 2 and -3.9 °C. After the fix, 9 of 9 repeated requests gave 2.8 and -6.7 °C. The reply names the sources used and says single_source when only one answered. Rainfall amounts appear a few days late, and are empty until then if rain was reported. A day runs midnight to midnight in local solar time. A release on 24 December missed one Chicago question because the National Weather Service did not reply in time. Nobody outside the project has tested the service.
