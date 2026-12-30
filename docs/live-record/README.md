# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

460 of our own test calls in 23 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-30T09:56:51+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 460 of 460 | 0.7 | 4.9 | 327 of 460 |
| ACADEMIC_SEARCH_GENERAL | 23 of 23 | 5.5 | 12.0 | 2 of 23 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 23 of 23 | 0.8 | 1.0 | 23 of 23 |
| CURRENCY_EXCHANGE_CONVERT | 23 of 23 | 0.1 | 0.7 | 23 of 23 |
| CVE_LOOKUP_CVSS | 23 of 23 | 0.6 | 1.7 | 23 of 23 |
| DNS_RECORD_LOOKUP_GENERAL | 23 of 23 | 0.1 | 0.2 | 23 of 23 |
| FX_NOW_CAD | 23 of 23 | 0.5 | 1.1 | 23 of 23 |
| FX_NOW_EUR | 23 of 23 | 0.7 | 1.0 | 23 of 23 |
| FX_NOW_SEK | 23 of 23 | 0.5 | 0.8 | 23 of 23 |
| GRID_POWER_PRICE_GENERAL | 23 of 23 | 0.8 | 1.2 | 0 of 23 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 23 of 23 | 0.2 | 0.9 | 0 of 23 |
| MINING_HASHPRICE_VERIFY_GENERAL | 23 of 23 | 1.1 | 2.8 | 23 of 23 |
| STORM_ALERT_GENERAL | 23 of 23 | 0.8 | 4.4 | 23 of 23 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 23 of 23 | 0.7 | 0.8 | 23 of 23 |
| TRAVEL_DISRUPTION_GENERAL | 23 of 23 | 0.1 | 0.1 | 0 of 23 |
| VENDOR_VERIFY_GENERAL | 23 of 23 | 1.1 | 3.2 | 23 of 23 |
| VULNERABILITY_TRIAGE_GENERAL | 23 of 23 | 0.5 | 2.0 | 23 of 23 |
| WALLET_BALANCE_CHECK_GENERAL | 23 of 23 | 1.0 | 1.5 | 23 of 23 |
| WEATHER_CHECK_TEMPERATURE | 23 of 23 | 0.8 | 3.3 | 15 of 23 |
| WEATHER_FORECAST_GENERAL | 23 of 23 | 0.7 | 1.0 | 10 of 23 |
| WEATHER_FORECAST_VERIFY_GENERAL | 23 of 23 | 0.5 | 7.6 | 1 of 23 |

## Calls without an answer

None.
