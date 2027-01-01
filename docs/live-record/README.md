# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

620 of our own test calls in 31 runs, from 2026-12-24T09:06:56+00:00 to 2027-01-01T20:33:15+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 620 of 620 | 0.7 | 4.4 | 446 of 620 |
| ACADEMIC_SEARCH_GENERAL | 31 of 31 | 5.4 | 12.0 | 7 of 31 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 31 of 31 | 0.9 | 1.1 | 31 of 31 |
| CURRENCY_EXCHANGE_CONVERT | 31 of 31 | 0.1 | 0.9 | 31 of 31 |
| CVE_LOOKUP_CVSS | 31 of 31 | 0.6 | 1.8 | 31 of 31 |
| DNS_RECORD_LOOKUP_GENERAL | 31 of 31 | 0.1 | 0.2 | 31 of 31 |
| FX_NOW_CAD | 31 of 31 | 0.5 | 1.2 | 31 of 31 |
| FX_NOW_EUR | 31 of 31 | 0.7 | 1.0 | 31 of 31 |
| FX_NOW_SEK | 31 of 31 | 0.5 | 0.8 | 31 of 31 |
| GRID_POWER_PRICE_GENERAL | 31 of 31 | 0.8 | 1.3 | 0 of 31 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 31 of 31 | 0.2 | 1.0 | 0 of 31 |
| MINING_HASHPRICE_VERIFY_GENERAL | 31 of 31 | 1.1 | 3.2 | 31 of 31 |
| STORM_ALERT_GENERAL | 31 of 31 | 0.8 | 4.4 | 31 of 31 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 31 of 31 | 0.7 | 0.9 | 31 of 31 |
| TRAVEL_DISRUPTION_GENERAL | 31 of 31 | 0.1 | 0.3 | 0 of 31 |
| VENDOR_VERIFY_GENERAL | 31 of 31 | 1.2 | 5.3 | 31 of 31 |
| VULNERABILITY_TRIAGE_GENERAL | 31 of 31 | 0.5 | 2.0 | 31 of 31 |
| WALLET_BALANCE_CHECK_GENERAL | 31 of 31 | 1.0 | 1.5 | 31 of 31 |
| WEATHER_CHECK_TEMPERATURE | 31 of 31 | 0.8 | 3.3 | 20 of 31 |
| WEATHER_FORECAST_GENERAL | 31 of 31 | 0.7 | 1.0 | 13 of 31 |
| WEATHER_FORECAST_VERIFY_GENERAL | 31 of 31 | 0.7 | 7.6 | 3 of 31 |

## Calls without an answer

None.
