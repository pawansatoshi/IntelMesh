# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

300 of our own test calls in 15 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-27T23:19:09+00:00. Commits: 2e6b18d, 41584ed, f660d3f.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 300 of 300 | 0.7 | 4.3 | 212 of 300 |
| ACADEMIC_SEARCH_GENERAL | 15 of 15 | 5.5 | 13.4 | 1 of 15 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 15 of 15 | 0.9 | 1.2 | 15 of 15 |
| CURRENCY_EXCHANGE_CONVERT | 15 of 15 | 0.1 | 0.9 | 15 of 15 |
| CVE_LOOKUP_CVSS | 15 of 15 | 0.6 | 1.7 | 15 of 15 |
| DNS_RECORD_LOOKUP_GENERAL | 15 of 15 | 0.1 | 0.2 | 15 of 15 |
| FX_NOW_CAD | 15 of 15 | 0.6 | 1.4 | 15 of 15 |
| FX_NOW_EUR | 15 of 15 | 0.7 | 1.3 | 15 of 15 |
| FX_NOW_SEK | 15 of 15 | 0.5 | 0.8 | 15 of 15 |
| GRID_POWER_PRICE_GENERAL | 15 of 15 | 0.8 | 1.2 | 0 of 15 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 15 of 15 | 0.2 | 0.9 | 0 of 15 |
| MINING_HASHPRICE_VERIFY_GENERAL | 15 of 15 | 1.1 | 5.9 | 15 of 15 |
| STORM_ALERT_GENERAL | 15 of 15 | 0.8 | 1.8 | 15 of 15 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 15 of 15 | 0.7 | 0.8 | 15 of 15 |
| TRAVEL_DISRUPTION_GENERAL | 15 of 15 | 0.1 | 0.2 | 0 of 15 |
| VENDOR_VERIFY_GENERAL | 15 of 15 | 0.9 | 2.2 | 15 of 15 |
| VULNERABILITY_TRIAGE_GENERAL | 15 of 15 | 0.5 | 2.0 | 15 of 15 |
| WALLET_BALANCE_CHECK_GENERAL | 15 of 15 | 1.0 | 1.5 | 15 of 15 |
| WEATHER_CHECK_TEMPERATURE | 15 of 15 | 0.8 | 3.3 | 10 of 15 |
| WEATHER_FORECAST_GENERAL | 15 of 15 | 0.8 | 1.1 | 6 of 15 |
| WEATHER_FORECAST_VERIFY_GENERAL | 15 of 15 | 0.5 | 8.8 | 0 of 15 |

## Calls without an answer

None.
