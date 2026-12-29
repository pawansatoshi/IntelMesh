# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

380 of our own test calls in 19 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-29T04:59:25+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 380 of 380 | 0.7 | 3.6 | 269 of 380 |
| ACADEMIC_SEARCH_GENERAL | 19 of 19 | 5.4 | 13.4 | 2 of 19 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 19 of 19 | 0.8 | 1.2 | 19 of 19 |
| CURRENCY_EXCHANGE_CONVERT | 19 of 19 | 0.1 | 0.9 | 19 of 19 |
| CVE_LOOKUP_CVSS | 19 of 19 | 0.6 | 1.7 | 19 of 19 |
| DNS_RECORD_LOOKUP_GENERAL | 19 of 19 | 0.1 | 0.2 | 19 of 19 |
| FX_NOW_CAD | 19 of 19 | 0.5 | 1.4 | 19 of 19 |
| FX_NOW_EUR | 19 of 19 | 0.7 | 1.3 | 19 of 19 |
| FX_NOW_SEK | 19 of 19 | 0.5 | 0.8 | 19 of 19 |
| GRID_POWER_PRICE_GENERAL | 19 of 19 | 0.9 | 1.2 | 0 of 19 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 19 of 19 | 0.2 | 1.6 | 0 of 19 |
| MINING_HASHPRICE_VERIFY_GENERAL | 19 of 19 | 1.1 | 5.9 | 19 of 19 |
| STORM_ALERT_GENERAL | 19 of 19 | 0.7 | 4.4 | 19 of 19 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 19 of 19 | 0.7 | 0.8 | 19 of 19 |
| TRAVEL_DISRUPTION_GENERAL | 19 of 19 | 0.1 | 0.2 | 0 of 19 |
| VENDOR_VERIFY_GENERAL | 19 of 19 | 1.0 | 3.2 | 19 of 19 |
| VULNERABILITY_TRIAGE_GENERAL | 19 of 19 | 0.5 | 2.0 | 19 of 19 |
| WALLET_BALANCE_CHECK_GENERAL | 19 of 19 | 0.9 | 1.5 | 19 of 19 |
| WEATHER_CHECK_TEMPERATURE | 19 of 19 | 0.8 | 3.3 | 12 of 19 |
| WEATHER_FORECAST_GENERAL | 19 of 19 | 0.7 | 1.1 | 8 of 19 |
| WEATHER_FORECAST_VERIFY_GENERAL | 19 of 19 | 0.5 | 8.8 | 0 of 19 |

## Calls without an answer

None.
