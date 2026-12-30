# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

440 of our own test calls in 22 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-30T02:18:12+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 440 of 440 | 0.7 | 4.5 | 312 of 440 |
| ACADEMIC_SEARCH_GENERAL | 22 of 22 | 5.5 | 12.0 | 2 of 22 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 22 of 22 | 0.8 | 1.0 | 22 of 22 |
| CURRENCY_EXCHANGE_CONVERT | 22 of 22 | 0.1 | 0.7 | 22 of 22 |
| CVE_LOOKUP_CVSS | 22 of 22 | 0.5 | 1.7 | 22 of 22 |
| DNS_RECORD_LOOKUP_GENERAL | 22 of 22 | 0.1 | 0.2 | 22 of 22 |
| FX_NOW_CAD | 22 of 22 | 0.5 | 1.1 | 22 of 22 |
| FX_NOW_EUR | 22 of 22 | 0.7 | 1.0 | 22 of 22 |
| FX_NOW_SEK | 22 of 22 | 0.5 | 0.8 | 22 of 22 |
| GRID_POWER_PRICE_GENERAL | 22 of 22 | 0.8 | 1.2 | 0 of 22 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 22 of 22 | 0.2 | 0.9 | 0 of 22 |
| MINING_HASHPRICE_VERIFY_GENERAL | 22 of 22 | 1.1 | 2.8 | 22 of 22 |
| STORM_ALERT_GENERAL | 22 of 22 | 0.8 | 4.4 | 22 of 22 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 22 of 22 | 0.7 | 0.8 | 22 of 22 |
| TRAVEL_DISRUPTION_GENERAL | 22 of 22 | 0.1 | 0.1 | 0 of 22 |
| VENDOR_VERIFY_GENERAL | 22 of 22 | 1.0 | 3.2 | 22 of 22 |
| VULNERABILITY_TRIAGE_GENERAL | 22 of 22 | 0.5 | 2.0 | 22 of 22 |
| WALLET_BALANCE_CHECK_GENERAL | 22 of 22 | 1.0 | 1.3 | 22 of 22 |
| WEATHER_CHECK_TEMPERATURE | 22 of 22 | 0.8 | 3.3 | 14 of 22 |
| WEATHER_FORECAST_GENERAL | 22 of 22 | 0.7 | 1.0 | 10 of 22 |
| WEATHER_FORECAST_VERIFY_GENERAL | 22 of 22 | 0.5 | 7.6 | 0 of 22 |

## Calls without an answer

None.
