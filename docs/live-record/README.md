# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

480 of our own test calls in 24 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-30T18:07:26+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 480 of 480 | 0.7 | 4.9 | 341 of 480 |
| ACADEMIC_SEARCH_GENERAL | 24 of 24 | 5.5 | 12.0 | 2 of 24 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 24 of 24 | 0.8 | 1.1 | 24 of 24 |
| CURRENCY_EXCHANGE_CONVERT | 24 of 24 | 0.1 | 0.7 | 24 of 24 |
| CVE_LOOKUP_CVSS | 24 of 24 | 0.6 | 1.7 | 24 of 24 |
| DNS_RECORD_LOOKUP_GENERAL | 24 of 24 | 0.1 | 0.2 | 24 of 24 |
| FX_NOW_CAD | 24 of 24 | 0.5 | 1.1 | 24 of 24 |
| FX_NOW_EUR | 24 of 24 | 0.7 | 1.0 | 24 of 24 |
| FX_NOW_SEK | 24 of 24 | 0.6 | 0.8 | 24 of 24 |
| GRID_POWER_PRICE_GENERAL | 24 of 24 | 0.8 | 1.2 | 0 of 24 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 24 of 24 | 0.2 | 1.0 | 0 of 24 |
| MINING_HASHPRICE_VERIFY_GENERAL | 24 of 24 | 1.1 | 2.8 | 24 of 24 |
| STORM_ALERT_GENERAL | 24 of 24 | 0.8 | 4.4 | 24 of 24 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 24 of 24 | 0.7 | 0.8 | 24 of 24 |
| TRAVEL_DISRUPTION_GENERAL | 24 of 24 | 0.1 | 0.2 | 0 of 24 |
| VENDOR_VERIFY_GENERAL | 24 of 24 | 1.2 | 3.2 | 24 of 24 |
| VULNERABILITY_TRIAGE_GENERAL | 24 of 24 | 0.5 | 2.0 | 24 of 24 |
| WALLET_BALANCE_CHECK_GENERAL | 24 of 24 | 1.1 | 1.5 | 24 of 24 |
| WEATHER_CHECK_TEMPERATURE | 24 of 24 | 0.8 | 3.3 | 15 of 24 |
| WEATHER_FORECAST_GENERAL | 24 of 24 | 0.7 | 1.0 | 10 of 24 |
| WEATHER_FORECAST_VERIFY_GENERAL | 24 of 24 | 0.5 | 7.6 | 2 of 24 |

## Calls without an answer

None.
