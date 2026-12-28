# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

340 of our own test calls in 17 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-28T12:32:27+00:00. Commits: 2e6b18d, 41584ed, f660d3f.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 340 of 340 | 0.7 | 4.3 | 241 of 340 |
| ACADEMIC_SEARCH_GENERAL | 17 of 17 | 5.5 | 13.4 | 1 of 17 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 17 of 17 | 0.8 | 1.2 | 17 of 17 |
| CURRENCY_EXCHANGE_CONVERT | 17 of 17 | 0.1 | 0.9 | 17 of 17 |
| CVE_LOOKUP_CVSS | 17 of 17 | 0.6 | 1.7 | 17 of 17 |
| DNS_RECORD_LOOKUP_GENERAL | 17 of 17 | 0.1 | 0.2 | 17 of 17 |
| FX_NOW_CAD | 17 of 17 | 0.5 | 1.4 | 17 of 17 |
| FX_NOW_EUR | 17 of 17 | 0.7 | 1.3 | 17 of 17 |
| FX_NOW_SEK | 17 of 17 | 0.1 | 0.8 | 17 of 17 |
| GRID_POWER_PRICE_GENERAL | 17 of 17 | 0.8 | 1.2 | 0 of 17 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 17 of 17 | 0.2 | 0.9 | 0 of 17 |
| MINING_HASHPRICE_VERIFY_GENERAL | 17 of 17 | 1.1 | 5.9 | 17 of 17 |
| STORM_ALERT_GENERAL | 17 of 17 | 0.7 | 1.8 | 17 of 17 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 17 of 17 | 0.7 | 0.8 | 17 of 17 |
| TRAVEL_DISRUPTION_GENERAL | 17 of 17 | 0.1 | 0.2 | 0 of 17 |
| VENDOR_VERIFY_GENERAL | 17 of 17 | 1.1 | 3.2 | 17 of 17 |
| VULNERABILITY_TRIAGE_GENERAL | 17 of 17 | 0.5 | 2.0 | 17 of 17 |
| WALLET_BALANCE_CHECK_GENERAL | 17 of 17 | 1.0 | 1.5 | 17 of 17 |
| WEATHER_CHECK_TEMPERATURE | 17 of 17 | 0.8 | 3.3 | 11 of 17 |
| WEATHER_FORECAST_GENERAL | 17 of 17 | 0.7 | 1.1 | 8 of 17 |
| WEATHER_FORECAST_VERIFY_GENERAL | 17 of 17 | 0.5 | 8.8 | 0 of 17 |

## Calls without an answer

None.
