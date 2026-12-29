# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

420 of our own test calls in 21 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-29T21:37:39+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 420 of 420 | 0.7 | 4.5 | 297 of 420 |
| ACADEMIC_SEARCH_GENERAL | 21 of 21 | 5.4 | 12.0 | 2 of 21 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 21 of 21 | 0.8 | 1.0 | 21 of 21 |
| CURRENCY_EXCHANGE_CONVERT | 21 of 21 | 0.1 | 0.7 | 21 of 21 |
| CVE_LOOKUP_CVSS | 21 of 21 | 0.5 | 0.9 | 21 of 21 |
| DNS_RECORD_LOOKUP_GENERAL | 21 of 21 | 0.1 | 0.2 | 21 of 21 |
| FX_NOW_CAD | 21 of 21 | 0.5 | 1.1 | 21 of 21 |
| FX_NOW_EUR | 21 of 21 | 0.7 | 1.0 | 21 of 21 |
| FX_NOW_SEK | 21 of 21 | 0.5 | 0.8 | 21 of 21 |
| GRID_POWER_PRICE_GENERAL | 21 of 21 | 0.9 | 1.2 | 0 of 21 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 21 of 21 | 0.2 | 0.9 | 0 of 21 |
| MINING_HASHPRICE_VERIFY_GENERAL | 21 of 21 | 1.1 | 2.8 | 21 of 21 |
| STORM_ALERT_GENERAL | 21 of 21 | 0.8 | 4.4 | 21 of 21 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 21 of 21 | 0.7 | 0.8 | 21 of 21 |
| TRAVEL_DISRUPTION_GENERAL | 21 of 21 | 0.1 | 0.1 | 0 of 21 |
| VENDOR_VERIFY_GENERAL | 21 of 21 | 1.0 | 3.2 | 21 of 21 |
| VULNERABILITY_TRIAGE_GENERAL | 21 of 21 | 0.5 | 2.0 | 21 of 21 |
| WALLET_BALANCE_CHECK_GENERAL | 21 of 21 | 0.9 | 1.3 | 21 of 21 |
| WEATHER_CHECK_TEMPERATURE | 21 of 21 | 0.8 | 3.3 | 13 of 21 |
| WEATHER_FORECAST_GENERAL | 21 of 21 | 0.7 | 1.0 | 9 of 21 |
| WEATHER_FORECAST_VERIFY_GENERAL | 21 of 21 | 0.5 | 7.6 | 0 of 21 |

## Calls without an answer

None.
