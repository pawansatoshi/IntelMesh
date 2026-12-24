# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

40 of our own test calls in 2 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-24T20:18:42+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 40 of 40 | 0.6 | 2.2 | 27 of 40 |
| ACADEMIC_SEARCH_GENERAL | 2 of 2 | 10.9 | 13.4 | 0 of 2 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 2 of 2 | 0.8 | 0.8 | 2 of 2 |
| CURRENCY_EXCHANGE_CONVERT | 2 of 2 | 0.3 | 0.6 | 2 of 2 |
| CVE_LOOKUP_CVSS | 2 of 2 | 0.7 | 0.7 | 2 of 2 |
| DNS_RECORD_LOOKUP_GENERAL | 2 of 2 | 0.1 | 0.2 | 2 of 2 |
| FX_NOW_CAD | 2 of 2 | 0.8 | 1.1 | 2 of 2 |
| FX_NOW_EUR | 2 of 2 | 0.7 | 0.7 | 2 of 2 |
| FX_NOW_SEK | 2 of 2 | 0.3 | 0.6 | 2 of 2 |
| GRID_POWER_PRICE_GENERAL | 2 of 2 | 1.0 | 1.0 | 0 of 2 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 2 of 2 | 0.3 | 0.4 | 0 of 2 |
| MINING_HASHPRICE_VERIFY_GENERAL | 2 of 2 | 0.8 | 1.1 | 2 of 2 |
| STORM_ALERT_GENERAL | 2 of 2 | 0.9 | 0.9 | 2 of 2 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 2 of 2 | 0.5 | 0.6 | 2 of 2 |
| TRAVEL_DISRUPTION_GENERAL | 2 of 2 | 0.1 | 0.1 | 0 of 2 |
| VENDOR_VERIFY_GENERAL | 2 of 2 | 1.5 | 2.2 | 2 of 2 |
| VULNERABILITY_TRIAGE_GENERAL | 2 of 2 | 0.4 | 0.6 | 2 of 2 |
| WALLET_BALANCE_CHECK_GENERAL | 2 of 2 | 1.0 | 1.1 | 2 of 2 |
| WEATHER_CHECK_TEMPERATURE | 2 of 2 | 0.7 | 0.8 | 1 of 2 |
| WEATHER_FORECAST_GENERAL | 2 of 2 | 0.6 | 0.6 | 0 of 2 |
| WEATHER_FORECAST_VERIFY_GENERAL | 2 of 2 | 0.4 | 0.5 | 0 of 2 |

## Calls without an answer

None.
