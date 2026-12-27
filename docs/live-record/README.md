# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

280 of our own test calls in 14 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-27T19:12:58+00:00. Commits: 2e6b18d, 41584ed, f660d3f.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 280 of 280 | 0.7 | 4.3 | 198 of 280 |
| ACADEMIC_SEARCH_GENERAL | 14 of 14 | 5.5 | 13.4 | 1 of 14 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 14 of 14 | 0.8 | 1.2 | 14 of 14 |
| CURRENCY_EXCHANGE_CONVERT | 14 of 14 | 0.1 | 0.9 | 14 of 14 |
| CVE_LOOKUP_CVSS | 14 of 14 | 0.6 | 1.7 | 14 of 14 |
| DNS_RECORD_LOOKUP_GENERAL | 14 of 14 | 0.1 | 0.2 | 14 of 14 |
| FX_NOW_CAD | 14 of 14 | 0.6 | 1.4 | 14 of 14 |
| FX_NOW_EUR | 14 of 14 | 0.7 | 1.3 | 14 of 14 |
| FX_NOW_SEK | 14 of 14 | 0.5 | 0.8 | 14 of 14 |
| GRID_POWER_PRICE_GENERAL | 14 of 14 | 0.8 | 1.2 | 0 of 14 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 14 of 14 | 0.2 | 0.9 | 0 of 14 |
| MINING_HASHPRICE_VERIFY_GENERAL | 14 of 14 | 1.1 | 5.9 | 14 of 14 |
| STORM_ALERT_GENERAL | 14 of 14 | 0.8 | 1.8 | 14 of 14 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 14 of 14 | 0.7 | 0.8 | 14 of 14 |
| TRAVEL_DISRUPTION_GENERAL | 14 of 14 | 0.1 | 0.2 | 0 of 14 |
| VENDOR_VERIFY_GENERAL | 14 of 14 | 0.9 | 2.2 | 14 of 14 |
| VULNERABILITY_TRIAGE_GENERAL | 14 of 14 | 0.5 | 2.0 | 14 of 14 |
| WALLET_BALANCE_CHECK_GENERAL | 14 of 14 | 1.1 | 1.5 | 14 of 14 |
| WEATHER_CHECK_TEMPERATURE | 14 of 14 | 0.8 | 3.3 | 9 of 14 |
| WEATHER_FORECAST_GENERAL | 14 of 14 | 0.8 | 1.1 | 6 of 14 |
| WEATHER_FORECAST_VERIFY_GENERAL | 14 of 14 | 0.5 | 8.8 | 0 of 14 |

## Calls without an answer

None.
