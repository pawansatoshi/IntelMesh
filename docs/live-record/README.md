# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

640 of our own test calls in 32 runs, from 2026-12-24T09:06:56+00:00 to 2027-01-02T01:43:45+00:00. Commits: 2e6b18d, 41584ed, f660d3f, 213454f, 9e90028, ffd10e5, 683fa4a.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 640 of 640 | 0.7 | 4.3 | 462 of 640 |
| ACADEMIC_SEARCH_GENERAL | 32 of 32 | 5.4 | 12.0 | 8 of 32 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 32 of 32 | 0.9 | 1.1 | 32 of 32 |
| CURRENCY_EXCHANGE_CONVERT | 32 of 32 | 0.1 | 0.9 | 32 of 32 |
| CVE_LOOKUP_CVSS | 32 of 32 | 0.6 | 2.0 | 32 of 32 |
| DNS_RECORD_LOOKUP_GENERAL | 32 of 32 | 0.1 | 0.2 | 32 of 32 |
| FX_NOW_CAD | 32 of 32 | 0.5 | 1.2 | 32 of 32 |
| FX_NOW_EUR | 32 of 32 | 0.7 | 1.0 | 32 of 32 |
| FX_NOW_SEK | 32 of 32 | 0.5 | 0.8 | 32 of 32 |
| GRID_POWER_PRICE_GENERAL | 32 of 32 | 0.8 | 1.3 | 0 of 32 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 32 of 32 | 0.2 | 1.0 | 0 of 32 |
| MINING_HASHPRICE_VERIFY_GENERAL | 32 of 32 | 1.1 | 3.2 | 32 of 32 |
| STORM_ALERT_GENERAL | 32 of 32 | 0.8 | 4.4 | 32 of 32 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 32 of 32 | 0.7 | 0.9 | 32 of 32 |
| TRAVEL_DISRUPTION_GENERAL | 32 of 32 | 0.1 | 0.3 | 0 of 32 |
| VENDOR_VERIFY_GENERAL | 32 of 32 | 1.2 | 5.3 | 32 of 32 |
| VULNERABILITY_TRIAGE_GENERAL | 32 of 32 | 0.6 | 2.0 | 32 of 32 |
| WALLET_BALANCE_CHECK_GENERAL | 32 of 32 | 1.0 | 1.5 | 32 of 32 |
| WEATHER_CHECK_TEMPERATURE | 32 of 32 | 0.8 | 3.3 | 21 of 32 |
| WEATHER_FORECAST_GENERAL | 32 of 32 | 0.7 | 1.0 | 14 of 32 |
| WEATHER_FORECAST_VERIFY_GENERAL | 32 of 32 | 0.8 | 7.6 | 3 of 32 |

## Calls without an answer

None.
