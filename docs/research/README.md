# IntelMesh Autonomous Research Ledger

Generated deterministically from `docs/research/experiments.jsonl` via `scripts/research_cycle.py report`.
Standalone and subscription-independent (no external AI or Drive credentials required).

- Recorded experiments: **9**
- Verdicts: failed: 1, improved: 6, proposed: 1, verified: 1

| ID | UTC | Track | Stage | Verdict | Hypothesis | Metrics |
|---|---|---|---|---|---|---|
| `exp-2026-12-26-pool-limit` | `2026-12-26T19:57:00Z` | EVAL | verify | **improved** | Renaming pool.read byte-cap arg from limit to max_bytes stops URL query collision and restores live pagination | pool_eligible_non_ambiguous=1268, readiness_gates_passed=5 |
| `exp-2026-12-26-gleif-fulltext` | `2026-12-26T19:58:00Z` | MINER | verify | **improved** | Always falling back to GLEIF fulltext when legalName misses resolves non-Latin parent entities such as Toyota Motor Corporation | tests_passed=67, toyota_lei_matched=1 |
| `exp-2026-12-26-reliability-dag` | `2026-12-26T19:58:30Z` | MINER | verify | **improved** | Parallelizing independent NWS alerts and ECB FX reads plus fixing 5 crash/coercion bugs improves reliability and tail latency | gates_passed=5, js_unit_tests=67, targeted_fix_checks=10 |
| `exp-2026-12-26-relay-hardening` | `2026-12-26T19:58:30Z` | WASM | verify | **improved** | Path allowlist, RFC 9112 TE+CL 400, semaphore-before-body-read, and check_server User-Agent harden public adapter serving | adapter_id=2156, relay_checks_passed=1 |
| `exp-2026-12-26-calibration-negative` | `2026-12-26T19:51:00Z` | WASM | learn | **failed** | Post-hoc Platt or isotonic scaling improves pairwise adapter accuracy | reason=monotone_transform_invariant_under_pairwise_gt |
| `exp-2026-12-26-wfv-adapter-gap` | `2026-12-26T19:53:00Z` | WASM | hypothesize | **proposed** | WEATHER_FORECAST_VERIFY is the only open greenfield adapter champion slot (champion=null, 31 scored miners in E283) | e283_miners=31, solo_reqs_proxy=352 |
| `exp-2026-12-26-reason-field` | `2026-12-26T20:20:00Z` | MINER | verify | **improved** | Adding reason_field: result.answer with verdict-first factual prose matches 7/7 top-ranked judgment competitors and addresses #7152 triage/hashprice rejections | leaders_sampled=7, leaders_with_reason_field=7, v4_reason_field_count=0 |
| `exp-2026-12-26-storm-unknown` | `2026-12-26T20:23:00Z` | MINER | verify | **improved** | Missing forecast/gust/alert observations must return risk_score=null and UNKNOWN rather than LOW | missing_data_false_low=0 |
| `exp-2026-12-26-specialist-split` | `2026-12-26T20:23:00Z` | MINER | implement | **verified** | Splitting 19 intents into 10 fault-isolated specialist YAMLs prevents one failing intent from cancelling 18 healthy intents at $0 extra bond | bond_delta_usdc=0.0, overlap=0, specialist_yamls=10, unique_intents=19 |

## Preservation Boundary
- Local Git & checksummed bundles mark artifacts `drive_ready_unverified`.
- Remote Google Drive sync is marked verified **only** after an authorized read-back SHA-256 check.
