# Qualification review · 2026-12-18 UTC
[Rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules) and [workflow](https://github.com/telegraphprotocol/bounties). Deadline 2027-01-01 23:59 UTC. Distinct qualified units count once. Requires 70/100 plus provider quality 24/35 or evaluation validity 28/40. Official entry, reproducible meaningful MCP usage, evidence inventory and demo or equivalent outstanding. Keep restricted material private.

| Mission | Example families in issue | Assessment |
|---|---|---|
| [01 — Exchange](https://github.com/telegraphprotocol/bounties/issues/189) | `SMART_CONTRACT_AUDIT`, `ONCHAIN_METRIC_VERIFY` | Reuse block evidence |
| [02 — Stablecoin](https://github.com/telegraphprotocol/bounties/issues/190) | `CRYPTO_TRANSFER_VERIFY`, `TASK_EXECUTION_QUALITY` | Needs transfer proof |
| [03 — Institutional Markets](https://github.com/telegraphprotocol/bounties/issues/191) | `FINANCIAL_DATA`, `LOAN_INTEREST_RATE_QUOTE` | Licensed feeds needed |
| [04 — Legal](https://github.com/telegraphprotocol/bounties/issues/192) | `REGULATORY_FILING_MONITOR`, `CONTENT_EXTRACTION` | Jurisdictional expertise needed |
| [05 — Conflict Intelligence](https://github.com/telegraphprotocol/bounties/issues/193) | `MEDIA_FORENSIC_VERIFY`, `FACT_CHECK` | Exclude sensitive monitoring |
| [06 — Resources & Agriculture](https://github.com/telegraphprotocol/bounties/issues/194) | `WEATHER_FORECAST_VERIFY`, `SATELLITE_IMAGERY_ANALYSIS` | Sensor reuse |
| [07 — Consumer Platform](https://github.com/telegraphprotocol/bounties/issues/195) | `QUESTION_ANSWERING`, `WEB_SEARCH` | Broad QA competition |
| [08 — Commodities](https://github.com/telegraphprotocol/bounties/issues/196) | `LIVE_PORT_CONGESTION`, `VESSEL_TELEMETRY_VERIFY` | Needs logistics feed |
| [09 — Personal Agent](https://github.com/telegraphprotocol/bounties/issues/197) | `WEB_SEARCH`, `QUESTION_ANSWERING` | User permissions needed |
| [10 — Model Economy](https://github.com/telegraphprotocol/bounties/issues/198) | `LLM_OUTPUT_EVALUATION`, `QUESTION_ANSWERING` | Compare evaluator baselines |
| [11 — Autonomous Systems](https://github.com/telegraphprotocol/bounties/issues/199) | `SATELLITE_IMAGERY_ANALYSIS`, `WEATHER_FORECAST_VERIFY` | Sensor checks |
| [12 — Mining & Power](https://github.com/telegraphprotocol/bounties/issues/200) | `MINING_HASHPRICE_VERIFY`, `GRID_POWER_PRICE` | Facility metering candidate |
| [13 — Asset Management](https://github.com/telegraphprotocol/bounties/issues/201) | `WEB_SEARCH`, `FACT_CHECK` | Needs current filings |
| [14 — Web3 Native & DeFi](https://github.com/telegraphprotocol/bounties/issues/202) | `SMART_CONTRACT_AUDIT`, `WASH_TRADING_DETECTION` | Focus fixed-block evidence |
| [15 — Consumer Automation](https://github.com/telegraphprotocol/bounties/issues/203) | `TRAVEL_DISRUPTION`, `SERVER_UPTIME_MONITOR` | Needs current data |
| [16 — Business & Commerce](https://github.com/telegraphprotocol/bounties/issues/266) | `CORPORATE_REGISTRY_LOOKUP`, `VENDOR_VERIFY` | Verified registries needed |
| [17 — Healthcare & Life Sciences](https://github.com/telegraphprotocol/bounties/issues/267) | `ACADEMIC_SEARCH`, `RESEARCH_QUERY` | Exclude clinical use |
| [18 — Science & Engineering](https://github.com/telegraphprotocol/bounties/issues/268) | `ACADEMIC_SEARCH`, `RESEARCH_QUERY` | Prioritize measurements and repeatability |

Mission 18 participant webinstudio-plugins reports literature, chemistry, weather and sensor work. Self-reported scope only. No independent competitor ranking. Focus on reproducible measurements and errors.

[Published catalogue](https://github.com/telegraphprotocol/bounties/blob/5c8a1ac5d4873844e20d857914013e1755dfb1ff/catalog/intents.json) has 144 families. Selected fields in contracts.json. Live https://devnode.telegraphprotocol.com/engine/v1/intents unavailable. Field names alone cannot establish wire types or runner compatibility. REGRESSION_VERIFY concerns software tests. Trend fitting is local analysis. Sensor verification needs actual feed provenance. On-chain metrics need native balance and nonce at one block. Recheck live schemas, [MCP](https://github.com/telegraphprotocol/telegraph-mcp) and [build documentation](https://anjoman.ai/dashboard/hackathon/season-2/part-2/build) before connecting. Runtime and admission checks pending.

Provider weights for quality, reliability, coverage, use, economics, integration are 35/20/15/10/10/10. Evaluation weights for validity, integrity, repeatability, coverage and documentation are 40/20/15/20/5. No score assigned. Independent use, ranked routes, receipts, sustained uptime, human review and admission unverified. No third-party datasets redistributed. Check licences before adding external feeds. No registration, paid calls, signatures or uploads authorized.

## Evaluation path
The [published taxonomy](https://github.com/telegraphprotocol/bounties/blob/main/docs/INTENTS.md) distinguishes built-in deterministic scoring from family-level LoRA adapters for judgment and hybrid families. The three selected catalogue entries were judgment families at the pinned revision. The three local comparison functions are for QA only. See [official data guidance](https://anjoman.ai/docs/scoring/contribute-evaluation-data). Current preference pairs require a prompt, truth, chosen and rejected texts. The offline reviewer additionally requires local provenance as a project quality rule. Keep all private material out of this public repository. Validate with the official kit before considering further steps. No trained package or admission test has been produced.
