# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

20 of our own test calls in 1 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-24T09:07:34+00:00. Commits: 2e6b18d.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 20 of 20 | 0.6 | 1.1 | 13 of 20 |
| ACADEMIC_SEARCH_GENERAL | 1 of 1 | 8.5 | 8.5 | 0 of 1 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 1 of 1 | 0.8 | 0.8 | 1 of 1 |
| CURRENCY_EXCHANGE_CONVERT | 1 of 1 | 0.1 | 0.1 | 1 of 1 |
| CVE_LOOKUP_CVSS | 1 of 1 | 0.6 | 0.6 | 1 of 1 |
| DNS_RECORD_LOOKUP_GENERAL | 1 of 1 | 0.1 | 0.1 | 1 of 1 |
| FX_NOW_CAD | 1 of 1 | 1.1 | 1.1 | 1 of 1 |
| FX_NOW_EUR | 1 of 1 | 0.6 | 0.6 | 1 of 1 |
| FX_NOW_SEK | 1 of 1 | 0.0 | 0.0 | 1 of 1 |
| GRID_POWER_PRICE_GENERAL | 1 of 1 | 1.0 | 1.0 | 0 of 1 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 1 of 1 | 0.2 | 0.2 | 0 of 1 |
| MINING_HASHPRICE_VERIFY_GENERAL | 1 of 1 | 1.1 | 1.1 | 1 of 1 |
| STORM_ALERT_GENERAL | 1 of 1 | 0.8 | 0.8 | 1 of 1 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 1 of 1 | 0.6 | 0.6 | 1 of 1 |
| TRAVEL_DISRUPTION_GENERAL | 1 of 1 | 0.1 | 0.1 | 0 of 1 |
| VENDOR_VERIFY_GENERAL | 1 of 1 | 0.9 | 0.9 | 1 of 1 |
| VULNERABILITY_TRIAGE_GENERAL | 1 of 1 | 0.6 | 0.6 | 1 of 1 |
| WALLET_BALANCE_CHECK_GENERAL | 1 of 1 | 0.8 | 0.8 | 1 of 1 |
| WEATHER_CHECK_TEMPERATURE | 1 of 1 | 0.6 | 0.6 | 0 of 1 |
| WEATHER_FORECAST_GENERAL | 1 of 1 | 0.6 | 0.6 | 0 of 1 |
| WEATHER_FORECAST_VERIFY_GENERAL | 1 of 1 | 0.5 | 0.5 | 0 of 1 |

## Calls without an answer

None.
