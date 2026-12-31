# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

540 of our own test calls in 27 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-31T15:47:58+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 540 of 540 | 0.7 | 4.4 | 387 of 540 |
| ACADEMIC_SEARCH_GENERAL | 27 of 27 | 5.4 | 12.0 | 3 of 27 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 27 of 27 | 0.8 | 1.1 | 27 of 27 |
| CURRENCY_EXCHANGE_CONVERT | 27 of 27 | 0.1 | 0.9 | 27 of 27 |
| CVE_LOOKUP_CVSS | 27 of 27 | 0.6 | 1.8 | 27 of 27 |
| DNS_RECORD_LOOKUP_GENERAL | 27 of 27 | 0.1 | 0.2 | 27 of 27 |
| FX_NOW_CAD | 27 of 27 | 0.5 | 1.2 | 27 of 27 |
| FX_NOW_EUR | 27 of 27 | 0.7 | 1.0 | 27 of 27 |
| FX_NOW_SEK | 27 of 27 | 0.5 | 0.8 | 27 of 27 |
| GRID_POWER_PRICE_GENERAL | 27 of 27 | 0.8 | 1.2 | 0 of 27 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 27 of 27 | 0.2 | 1.0 | 0 of 27 |
| MINING_HASHPRICE_VERIFY_GENERAL | 27 of 27 | 1.1 | 2.8 | 27 of 27 |
| STORM_ALERT_GENERAL | 27 of 27 | 0.8 | 4.4 | 27 of 27 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 27 of 27 | 0.7 | 0.8 | 27 of 27 |
| TRAVEL_DISRUPTION_GENERAL | 27 of 27 | 0.1 | 0.3 | 0 of 27 |
| VENDOR_VERIFY_GENERAL | 27 of 27 | 1.2 | 3.2 | 27 of 27 |
| VULNERABILITY_TRIAGE_GENERAL | 27 of 27 | 0.5 | 2.0 | 27 of 27 |
| WALLET_BALANCE_CHECK_GENERAL | 27 of 27 | 1.0 | 1.5 | 27 of 27 |
| WEATHER_CHECK_TEMPERATURE | 27 of 27 | 0.8 | 3.3 | 18 of 27 |
| WEATHER_FORECAST_GENERAL | 27 of 27 | 0.7 | 1.0 | 12 of 27 |
| WEATHER_FORECAST_VERIFY_GENERAL | 27 of 27 | 0.6 | 7.6 | 3 of 27 |

## Calls without an answer

None.
