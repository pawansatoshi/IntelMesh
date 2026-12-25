# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

100 of our own test calls in 5 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-25T16:00:38+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 100 of 100 | 0.6 | 3.3 | 69 of 100 |
| ACADEMIC_SEARCH_GENERAL | 5 of 5 | 8.5 | 13.4 | 0 of 5 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 5 of 5 | 0.8 | 1.0 | 5 of 5 |
| CURRENCY_EXCHANGE_CONVERT | 5 of 5 | 0.5 | 0.6 | 5 of 5 |
| CVE_LOOKUP_CVSS | 5 of 5 | 0.5 | 0.7 | 5 of 5 |
| DNS_RECORD_LOOKUP_GENERAL | 5 of 5 | 0.1 | 0.2 | 5 of 5 |
| FX_NOW_CAD | 5 of 5 | 0.6 | 1.4 | 5 of 5 |
| FX_NOW_EUR | 5 of 5 | 0.7 | 0.9 | 5 of 5 |
| FX_NOW_SEK | 5 of 5 | 0.5 | 0.6 | 5 of 5 |
| GRID_POWER_PRICE_GENERAL | 5 of 5 | 0.8 | 1.0 | 0 of 5 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 5 of 5 | 0.2 | 0.4 | 0 of 5 |
| MINING_HASHPRICE_VERIFY_GENERAL | 5 of 5 | 1.1 | 1.7 | 5 of 5 |
| STORM_ALERT_GENERAL | 5 of 5 | 0.9 | 1.8 | 5 of 5 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 5 of 5 | 0.6 | 0.8 | 5 of 5 |
| TRAVEL_DISRUPTION_GENERAL | 5 of 5 | 0.1 | 0.1 | 0 of 5 |
| VENDOR_VERIFY_GENERAL | 5 of 5 | 0.9 | 2.2 | 5 of 5 |
| VULNERABILITY_TRIAGE_GENERAL | 5 of 5 | 0.6 | 2.0 | 5 of 5 |
| WALLET_BALANCE_CHECK_GENERAL | 5 of 5 | 1.1 | 1.5 | 5 of 5 |
| WEATHER_CHECK_TEMPERATURE | 5 of 5 | 0.8 | 3.3 | 2 of 5 |
| WEATHER_FORECAST_GENERAL | 5 of 5 | 0.7 | 1.1 | 2 of 5 |
| WEATHER_FORECAST_VERIFY_GENERAL | 5 of 5 | 0.5 | 1.0 | 0 of 5 |

## Calls without an answer

None.
