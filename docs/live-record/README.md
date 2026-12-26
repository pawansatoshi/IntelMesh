# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

160 of our own test calls in 8 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-26T09:08:22+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 160 of 160 | 0.7 | 3.3 | 111 of 160 |
| ACADEMIC_SEARCH_GENERAL | 8 of 8 | 5.9 | 13.4 | 0 of 8 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 8 of 8 | 0.9 | 1.2 | 8 of 8 |
| CURRENCY_EXCHANGE_CONVERT | 8 of 8 | 0.1 | 0.6 | 8 of 8 |
| CVE_LOOKUP_CVSS | 8 of 8 | 0.6 | 0.9 | 8 of 8 |
| DNS_RECORD_LOOKUP_GENERAL | 8 of 8 | 0.1 | 0.2 | 8 of 8 |
| FX_NOW_CAD | 8 of 8 | 0.6 | 1.4 | 8 of 8 |
| FX_NOW_EUR | 8 of 8 | 0.7 | 1.3 | 8 of 8 |
| FX_NOW_SEK | 8 of 8 | 0.6 | 0.8 | 8 of 8 |
| GRID_POWER_PRICE_GENERAL | 8 of 8 | 0.8 | 1.0 | 0 of 8 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 8 of 8 | 0.2 | 0.4 | 0 of 8 |
| MINING_HASHPRICE_VERIFY_GENERAL | 8 of 8 | 0.8 | 1.7 | 8 of 8 |
| STORM_ALERT_GENERAL | 8 of 8 | 0.8 | 1.8 | 8 of 8 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 8 of 8 | 0.7 | 0.8 | 8 of 8 |
| TRAVEL_DISRUPTION_GENERAL | 8 of 8 | 0.1 | 0.1 | 0 of 8 |
| VENDOR_VERIFY_GENERAL | 8 of 8 | 0.9 | 2.2 | 8 of 8 |
| VULNERABILITY_TRIAGE_GENERAL | 8 of 8 | 0.5 | 2.0 | 8 of 8 |
| WALLET_BALANCE_CHECK_GENERAL | 8 of 8 | 1.1 | 1.5 | 8 of 8 |
| WEATHER_CHECK_TEMPERATURE | 8 of 8 | 0.8 | 3.3 | 4 of 8 |
| WEATHER_FORECAST_GENERAL | 8 of 8 | 0.8 | 1.1 | 3 of 8 |
| WEATHER_FORECAST_VERIFY_GENERAL | 8 of 8 | 0.5 | 1.0 | 0 of 8 |

## Calls without an answer

None.
