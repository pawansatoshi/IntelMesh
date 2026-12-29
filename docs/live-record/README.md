# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

360 of our own test calls in 18 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-28T23:02:19+00:00. Commits: 2e6b18d, 41584ed, f660d3f.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 360 of 360 | 0.7 | 4.3 | 255 of 360 |
| ACADEMIC_SEARCH_GENERAL | 18 of 18 | 5.5 | 13.4 | 2 of 18 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 18 of 18 | 0.8 | 1.2 | 18 of 18 |
| CURRENCY_EXCHANGE_CONVERT | 18 of 18 | 0.1 | 0.9 | 18 of 18 |
| CVE_LOOKUP_CVSS | 18 of 18 | 0.6 | 1.7 | 18 of 18 |
| DNS_RECORD_LOOKUP_GENERAL | 18 of 18 | 0.1 | 0.2 | 18 of 18 |
| FX_NOW_CAD | 18 of 18 | 0.5 | 1.4 | 18 of 18 |
| FX_NOW_EUR | 18 of 18 | 0.7 | 1.3 | 18 of 18 |
| FX_NOW_SEK | 18 of 18 | 0.3 | 0.8 | 18 of 18 |
| GRID_POWER_PRICE_GENERAL | 18 of 18 | 0.8 | 1.2 | 0 of 18 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 18 of 18 | 0.2 | 1.6 | 0 of 18 |
| MINING_HASHPRICE_VERIFY_GENERAL | 18 of 18 | 1.1 | 5.9 | 18 of 18 |
| STORM_ALERT_GENERAL | 18 of 18 | 0.8 | 4.4 | 18 of 18 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 18 of 18 | 0.7 | 0.8 | 18 of 18 |
| TRAVEL_DISRUPTION_GENERAL | 18 of 18 | 0.1 | 0.2 | 0 of 18 |
| VENDOR_VERIFY_GENERAL | 18 of 18 | 1.0 | 3.2 | 18 of 18 |
| VULNERABILITY_TRIAGE_GENERAL | 18 of 18 | 0.5 | 2.0 | 18 of 18 |
| WALLET_BALANCE_CHECK_GENERAL | 18 of 18 | 1.0 | 1.5 | 18 of 18 |
| WEATHER_CHECK_TEMPERATURE | 18 of 18 | 0.8 | 3.3 | 11 of 18 |
| WEATHER_FORECAST_GENERAL | 18 of 18 | 0.7 | 1.1 | 8 of 18 |
| WEATHER_FORECAST_VERIFY_GENERAL | 18 of 18 | 0.5 | 8.8 | 0 of 18 |

## Calls without an answer

None.
