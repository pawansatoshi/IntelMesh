# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

180 of our own test calls in 9 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-26T15:56:00+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 180 of 180 | 0.7 | 3.3 | 125 of 180 |
| ACADEMIC_SEARCH_GENERAL | 9 of 9 | 5.7 | 13.4 | 0 of 9 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 9 of 9 | 0.9 | 1.2 | 9 of 9 |
| CURRENCY_EXCHANGE_CONVERT | 9 of 9 | 0.1 | 0.6 | 9 of 9 |
| CVE_LOOKUP_CVSS | 9 of 9 | 0.6 | 0.9 | 9 of 9 |
| DNS_RECORD_LOOKUP_GENERAL | 9 of 9 | 0.1 | 0.2 | 9 of 9 |
| FX_NOW_CAD | 9 of 9 | 0.7 | 1.4 | 9 of 9 |
| FX_NOW_EUR | 9 of 9 | 0.7 | 1.3 | 9 of 9 |
| FX_NOW_SEK | 9 of 9 | 0.5 | 0.8 | 9 of 9 |
| GRID_POWER_PRICE_GENERAL | 9 of 9 | 0.8 | 1.0 | 0 of 9 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 9 of 9 | 0.2 | 0.4 | 0 of 9 |
| MINING_HASHPRICE_VERIFY_GENERAL | 9 of 9 | 0.9 | 1.7 | 9 of 9 |
| STORM_ALERT_GENERAL | 9 of 9 | 0.8 | 1.8 | 9 of 9 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 9 of 9 | 0.7 | 0.8 | 9 of 9 |
| TRAVEL_DISRUPTION_GENERAL | 9 of 9 | 0.1 | 0.1 | 0 of 9 |
| VENDOR_VERIFY_GENERAL | 9 of 9 | 0.9 | 2.2 | 9 of 9 |
| VULNERABILITY_TRIAGE_GENERAL | 9 of 9 | 0.6 | 2.0 | 9 of 9 |
| WALLET_BALANCE_CHECK_GENERAL | 9 of 9 | 1.0 | 1.5 | 9 of 9 |
| WEATHER_CHECK_TEMPERATURE | 9 of 9 | 0.8 | 3.3 | 4 of 9 |
| WEATHER_FORECAST_GENERAL | 9 of 9 | 0.7 | 1.1 | 4 of 9 |
| WEATHER_FORECAST_VERIFY_GENERAL | 9 of 9 | 0.5 | 1.0 | 0 of 9 |

## Calls without an answer

None.
