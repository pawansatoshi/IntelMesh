# IntelMesh — Live Completion Ledger (26 December 2026, 20:23 UTC)

Deadline: **1 January 2027, 23:59 UTC** (**2 January 2027, 05:29 AM IST**) — ~6.1 days remaining.

> **No unapproved mutations performed:** Zero funds spent, zero registration transactions sent by this session (tx `0x1d1f7aa2…db274` NOT repeated), zero production deployments, zero submissions sent, zero secrets exposed.

## Phase 1 — Verified Plugins & MCP Status

| Item | Status | Verified evidence |
|---|---|---|
| `github` (`pawansatoshi`) | **Connected** | PR #71 synced onto `origin/audit/three-track-readiness-2026-12-26` (`05fc59a`); `git push` still re-checked below |
| Hugging Face (`HF_TOKEN`) | **Connected (`HTTP 200`)** | `whoami-v2`: `pawansatoshi` (`isPro: false`); read-only model/dataset queries verified (`microsoft/deberta-v3-large` available) |
| Google Cloud (`google-cloud-agy-remote-beta`) | **Connected** | Token file present; **no billable resource created or deployed** |
| Google Drive (`gdrive`) | **Logged in** | `gdrive auth status`: Logged in (note: shared OAuth project hit transient `RATE_LIMIT_EXCEEDED` on initial `ls`; backup upload & SHA-256 read-back attempted below) |
| Telegraph MCP (`v2.4.4`) & Anjoman CLI (`v0.7.0`) | **Verified** | Free MCP tools pulled canonical schemas & #1 leader YAMLs; `ANJOMAN_API_KEY` read-only `$5.86` escrow (zero spend) |

## Phase 2 & 3 — Track Completion Ledger (20:23 UTC, Epoch 283 → 284 settlement)

| Track | Readiness | Root cause & completed fixes | Exact remaining blockers |
|---|---|---|---|
| **Track 1 · Miners** (`#7152`, `intelmesh`) | **`rejected` again** (`20:06:43Z` / `20:09:18Z`) | **TWO intents rejected:** (1) `VULNERABILITY_TRIAGE_GENERAL` (`2/3` answered, `0/3` halfway); (2) `MINING_HASHPRICE_VERIFY_GENERAL` (`5/5` answered, `0/5` halfway); `17` `cancelled`. **ROOT CAUSE FOUND (7/7 top-ranked leaders verified):** all 7/7 #1 judgment miners (`txlens`, `country-figures`, `praman-compliance-miner`, `countersign-registry`, `osuwon-footing`, `truvian-scholar`, `livecert`, plus `cve-brief` `0.9941` & `backcast-triage` `0.50`) declare **`semantics.signal_mapping.reason_field`** + crisp verdict-first `answer` prose, whereas `intelmesh-v4-recovery.yaml` declared **`reason_field` on `0/19` intents!** Fixed in code: added factual verdict-first `result.answer` prose across **all 13 judgment intents** (`triage`, `hashprice` + `hashprice_sats_per_th_day`, `storm`, `forecast`, `observed`, `registry`, `vendor`, `macro`, `power`, `supply`, `wallet`, `dns`; `papers` already had it). **Fixed `STORM_ALERT_GENERAL` missing-data bug:** missing MET + empty NWS gusts/alerts now return **`risk_score: null, risk_level: 'UNKNOWN', data_complete: false, verification.status: 'insufficient_data'`** (never `LOW`!). **Fault-isolated specialists ready (0 extra bond per Telegraph docs!):** generated [`intelmesh-v5-recovery.yaml`](registration/intelmesh-v5-recovery.yaml) (19 intents, `reason_field: result.answer`) + **10 fault-isolated specialist YAMLs** in [`docs/registration/specialists/`](registration/specialists/manifest.json) (0 overlap). | 1. Approve deploying hardened Worker code first (so live Worker serves `result.answer`, `STORM_ALERT UNKNOWN`, `Toyota Motor Corp` GLEIF, `GRID_POWER_PRICE` parallel FX/`LZ_`, `kernel` breaker fixes).<br>2. Register as **fault-isolated specialists** (recommended: start with `intelmesh-det`, `intelmesh-power`, `intelmesh-weather-verify`, `intelmesh-weather-forecast`, `intelmesh-macro`, `intelmesh-triage`, `intelmesh-hashprice` — **$0 extra bond** on unique intents!) OR update `#7152` with `intelmesh-v5-recovery.yaml`.<br>3. Once active, approve `~$0.01` routed MCP receipt (`[[receipt after registration]]`). |
| **Track 2 · Evaluator Adapter** (`#2156`, `ACADEMIC_SEARCH`) | **Registered & `pending`** (`awaiting_seed_epoch`) | Epoch 283 `next_epoch_at` shifted to `2026-12-26T23:17:35Z` (`settlement_epoch: 284`); `#2156` still awaits confirmed seed epoch after `15:04:11Z`. Codespace `/health` returned `HTTP/2 200`. **Second adapter blueprint ready:** [`WEATHER-FORECAST-VERIFY-PLAN-2026-12-26.md`](evaluators/WEATHER-FORECAST-VERIFY-PLAN-2026-12-26.md) (only open greenfield champion slot: `champion: null`, 31 scored miners in E283; NOAA GHCN-Daily/ISD + archived NDFD/GEFS, zero leakage, Pareto sweep, McNemar gate). | 1. Keep Codespace alive through Epoch 283 close (`23:17:35Z`) / initial validation (or deploy `Dockerfile` on Cloud Run / Oracle Free A1 / Hetzner).<br>2. Optional owner sign-off for `WEATHER_FORECAST_VERIFY` training & `$0.10` test-USDC bond. |
| **Track 3 · Evaluation Pool** (`0x9544...`) | **37 saved; `1,284` distinct non-ambiguous eligible (+16!)** | Live 20:23 UTC (`docs/monitoring/latest-snapshot.json`): **`1,284` distinct non-ambiguous eligible** (up from `1,268`!). `pool.py` (`max_bytes`), `verify.py`, and `bulk_eval.py` (canonical lowercase `0x` keys, `pending`-vs-`submitted` guard) all hardened & tested. | 1. Authorized EIP-191 contributor signer (or organizer smart-wallet bulk route) for remaining eligible rows.<br>2. Reconcile My submissions + mission-relevant MCP evidence for `FACT_CHECK_GENERAL` & `GAME_RESULT_GENERAL`. |

## PARL Autonomous Research Engine & Monitoring
- [`scripts/research_cycle.py`](../scripts/research_cycle.py) + [`tests/research_cycle.py`](../tests/research_cycle.py) now implements: append-only JSONL ledger (`docs/research/experiments.jsonl`), deterministic reports (`docs/research/README.md`), secret-marker rejection, exact **Pareto frontier**, **UCB1 multi-armed bandit**, **beam search**, **Beta-Binomial Bayesian source reliability**, **automated failure clustering**, **Brier score**, **champion-vs-challenger gate**, and `drive_ready_unverified` SHA-256 manifest.
- [`docs/monitoring/latest-snapshot.json`](monitoring/latest-snapshot.json) (20:23 UTC): **`4/6` gates passing** (`worker_healthy`, `eval_pool_has_eligible`, `adapter_registered`, `zero_real_spend`; `miner_active` & `no_rejected_intents` await v5 specialist deployment + registration).

## Verified Test Summary (26 December 2026, 20:23 UTC)
- `node --test tests/miners/offline.mjs tests/miners/adapter.mjs`: **67/67 pass**
- All JS suites (`preflight`, `check`, `http`, `find`, `evidence --check`, `quality`, `crosscheck`, `named-check`, `weather`, `ethereum`, `upstream`, `overlap-check`, `markets`, `PUBLIC_RESEARCH=no research`): **all pass**
- All Python suites (`quality_stress`, `evaluation_material`, `pool_pagination`, `adapter_reply`, `submission`, `bulk_eval`, `demand_monitor`, `research_cycle` incl. all 6 new PARL algorithms, `entry.py check`, `report --check`): **all pass**
- Targeted checks: `STORM_ALERT` missing data → **`UNKNOWN/null`** (never `LOW`), calm real observations → `LOW` (`data_complete: true`), `VULNERABILITY_TRIAGE_GENERAL` verdict-first `answer` prose, `MINING_HASHPRICE_VERIFY_GENERAL` `answer` prose + `sats/TH/day`.
- Protected files untouched: `web/miner-v1.yaml`, `web/miner-v3.yaml`, `docs/registration/intelmesh-{first,all,v4-recovery}.yaml`, `miners/ethereum.mjs`.

## Consolidated Owner Checklist
1. **Approve deploying hardened Worker code** (adds `result.answer` prose for all 13 judgment intents, `STORM_ALERT` `UNKNOWN` fix, `Toyota Motor Corp` GLEIF fix, `GRID_POWER_PRICE` parallel FX/`LZ_`, `kernel` breaker isolation).
2. **Choose registration strategy (zero extra bond on unique intents):** register the **10 fault-isolated specialists** in [`docs/registration/specialists/`](registration/specialists/manifest.json) (recommended — isolates failures so 1 bad intent never cancels 18 good ones!) **or** update `#7152` with [`intelmesh-v5-recovery.yaml`](registration/intelmesh-v5-recovery.yaml).
3. **Wait for `#2156` seed epoch (`23:17:35Z`)** — keep Codespace running (or approve Cloud Run deploy via connected `google-cloud-agy-remote-beta`).
4. **Capture routed MCP receipt (`~$0.01` test USDC from `$5.86` escrow)** once active, and edit submitted entry to match live intents.
5. **Resolve EIP-191 signer / organizer bulk route** for the `1,284` eligible Eval Pool rows. Deadline: **1 Jan 2027 23:59 UTC (2 Jan 05:29 IST)**.

## Owner-approved recovery attempt — 26 December 2026

- The signed-in Anjoman My registrations page confirmed #7152 rejected, four passed, fifteen cancelled, and TRAVEL_DISRUPTION_GENERAL failed. The edit UI explicitly says it creates a new registration ID; do not assume the old ID or evaluation status is preserved.
- Recovery YAML was hosted through the immutable public GitHub raw URL at commit `f86b7d74c9c8111b9e088ea7ee89c1261e6d18f4` (`docs/registration/intelmesh-v4-recovery.yaml`). Portal regenerated the exact expected SHA-256 `0x12a93fb4abc1a808f30b9cb4546f6d3a89ad8538a7cb374a37aacf81551facc8`. The 19 intents match the descriptor; payout address and $0.01 floor unchanged.
- The portal explicitly confirmed existing bond covers the update and no additional USDC is taken. Owner approved the recovery; the sponsored update was attempted once. It returned **Paymaster deposit for the User Operation is too low**, reference `eaf77936`. No success receipt or replacement ID was shown. Do not repeat until paymaster is funded and current registration is reconciled. No production deployment or additional funds spent.
