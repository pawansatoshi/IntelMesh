# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

140 of our own test calls in 7 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-26T01:49:49+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 140 of 140 | 0.7 | 3.3 | 97 of 140 |
| ACADEMIC_SEARCH_GENERAL | 7 of 7 | 6.3 | 13.4 | 0 of 7 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 7 of 7 | 0.9 | 1.2 | 7 of 7 |
| CURRENCY_EXCHANGE_CONVERT | 7 of 7 | 0.1 | 0.6 | 7 of 7 |
| CVE_LOOKUP_CVSS | 7 of 7 | 0.6 | 0.9 | 7 of 7 |
| DNS_RECORD_LOOKUP_GENERAL | 7 of 7 | 0.1 | 0.2 | 7 of 7 |
| FX_NOW_CAD | 7 of 7 | 0.6 | 1.4 | 7 of 7 |
| FX_NOW_EUR | 7 of 7 | 0.7 | 1.3 | 7 of 7 |
| FX_NOW_SEK | 7 of 7 | 0.5 | 0.8 | 7 of 7 |
| GRID_POWER_PRICE_GENERAL | 7 of 7 | 0.8 | 1.0 | 0 of 7 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 7 of 7 | 0.2 | 0.4 | 0 of 7 |
| MINING_HASHPRICE_VERIFY_GENERAL | 7 of 7 | 0.9 | 1.7 | 7 of 7 |
| STORM_ALERT_GENERAL | 7 of 7 | 0.8 | 1.8 | 7 of 7 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 7 of 7 | 0.7 | 0.8 | 7 of 7 |
| TRAVEL_DISRUPTION_GENERAL | 7 of 7 | 0.1 | 0.1 | 0 of 7 |
| VENDOR_VERIFY_GENERAL | 7 of 7 | 0.9 | 2.2 | 7 of 7 |
| VULNERABILITY_TRIAGE_GENERAL | 7 of 7 | 0.6 | 2.0 | 7 of 7 |
| WALLET_BALANCE_CHECK_GENERAL | 7 of 7 | 1.1 | 1.5 | 7 of 7 |
| WEATHER_CHECK_TEMPERATURE | 7 of 7 | 0.8 | 3.3 | 3 of 7 |
| WEATHER_FORECAST_GENERAL | 7 of 7 | 0.7 | 1.1 | 3 of 7 |
| WEATHER_FORECAST_VERIFY_GENERAL | 7 of 7 | 0.5 | 1.0 | 0 of 7 |

## Calls without an answer

None.
