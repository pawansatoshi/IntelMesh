# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

400 of our own test calls in 20 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-29T14:00:44+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 400 of 400 | 0.7 | 4.9 | 284 of 400 |
| ACADEMIC_SEARCH_GENERAL | 20 of 20 | 5.5 | 12.0 | 2 of 20 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 20 of 20 | 0.8 | 1.0 | 20 of 20 |
| CURRENCY_EXCHANGE_CONVERT | 20 of 20 | 0.1 | 0.7 | 20 of 20 |
| CVE_LOOKUP_CVSS | 20 of 20 | 0.5 | 0.9 | 20 of 20 |
| DNS_RECORD_LOOKUP_GENERAL | 20 of 20 | 0.1 | 0.2 | 20 of 20 |
| FX_NOW_CAD | 20 of 20 | 0.5 | 1.1 | 20 of 20 |
| FX_NOW_EUR | 20 of 20 | 0.7 | 1.0 | 20 of 20 |
| FX_NOW_SEK | 20 of 20 | 0.5 | 0.7 | 20 of 20 |
| GRID_POWER_PRICE_GENERAL | 20 of 20 | 0.9 | 1.2 | 0 of 20 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 20 of 20 | 0.2 | 0.9 | 0 of 20 |
| MINING_HASHPRICE_VERIFY_GENERAL | 20 of 20 | 1.1 | 2.8 | 20 of 20 |
| STORM_ALERT_GENERAL | 20 of 20 | 0.8 | 4.4 | 20 of 20 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 20 of 20 | 0.7 | 0.8 | 20 of 20 |
| TRAVEL_DISRUPTION_GENERAL | 20 of 20 | 0.1 | 0.1 | 0 of 20 |
| VENDOR_VERIFY_GENERAL | 20 of 20 | 1.0 | 3.2 | 20 of 20 |
| VULNERABILITY_TRIAGE_GENERAL | 20 of 20 | 0.5 | 2.0 | 20 of 20 |
| WALLET_BALANCE_CHECK_GENERAL | 20 of 20 | 0.9 | 1.3 | 20 of 20 |
| WEATHER_CHECK_TEMPERATURE | 20 of 20 | 0.8 | 3.2 | 13 of 20 |
| WEATHER_FORECAST_GENERAL | 20 of 20 | 0.7 | 1.0 | 9 of 20 |
| WEATHER_FORECAST_VERIFY_GENERAL | 20 of 20 | 0.5 | 7.6 | 0 of 20 |

## Calls without an answer

None.
