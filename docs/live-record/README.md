# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

220 of our own test calls in 11 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-27T00:08:46+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 220 of 220 | 0.7 | 4.9 | 155 of 220 |
| ACADEMIC_SEARCH_GENERAL | 11 of 11 | 5.6 | 13.4 | 1 of 11 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 11 of 11 | 0.8 | 1.2 | 11 of 11 |
| CURRENCY_EXCHANGE_CONVERT | 11 of 11 | 0.1 | 0.6 | 11 of 11 |
| CVE_LOOKUP_CVSS | 11 of 11 | 0.6 | 1.7 | 11 of 11 |
| DNS_RECORD_LOOKUP_GENERAL | 11 of 11 | 0.1 | 0.2 | 11 of 11 |
| FX_NOW_CAD | 11 of 11 | 0.6 | 1.4 | 11 of 11 |
| FX_NOW_EUR | 11 of 11 | 0.7 | 1.3 | 11 of 11 |
| FX_NOW_SEK | 11 of 11 | 0.5 | 0.8 | 11 of 11 |
| GRID_POWER_PRICE_GENERAL | 11 of 11 | 0.8 | 1.2 | 0 of 11 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 11 of 11 | 0.2 | 0.4 | 0 of 11 |
| MINING_HASHPRICE_VERIFY_GENERAL | 11 of 11 | 1.1 | 5.9 | 11 of 11 |
| STORM_ALERT_GENERAL | 11 of 11 | 0.8 | 1.8 | 11 of 11 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 11 of 11 | 0.7 | 0.8 | 11 of 11 |
| TRAVEL_DISRUPTION_GENERAL | 11 of 11 | 0.1 | 0.2 | 0 of 11 |
| VENDOR_VERIFY_GENERAL | 11 of 11 | 0.9 | 2.2 | 11 of 11 |
| VULNERABILITY_TRIAGE_GENERAL | 11 of 11 | 0.6 | 2.0 | 11 of 11 |
| WALLET_BALANCE_CHECK_GENERAL | 11 of 11 | 1.0 | 1.5 | 11 of 11 |
| WEATHER_CHECK_TEMPERATURE | 11 of 11 | 0.8 | 3.3 | 6 of 11 |
| WEATHER_FORECAST_GENERAL | 11 of 11 | 0.7 | 1.1 | 5 of 11 |
| WEATHER_FORECAST_VERIFY_GENERAL | 11 of 11 | 0.5 | 8.8 | 0 of 11 |

## Calls without an answer

None.
