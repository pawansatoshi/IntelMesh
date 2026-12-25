# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

60 of our own test calls in 3 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-25T00:52:11+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 60 of 60 | 0.6 | 2.2 | 42 of 60 |
| ACADEMIC_SEARCH_GENERAL | 3 of 3 | 12.0 | 13.4 | 0 of 3 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 3 of 3 | 0.8 | 1.0 | 3 of 3 |
| CURRENCY_EXCHANGE_CONVERT | 3 of 3 | 0.1 | 0.6 | 3 of 3 |
| CVE_LOOKUP_CVSS | 3 of 3 | 0.6 | 0.7 | 3 of 3 |
| DNS_RECORD_LOOKUP_GENERAL | 3 of 3 | 0.1 | 0.2 | 3 of 3 |
| FX_NOW_CAD | 3 of 3 | 1.1 | 1.4 | 3 of 3 |
| FX_NOW_EUR | 3 of 3 | 0.7 | 0.9 | 3 of 3 |
| FX_NOW_SEK | 3 of 3 | 0.6 | 0.6 | 3 of 3 |
| GRID_POWER_PRICE_GENERAL | 3 of 3 | 0.9 | 1.0 | 0 of 3 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 3 of 3 | 0.2 | 0.4 | 0 of 3 |
| MINING_HASHPRICE_VERIFY_GENERAL | 3 of 3 | 0.5 | 1.1 | 3 of 3 |
| STORM_ALERT_GENERAL | 3 of 3 | 0.9 | 1.8 | 3 of 3 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 3 of 3 | 0.6 | 0.8 | 3 of 3 |
| TRAVEL_DISRUPTION_GENERAL | 3 of 3 | 0.1 | 0.1 | 0 of 3 |
| VENDOR_VERIFY_GENERAL | 3 of 3 | 1.3 | 2.2 | 3 of 3 |
| VULNERABILITY_TRIAGE_GENERAL | 3 of 3 | 0.6 | 1.1 | 3 of 3 |
| WALLET_BALANCE_CHECK_GENERAL | 3 of 3 | 1.1 | 1.3 | 3 of 3 |
| WEATHER_CHECK_TEMPERATURE | 3 of 3 | 0.8 | 0.8 | 2 of 3 |
| WEATHER_FORECAST_GENERAL | 3 of 3 | 0.6 | 0.8 | 1 of 3 |
| WEATHER_FORECAST_VERIFY_GENERAL | 3 of 3 | 0.5 | 1.0 | 0 of 3 |

## Calls without an answer

None.
