# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

500 of our own test calls in 25 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-31T00:07:49+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 500 of 500 | 0.7 | 4.9 | 357 of 500 |
| ACADEMIC_SEARCH_GENERAL | 25 of 25 | 5.5 | 12.0 | 3 of 25 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 25 of 25 | 0.8 | 1.1 | 25 of 25 |
| CURRENCY_EXCHANGE_CONVERT | 25 of 25 | 0.1 | 0.9 | 25 of 25 |
| CVE_LOOKUP_CVSS | 25 of 25 | 0.6 | 1.8 | 25 of 25 |
| DNS_RECORD_LOOKUP_GENERAL | 25 of 25 | 0.1 | 0.2 | 25 of 25 |
| FX_NOW_CAD | 25 of 25 | 0.5 | 1.2 | 25 of 25 |
| FX_NOW_EUR | 25 of 25 | 0.7 | 1.0 | 25 of 25 |
| FX_NOW_SEK | 25 of 25 | 0.6 | 0.8 | 25 of 25 |
| GRID_POWER_PRICE_GENERAL | 25 of 25 | 0.8 | 1.2 | 0 of 25 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 25 of 25 | 0.2 | 1.0 | 0 of 25 |
| MINING_HASHPRICE_VERIFY_GENERAL | 25 of 25 | 1.1 | 2.8 | 25 of 25 |
| STORM_ALERT_GENERAL | 25 of 25 | 0.8 | 4.4 | 25 of 25 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 25 of 25 | 0.7 | 0.8 | 25 of 25 |
| TRAVEL_DISRUPTION_GENERAL | 25 of 25 | 0.1 | 0.3 | 0 of 25 |
| VENDOR_VERIFY_GENERAL | 25 of 25 | 1.2 | 3.2 | 25 of 25 |
| VULNERABILITY_TRIAGE_GENERAL | 25 of 25 | 0.5 | 2.0 | 25 of 25 |
| WALLET_BALANCE_CHECK_GENERAL | 25 of 25 | 1.1 | 1.5 | 25 of 25 |
| WEATHER_CHECK_TEMPERATURE | 25 of 25 | 0.8 | 3.3 | 16 of 25 |
| WEATHER_FORECAST_GENERAL | 25 of 25 | 0.7 | 1.0 | 11 of 25 |
| WEATHER_FORECAST_VERIFY_GENERAL | 25 of 25 | 0.5 | 7.6 | 2 of 25 |

## Calls without an answer

None.
