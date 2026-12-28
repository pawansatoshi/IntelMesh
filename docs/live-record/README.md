# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

320 of our own test calls in 16 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-28T03:23:45+00:00. Commits: 2e6b18d, 41584ed, f660d3f.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 320 of 320 | 0.7 | 4.3 | 227 of 320 |
| ACADEMIC_SEARCH_GENERAL | 16 of 16 | 5.5 | 13.4 | 1 of 16 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 16 of 16 | 0.8 | 1.2 | 16 of 16 |
| CURRENCY_EXCHANGE_CONVERT | 16 of 16 | 0.1 | 0.9 | 16 of 16 |
| CVE_LOOKUP_CVSS | 16 of 16 | 0.6 | 1.7 | 16 of 16 |
| DNS_RECORD_LOOKUP_GENERAL | 16 of 16 | 0.1 | 0.2 | 16 of 16 |
| FX_NOW_CAD | 16 of 16 | 0.6 | 1.4 | 16 of 16 |
| FX_NOW_EUR | 16 of 16 | 0.7 | 1.3 | 16 of 16 |
| FX_NOW_SEK | 16 of 16 | 0.3 | 0.8 | 16 of 16 |
| GRID_POWER_PRICE_GENERAL | 16 of 16 | 0.8 | 1.2 | 0 of 16 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 16 of 16 | 0.2 | 0.9 | 0 of 16 |
| MINING_HASHPRICE_VERIFY_GENERAL | 16 of 16 | 1.1 | 5.9 | 16 of 16 |
| STORM_ALERT_GENERAL | 16 of 16 | 0.8 | 1.8 | 16 of 16 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 16 of 16 | 0.7 | 0.8 | 16 of 16 |
| TRAVEL_DISRUPTION_GENERAL | 16 of 16 | 0.1 | 0.2 | 0 of 16 |
| VENDOR_VERIFY_GENERAL | 16 of 16 | 1.0 | 3.2 | 16 of 16 |
| VULNERABILITY_TRIAGE_GENERAL | 16 of 16 | 0.5 | 2.0 | 16 of 16 |
| WALLET_BALANCE_CHECK_GENERAL | 16 of 16 | 1.0 | 1.5 | 16 of 16 |
| WEATHER_CHECK_TEMPERATURE | 16 of 16 | 0.8 | 3.3 | 11 of 16 |
| WEATHER_FORECAST_GENERAL | 16 of 16 | 0.8 | 1.1 | 7 of 16 |
| WEATHER_FORECAST_VERIFY_GENERAL | 16 of 16 | 0.5 | 8.8 | 0 of 16 |

## Calls without an answer

None.
