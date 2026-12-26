# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

200 of our own test calls in 10 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-26T20:30:18+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 200 of 200 | 0.6 | 3.3 | 140 of 200 |
| ACADEMIC_SEARCH_GENERAL | 10 of 10 | 5.7 | 13.4 | 1 of 10 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 10 of 10 | 0.8 | 1.2 | 10 of 10 |
| CURRENCY_EXCHANGE_CONVERT | 10 of 10 | 0.1 | 0.6 | 10 of 10 |
| CVE_LOOKUP_CVSS | 10 of 10 | 0.6 | 0.9 | 10 of 10 |
| DNS_RECORD_LOOKUP_GENERAL | 10 of 10 | 0.1 | 0.2 | 10 of 10 |
| FX_NOW_CAD | 10 of 10 | 0.6 | 1.4 | 10 of 10 |
| FX_NOW_EUR | 10 of 10 | 0.7 | 1.3 | 10 of 10 |
| FX_NOW_SEK | 10 of 10 | 0.5 | 0.8 | 10 of 10 |
| GRID_POWER_PRICE_GENERAL | 10 of 10 | 0.8 | 1.2 | 0 of 10 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 10 of 10 | 0.2 | 0.4 | 0 of 10 |
| MINING_HASHPRICE_VERIFY_GENERAL | 10 of 10 | 1.0 | 5.9 | 10 of 10 |
| STORM_ALERT_GENERAL | 10 of 10 | 0.8 | 1.8 | 10 of 10 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 10 of 10 | 0.7 | 0.8 | 10 of 10 |
| TRAVEL_DISRUPTION_GENERAL | 10 of 10 | 0.1 | 0.2 | 0 of 10 |
| VENDOR_VERIFY_GENERAL | 10 of 10 | 0.9 | 2.2 | 10 of 10 |
| VULNERABILITY_TRIAGE_GENERAL | 10 of 10 | 0.5 | 2.0 | 10 of 10 |
| WALLET_BALANCE_CHECK_GENERAL | 10 of 10 | 1.1 | 1.5 | 10 of 10 |
| WEATHER_CHECK_TEMPERATURE | 10 of 10 | 0.8 | 3.3 | 5 of 10 |
| WEATHER_FORECAST_GENERAL | 10 of 10 | 0.7 | 1.1 | 4 of 10 |
| WEATHER_FORECAST_VERIFY_GENERAL | 10 of 10 | 0.5 | 1.0 | 0 of 10 |

## Calls without an answer

None.
