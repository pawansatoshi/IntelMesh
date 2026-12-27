# Record of the live service

Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.

260 of our own test calls in 13 runs, from 2026-12-24T09:06:56+00:00 to 2026-12-27T14:02:35+00:00. Commits: 2e6b18d, 41584ed, f660d3f.

These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.

| Question type | Answered | Median | 95 of 100 within | Two sources agreed |
|---|---:|---:|---:|---:|
| **All** | 260 of 260 | 0.7 | 4.9 | 184 of 260 |
| ACADEMIC_SEARCH_GENERAL | 13 of 13 | 5.6 | 13.4 | 1 of 13 |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 13 of 13 | 0.8 | 1.2 | 13 of 13 |
| CURRENCY_EXCHANGE_CONVERT | 13 of 13 | 0.1 | 0.6 | 13 of 13 |
| CVE_LOOKUP_CVSS | 13 of 13 | 0.6 | 1.7 | 13 of 13 |
| DNS_RECORD_LOOKUP_GENERAL | 13 of 13 | 0.1 | 0.2 | 13 of 13 |
| FX_NOW_CAD | 13 of 13 | 0.6 | 1.4 | 13 of 13 |
| FX_NOW_EUR | 13 of 13 | 0.7 | 1.3 | 13 of 13 |
| FX_NOW_SEK | 13 of 13 | 0.5 | 0.8 | 13 of 13 |
| GRID_POWER_PRICE_GENERAL | 13 of 13 | 0.8 | 1.2 | 0 of 13 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 13 of 13 | 0.2 | 0.4 | 0 of 13 |
| MINING_HASHPRICE_VERIFY_GENERAL | 13 of 13 | 1.2 | 5.9 | 13 of 13 |
| STORM_ALERT_GENERAL | 13 of 13 | 0.8 | 1.8 | 13 of 13 |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 13 of 13 | 0.7 | 0.8 | 13 of 13 |
| TRAVEL_DISRUPTION_GENERAL | 13 of 13 | 0.1 | 0.2 | 0 of 13 |
| VENDOR_VERIFY_GENERAL | 13 of 13 | 0.9 | 2.2 | 13 of 13 |
| VULNERABILITY_TRIAGE_GENERAL | 13 of 13 | 0.5 | 2.0 | 13 of 13 |
| WALLET_BALANCE_CHECK_GENERAL | 13 of 13 | 1.0 | 1.5 | 13 of 13 |
| WEATHER_CHECK_TEMPERATURE | 13 of 13 | 0.8 | 3.3 | 8 of 13 |
| WEATHER_FORECAST_GENERAL | 13 of 13 | 0.7 | 1.1 | 6 of 13 |
| WEATHER_FORECAST_VERIFY_GENERAL | 13 of 13 | 0.5 | 8.8 | 0 of 13 |

## Calls without an answer

None.
