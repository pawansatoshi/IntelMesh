# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

80 of our own test calls in 4 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-25T08:09:30+00:00. Commits: 2e6b18d, 41584ed.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 80 of 80 | 0.6 | 3.3 | 55 of 80 |
| ACADEMIC_SEARCH_GENERAL | 4 of 4 | 10.2 | 13.4 | 0 of 4 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 4 of 4 | 0.8 | 1.0 | 4 of 4 |
| CURRENCY_EXCHANGE_CONVERT | 4 of 4 | 0.3 | 0.6 | 4 of 4 |
| CVE_LOOKUP_CVSS | 4 of 4 | 0.6 | 0.7 | 4 of 4 |
| DNS_RECORD_LOOKUP_GENERAL | 4 of 4 | 0.1 | 0.2 | 4 of 4 |
| FX_NOW_CAD | 4 of 4 | 0.8 | 1.4 | 4 of 4 |
| FX_NOW_EUR | 4 of 4 | 0.7 | 0.9 | 4 of 4 |
| FX_NOW_SEK | 4 of 4 | 0.6 | 0.6 | 4 of 4 |
| GRID_POWER_PRICE_GENERAL | 4 of 4 | 0.8 | 1.0 | 0 of 4 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 4 of 4 | 0.2 | 0.4 | 0 of 4 |
| MINING_HASHPRICE_VERIFY_GENERAL | 4 of 4 | 0.8 | 1.7 | 4 of 4 |
| STORM_ALERT_GENERAL | 4 of 4 | 0.9 | 1.8 | 4 of 4 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 4 of 4 | 0.6 | 0.8 | 4 of 4 |
| TRAVEL_DISRUPTION_GENERAL | 4 of 4 | 0.1 | 0.1 | 0 of 4 |
| VENDOR_VERIFY_GENERAL | 4 of 4 | 1.1 | 2.2 | 4 of 4 |
| VULNERABILITY_TRIAGE_GENERAL | 4 of 4 | 0.4 | 1.1 | 4 of 4 |
| WALLET_BALANCE_CHECK_GENERAL | 4 of 4 | 1.1 | 1.3 | 4 of 4 |
| WEATHER_CHECK_TEMPERATURE | 4 of 4 | 0.8 | 3.3 | 2 of 4 |
| WEATHER_FORECAST_GENERAL | 4 of 4 | 0.7 | 0.8 | 1 of 4 |
| WEATHER_FORECAST_VERIFY_GENERAL | 4 of 4 | 0.5 | 1.0 | 0 of 4 |

## Calls without an answer

None.
