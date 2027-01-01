# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

580 of our own test calls in 29 runs, from 2026-12-24T09:06:56+00:00 to 2027-01-01T03:18:17+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 580 of 580 | 0.7 | 4.4 | 417 of 580 |
| ACADEMIC_SEARCH_GENERAL | 29 of 29 | 5.4 | 12.0 | 5 of 29 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 29 of 29 | 0.9 | 1.1 | 29 of 29 |
| CURRENCY_EXCHANGE_CONVERT | 29 of 29 | 0.1 | 0.9 | 29 of 29 |
| CVE_LOOKUP_CVSS | 29 of 29 | 0.6 | 1.8 | 29 of 29 |
| DNS_RECORD_LOOKUP_GENERAL | 29 of 29 | 0.1 | 0.2 | 29 of 29 |
| FX_NOW_CAD | 29 of 29 | 0.5 | 1.2 | 29 of 29 |
| FX_NOW_EUR | 29 of 29 | 0.7 | 1.0 | 29 of 29 |
| FX_NOW_SEK | 29 of 29 | 0.5 | 0.8 | 29 of 29 |
| GRID_POWER_PRICE_GENERAL | 29 of 29 | 0.8 | 1.2 | 0 of 29 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 29 of 29 | 0.2 | 1.0 | 0 of 29 |
| MINING_HASHPRICE_VERIFY_GENERAL | 29 of 29 | 1.1 | 3.2 | 29 of 29 |
| STORM_ALERT_GENERAL | 29 of 29 | 0.8 | 4.4 | 29 of 29 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 29 of 29 | 0.7 | 0.8 | 29 of 29 |
| TRAVEL_DISRUPTION_GENERAL | 29 of 29 | 0.1 | 0.3 | 0 of 29 |
| VENDOR_VERIFY_GENERAL | 29 of 29 | 1.2 | 5.3 | 29 of 29 |
| VULNERABILITY_TRIAGE_GENERAL | 29 of 29 | 0.5 | 2.0 | 29 of 29 |
| WALLET_BALANCE_CHECK_GENERAL | 29 of 29 | 1.0 | 1.5 | 29 of 29 |
| WEATHER_CHECK_TEMPERATURE | 29 of 29 | 0.8 | 3.3 | 19 of 29 |
| WEATHER_FORECAST_GENERAL | 29 of 29 | 0.7 | 1.0 | 13 of 29 |
| WEATHER_FORECAST_VERIFY_GENERAL | 29 of 29 | 0.6 | 7.6 | 3 of 29 |

## Calls without an answer

None.
