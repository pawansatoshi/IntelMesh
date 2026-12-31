# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

520 of our own test calls in 26 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-31T07:27:42+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 520 of 520 | 0.7 | 4.5 | 372 of 520 |
| ACADEMIC_SEARCH_GENERAL | 26 of 26 | 5.5 | 12.0 | 3 of 26 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 26 of 26 | 0.8 | 1.1 | 26 of 26 |
| CURRENCY_EXCHANGE_CONVERT | 26 of 26 | 0.1 | 0.9 | 26 of 26 |
| CVE_LOOKUP_CVSS | 26 of 26 | 0.6 | 1.8 | 26 of 26 |
| DNS_RECORD_LOOKUP_GENERAL | 26 of 26 | 0.1 | 0.2 | 26 of 26 |
| FX_NOW_CAD | 26 of 26 | 0.5 | 1.2 | 26 of 26 |
| FX_NOW_EUR | 26 of 26 | 0.7 | 1.0 | 26 of 26 |
| FX_NOW_SEK | 26 of 26 | 0.6 | 0.8 | 26 of 26 |
| GRID_POWER_PRICE_GENERAL | 26 of 26 | 0.8 | 1.2 | 0 of 26 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 26 of 26 | 0.2 | 1.0 | 0 of 26 |
| MINING_HASHPRICE_VERIFY_GENERAL | 26 of 26 | 1.1 | 2.8 | 26 of 26 |
| STORM_ALERT_GENERAL | 26 of 26 | 0.8 | 4.4 | 26 of 26 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 26 of 26 | 0.7 | 0.8 | 26 of 26 |
| TRAVEL_DISRUPTION_GENERAL | 26 of 26 | 0.1 | 0.3 | 0 of 26 |
| VENDOR_VERIFY_GENERAL | 26 of 26 | 1.2 | 3.2 | 26 of 26 |
| VULNERABILITY_TRIAGE_GENERAL | 26 of 26 | 0.5 | 2.0 | 26 of 26 |
| WALLET_BALANCE_CHECK_GENERAL | 26 of 26 | 1.1 | 1.5 | 26 of 26 |
| WEATHER_CHECK_TEMPERATURE | 26 of 26 | 0.8 | 3.3 | 17 of 26 |
| WEATHER_FORECAST_GENERAL | 26 of 26 | 0.7 | 1.0 | 11 of 26 |
| WEATHER_FORECAST_VERIFY_GENERAL | 26 of 26 | 0.6 | 7.6 | 3 of 26 |

## Calls without an answer

None.
