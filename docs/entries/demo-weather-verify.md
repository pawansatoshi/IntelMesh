# IntelMesh weather check · guided demo

A guided demo of about two to three minutes. It is meant as the accessible equivalent of a demo video. Every link calls the live public service, with no key or account.

1. **A forecast that failed.** [Mumbai, 26 July 2005, "no rain"](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=Mumbai&date=2005-07-26&forecast_precipitation_mm=0). Look at `forecast_held`, the observed rainfall, and the rule under `verdicts`.
2. **A wrong temperature.** [Lisbon, 21 December 2026, "45 °C"](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=Lisbon&date=2026-12-21&forecast_temp_max_c=45) compares nearby airport stations with NASA analysis. `verification` shows each one.
3. **Observation only.** [Chicago, 25 December 2026](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=Chicago&date=2026-12-25) has no forecast to check, so it gives the weather and no verdict. Check `basis` and `verification`. If the station archives are slow, NASA answers alone and `verification` says `single_source`. For this day that gave a low of −3.9 °C instead of about −7 °C when we repeated the request on 29 December.
4. **A refusal.** [London, 1 January 2030](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=London&date=2030-01-01) is not over yet, and the service says so.
5. **The record.** Every scheduled call since 24 December is [kept here](https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md), and the [release run](https://github.com/pawansatoshi/IntelMesh/actions/runs/52054076802) shows all 84 cases.
