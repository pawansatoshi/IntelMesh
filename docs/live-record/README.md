# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

660 of our own test calls in 33 runs, from 2026-12-24T09:06:56+00:00 to 2027-01-02T08:34:46+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 660 of 660 | 0.7 | 4.4 | 475 of 660 |
| ACADEMIC_SEARCH_GENERAL | 33 of 33 | 5.4 | 12.0 | 8 of 33 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 33 of 33 | 0.9 | 1.1 | 33 of 33 |
| CURRENCY_EXCHANGE_CONVERT | 33 of 33 | 0.1 | 0.9 | 33 of 33 |
| CVE_LOOKUP_CVSS | 33 of 33 | 0.6 | 2.0 | 33 of 33 |
| DNS_RECORD_LOOKUP_GENERAL | 33 of 33 | 0.1 | 0.2 | 33 of 33 |
| FX_NOW_CAD | 33 of 33 | 0.5 | 1.2 | 33 of 33 |
| FX_NOW_EUR | 33 of 33 | 0.7 | 1.0 | 33 of 33 |
| FX_NOW_SEK | 33 of 33 | 0.5 | 0.8 | 33 of 33 |
| GRID_POWER_PRICE_GENERAL | 33 of 33 | 0.8 | 1.3 | 0 of 33 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 33 of 33 | 0.2 | 1.0 | 0 of 33 |
| MINING_HASHPRICE_VERIFY_GENERAL | 33 of 33 | 1.1 | 3.2 | 33 of 33 |
| STORM_ALERT_GENERAL | 33 of 33 | 0.8 | 4.4 | 32 of 33 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 33 of 33 | 0.7 | 0.9 | 33 of 33 |
| TRAVEL_DISRUPTION_GENERAL | 33 of 33 | 0.1 | 0.3 | 0 of 33 |
| VENDOR_VERIFY_GENERAL | 33 of 33 | 1.2 | 5.3 | 33 of 33 |
| VULNERABILITY_TRIAGE_GENERAL | 33 of 33 | 0.6 | 2.0 | 33 of 33 |
| WALLET_BALANCE_CHECK_GENERAL | 33 of 33 | 1.0 | 1.5 | 33 of 33 |
| WEATHER_CHECK_TEMPERATURE | 33 of 33 | 0.8 | 3.3 | 21 of 33 |
| WEATHER_FORECAST_GENERAL | 33 of 33 | 0.7 | 1.0 | 14 of 33 |
| WEATHER_FORECAST_VERIFY_GENERAL | 33 of 33 | 1.0 | 8.8 | 4 of 33 |

## Calls without an answer

None.
