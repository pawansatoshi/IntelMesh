# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

240 of our own test calls in 12 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-27T06:38:31+00:00. Commits: 2e6b18d, 41584ed, f660d3f.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 240 of 240 | 0.7 | 4.3 | 169 of 240 |
| ACADEMIC_SEARCH_GENERAL | 12 of 12 | 5.5 | 13.4 | 1 of 12 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 12 of 12 | 0.8 | 1.2 | 12 of 12 |
| CURRENCY_EXCHANGE_CONVERT | 12 of 12 | 0.1 | 0.6 | 12 of 12 |
| CVE_LOOKUP_CVSS | 12 of 12 | 0.6 | 1.7 | 12 of 12 |
| DNS_RECORD_LOOKUP_GENERAL | 12 of 12 | 0.1 | 0.2 | 12 of 12 |
| FX_NOW_CAD | 12 of 12 | 0.6 | 1.4 | 12 of 12 |
| FX_NOW_EUR | 12 of 12 | 0.7 | 1.3 | 12 of 12 |
| FX_NOW_SEK | 12 of 12 | 0.5 | 0.8 | 12 of 12 |
| GRID_POWER_PRICE_GENERAL | 12 of 12 | 0.8 | 1.2 | 0 of 12 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 12 of 12 | 0.2 | 0.4 | 0 of 12 |
| MINING_HASHPRICE_VERIFY_GENERAL | 12 of 12 | 1.1 | 5.9 | 12 of 12 |
| STORM_ALERT_GENERAL | 12 of 12 | 0.8 | 1.8 | 12 of 12 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 12 of 12 | 0.7 | 0.8 | 12 of 12 |
| TRAVEL_DISRUPTION_GENERAL | 12 of 12 | 0.1 | 0.2 | 0 of 12 |
| VENDOR_VERIFY_GENERAL | 12 of 12 | 0.9 | 2.2 | 12 of 12 |
| VULNERABILITY_TRIAGE_GENERAL | 12 of 12 | 0.5 | 2.0 | 12 of 12 |
| WALLET_BALANCE_CHECK_GENERAL | 12 of 12 | 1.0 | 1.5 | 12 of 12 |
| WEATHER_CHECK_TEMPERATURE | 12 of 12 | 0.8 | 3.3 | 7 of 12 |
| WEATHER_FORECAST_GENERAL | 12 of 12 | 0.7 | 1.1 | 5 of 12 |
| WEATHER_FORECAST_VERIFY_GENERAL | 12 of 12 | 0.5 | 8.8 | 0 of 12 |

## Calls without an answer

None.
