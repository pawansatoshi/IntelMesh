# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

560 of our own test calls in 28 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-31T22:17:59+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 560 of 560 | 0.7 | 4.4 | 401 of 560 |
| ACADEMIC_SEARCH_GENERAL | 28 of 28 | 5.4 | 12.0 | 4 of 28 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 28 of 28 | 0.8 | 1.1 | 28 of 28 |
| CURRENCY_EXCHANGE_CONVERT | 28 of 28 | 0.1 | 0.9 | 28 of 28 |
| CVE_LOOKUP_CVSS | 28 of 28 | 0.6 | 1.8 | 28 of 28 |
| DNS_RECORD_LOOKUP_GENERAL | 28 of 28 | 0.1 | 0.2 | 28 of 28 |
| FX_NOW_CAD | 28 of 28 | 0.5 | 1.2 | 28 of 28 |
| FX_NOW_EUR | 28 of 28 | 0.7 | 1.0 | 28 of 28 |
| FX_NOW_SEK | 28 of 28 | 0.6 | 0.8 | 28 of 28 |
| GRID_POWER_PRICE_GENERAL | 28 of 28 | 0.8 | 1.2 | 0 of 28 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 28 of 28 | 0.2 | 1.0 | 0 of 28 |
| MINING_HASHPRICE_VERIFY_GENERAL | 28 of 28 | 1.1 | 3.2 | 28 of 28 |
| STORM_ALERT_GENERAL | 28 of 28 | 0.8 | 4.4 | 28 of 28 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 28 of 28 | 0.7 | 0.8 | 28 of 28 |
| TRAVEL_DISRUPTION_GENERAL | 28 of 28 | 0.1 | 0.3 | 0 of 28 |
| VENDOR_VERIFY_GENERAL | 28 of 28 | 1.2 | 5.3 | 28 of 28 |
| VULNERABILITY_TRIAGE_GENERAL | 28 of 28 | 0.5 | 2.0 | 28 of 28 |
| WALLET_BALANCE_CHECK_GENERAL | 28 of 28 | 1.0 | 1.5 | 28 of 28 |
| WEATHER_CHECK_TEMPERATURE | 28 of 28 | 0.8 | 3.3 | 18 of 28 |
| WEATHER_FORECAST_GENERAL | 28 of 28 | 0.7 | 1.0 | 12 of 28 |
| WEATHER_FORECAST_VERIFY_GENERAL | 28 of 28 | 0.6 | 7.6 | 3 of 28 |

## Calls without an answer

None.
