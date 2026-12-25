# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

120 of our own test calls in 6 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-25T21:39:30+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 120 of 120 | 0.7 | 3.3 | 82 of 120 |
| ACADEMIC_SEARCH_GENERAL | 6 of 6 | 7.4 | 13.4 | 0 of 6 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 6 of 6 | 0.8 | 1.2 | 6 of 6 |
| CURRENCY_EXCHANGE_CONVERT | 6 of 6 | 0.3 | 0.6 | 6 of 6 |
| CVE_LOOKUP_CVSS | 6 of 6 | 0.6 | 0.9 | 6 of 6 |
| DNS_RECORD_LOOKUP_GENERAL | 6 of 6 | 0.1 | 0.2 | 6 of 6 |
| FX_NOW_CAD | 6 of 6 | 0.5 | 1.4 | 6 of 6 |
| FX_NOW_EUR | 6 of 6 | 0.7 | 1.3 | 6 of 6 |
| FX_NOW_SEK | 6 of 6 | 0.6 | 0.8 | 6 of 6 |
| GRID_POWER_PRICE_GENERAL | 6 of 6 | 0.8 | 1.0 | 0 of 6 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 6 of 6 | 0.2 | 0.4 | 0 of 6 |
| MINING_HASHPRICE_VERIFY_GENERAL | 6 of 6 | 0.9 | 1.7 | 6 of 6 |
| STORM_ALERT_GENERAL | 6 of 6 | 0.9 | 1.8 | 6 of 6 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 6 of 6 | 0.7 | 0.8 | 6 of 6 |
| TRAVEL_DISRUPTION_GENERAL | 6 of 6 | 0.1 | 0.1 | 0 of 6 |
| VENDOR_VERIFY_GENERAL | 6 of 6 | 1.0 | 2.2 | 6 of 6 |
| VULNERABILITY_TRIAGE_GENERAL | 6 of 6 | 0.6 | 2.0 | 6 of 6 |
| WALLET_BALANCE_CHECK_GENERAL | 6 of 6 | 1.2 | 1.5 | 6 of 6 |
| WEATHER_CHECK_TEMPERATURE | 6 of 6 | 0.8 | 3.3 | 2 of 6 |
| WEATHER_FORECAST_GENERAL | 6 of 6 | 0.8 | 1.1 | 2 of 6 |
| WEATHER_FORECAST_VERIFY_GENERAL | 6 of 6 | 0.5 | 1.0 | 0 of 6 |

## Calls without an answer

None.
