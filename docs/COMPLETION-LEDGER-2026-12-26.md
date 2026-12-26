# IntelMesh — Live Completion Ledger (26 December 2026, 14:12 UTC)

Deadline: **1 January 2027, 23:59 UTC** (**2 January 2027, 05:29 AM IST**) — ~6.4 days remaining.

> **No unapproved mutations performed:** Zero funds spent, zero active registrations modified, zero production deployments, zero submissions sent, zero secrets exposed.

## Phase 1 — Telegraph MCP Integration

| Item | Status | Verified evidence |
|---|---|---|
| `@telegraphprotocol/telegraph-protocol-mcp@latest` (v2.4.4) | **Verified** | Runs over stdio on `https://devnode.telegraphprotocol.com` (`wallet none`, free tools only) |
| Free MCP tools | **Verified** | `telegraph_find_intents` (137 intents), `telegraph_intent`, `telegraph_find_miners` (39 on `ACADEMIC_SEARCH_GENERAL`), `telegraph_ranking` (live Epoch 281 across all 5 priority intents), `telegraph_docs` |
| Official Anjoman skill | **Installed** | `.agents/skills/anjoman/` (`SKILL.md` + `scripts/anjoman.mjs`, v0.7.0, syntax OK) from `telegraphprotocol/Telegraph-MCP` |
| Paid MCP routing to `#7152` | **Blocked** | Requires `#7152` active + owner-approved testnet spend / Anjoman API key |

## Phase 2 & 3 — Track Completion Ledger

| Track | Readiness | Completed & verified | Exact remaining blockers |
|---|---|---|---|
| **Track 1 · Miners** (`#7152`, `intelmesh`) | **URGENT — `rejected`** (updated 13:54:08Z) | All 20 intents registered; 4 approved (`CVE_LOOKUP_CVSS` 2/2, `WEATHER_CHECK_TEMPERATURE` 2/3, `FX_NOW_SEK` 1/1, `CURRENCY_EXCHANGE_CONVERT` 2/2), **15 `cancelled`** (`registration is rejected`), 1 rejected (`TRAVEL_DISRUPTION_GENERAL` `0/4`, 2 unanswered). Live Worker `41584ed` (15 miners, `196.8ms`). **19-intent recovery YAML ready & live-schema validated** ([`intelmesh-v4-recovery.yaml`](registration/intelmesh-v4-recovery.yaml), SHA-256 `0x12a93fb4abc1a808f30b9cb4546f6d3a89ad8538a7cb374a37aacf81551facc8`, 19/19 OK, 0 warnings, **$0.00 bond delta**). Offline bugfixes applied to `science.mjs` (incl. duplicate-DOI rank fix + forecast condition fallback), `security.mjs`, `money.mjs`, `companies.mjs`, `adapter.mjs` (`ethereum.mjs` precision check kept strict). | 1. Owner approves deploying/hosting `intelmesh-v4-recovery.yaml` and submitting same-ID `updateMiner()` on `#7152`.<br>2. Confirm whether the 4 previously approved intents stay approved after update (re-check validation API immediately after).<br>3. Wait for activation + capture 1 routed Telegraph MCP receipt to `#7152` (`[[receipt after registration]]`).<br>4. Do **not** chase 3 stretch intents (crowded/blocked). |
| **Track 2 · Evaluator Adapter** (`ACADEMIC_SEARCH`) | **Artifact, local runtime & Dockerfile ready; unregistered** | SHA-256 `e4d752df...` & keccak256 `0x6a2be4da...` match (`3,162,928` B); raw URLs 200; live `POST /adapter/runnable` returns safe `503 Retry-After: 1800`; real local `adapterexec` (`702b82c`) + `relay.py` 30-item batch passed (`273.1s`, 26 keepalive spaces, `2.98 GB` peak RSS, `validate_reply()` OK, `9/9` distinct `miner-answers.jsonl`). [`Dockerfile`](../packages/evaluators/Dockerfile) + [hosting comparison](evaluators/HOSTING-COMPARISON-2026-12-26.md) ready (Cloud Run `~$0.016/batch`, Oracle Free `2 OCPU/12 GB`, Hetzner CX23 `€5.49–5.99/mo`). | 1. Owner chooses host (Cloud Run, Oracle Free, Hetzner, or Codespaces fallback), deploys container, confirms 1 external batch through the public URL, and approves **$0.10 test USDC** Sepolia bond.<br>2. Live Epoch 281 champion `#1197` scored `24/28` (`0.8571`) vs base `21/28` (`0.7500`); 146 pending, 69.1% rejected — register early! |
| **Track 3 · Evaluation Pool** (`0x9544...`) | **37 saved; 1,220 eligible unsubmitted** | Live 14:12 UTC: 3,660 total (`1,258 eligible`, `1,857 quarantine`, `541 rejected`, `4 superseded`); `FACT_CHECK_GENERAL` **444** (8.19% of 5,424), `GAME_RESULT_GENERAL` **776** (9.53% of 8,141). `S2P2` header live-verified; `bulk_eval.py`, `entry.py`, `pool_status.py`, `prepare.py`, `verify.py`, `truth_sources.py` hardened and tested. | 1. Authorized EIP-191 contributor signer (Google smart wallet has none externally) or organizer bulk pathway for the **1,220** remaining rows (34× jump in saved contributions).<br>2. Mission-relevant MCP evidence for `FACT_CHECK_GENERAL` and `GAME_RESULT_GENERAL` (or organizer confirmation).<br>3. Batch IDs if shown; independent human review. |

## Monitoring & Mainnet Readiness Automation
- [`scripts/demand_monitor.py`](../scripts/demand_monitor.py) + [`tests/demand_monitor.py`](../tests/demand_monitor.py) (all offline checks passed).
- Live snapshot saved to [`docs/monitoring/latest-snapshot.json`](monitoring/latest-snapshot.json) (**Epoch 281**, `3/6` gates passing: `worker_healthy`, `eval_pool_has_eligible`, `zero_real_spend`; failing: `miner_active`, `no_rejected_intents`, `adapter_registered`).
- Verified live via official `@telegraphprotocol/telegraph-protocol-mcp@latest` (v2.4.4) `telegraph_ranking` for all 5 priority intents.

## Epoch 281 Competitive Demand Gaps (Live 2026-12-26 14:12 UTC)

Highest-leverage active intents we already built (priority order):
- `GRID_POWER_PRICE_GENERAL` (Mission 12): **1,483** single-intent reqs, **0/30** score > 0 (`verireceipt:0`, `pecos-ercot:0`)
- `CORPORATE_REGISTRY_LOOKUP_GENERAL` (Mission 16): **1,002** single-intent reqs, **1/25** >= 0.5 (`register-extract:0.5`, `corp-gleif-apple:0.0793`)
- `WEATHER_FORECAST_GENERAL`: **514** single-intent reqs, **1/34** >= 0.5 (`txlens:0.9934`, `a1-preflight:0.0019`)
- `WEATHER_FORECAST_VERIFY_GENERAL` (Mission 06): **351** single-intent reqs, **0** > 0.5 (`backcast-weather:0.5`, `pinpoint-weather:0.5`; no adapter champion)
- `ACADEMIC_SEARCH_GENERAL` (Mission 18): **223** single-intent reqs, top 3 capped at `0.5000` (`telegraph-verity-intelligence:0.5`, `truvian-scholar:0.5`; 14/39 describe multi-source)
- `STORM_ALERT_GENERAL`: **84** single-intent reqs, **0/28** score > 0

Do **not** prioritize the 3 stretch intents before Jan 1: `ONCHAIN_METRIC_VERIFY_GENERAL` (57 miners, best `0.9874`), `REGULATORY_FILING_MONITOR_GENERAL` (43 miners, best `0.9906`, SEC email blocker), `CRYPTO_PRICE_USD` (86 miners, best `0.9975`, redistribution blocker).

## Consolidated Owner Checklist (Unavoidable External Gates)
1. **GitHub push (PR #71):** Attach `pawansatoshi/IntelMesh` to project resources — or apply/push the exported sanitized patch bundle (`intelmesh-pr71-verified.patch` / `patches/`) to `audit/three-track-readiness-2026-12-26`.
2. **Recover Miner `#7152` ($0.00 bond delta):** Approve hosting `docs/registration/intelmesh-v4-recovery.yaml` (19 intents, drops `TRAVEL_DISRUPTION_GENERAL`, cleans 5 `CVE_LOOKUP_CVSS` warnings) and execute same-ID `updateMiner()`.
3. **Host & register `ACADEMIC_SEARCH` adapter ($0.10 test USDC bond):** Deploy `packages/evaluators/Dockerfile` on Cloud Run (`~$0.016/batch`, inside free tier), Oracle Free A1 (`2 OCPU/12 GB`, verify arm64), Hetzner CX23 (`€5.49–5.99/mo`), or Codespaces fallback; confirm 1 external 30-item batch through the public URL, then register.
4. **Submit 1,220 Eval Pool rows:** Confirm supported EIP-191 signer for contributor `0x9544...` (or ask Telegraph for a smart-wallet bulk route), reconcile 37 UI-saved hashes privately, run `--dry-run` + 1-row pilot, then submit at ≤24 req/min (~51+ min) with valid mission-relevant evidence.
5. **Final MCP receipt & submissions:** Once `#7152` is active, capture 1 routed MCP receipt (`[[receipt after registration]]`) with approved testnet spend, then submit all 3 tracks independently at https://anjoman.ai/dashboard/submit before **1 Jan 2027 23:59 UTC (2 Jan 05:29 IST)**.

## Owner-approved recovery attempt — 26 December 2026

- The signed-in Anjoman My registrations page confirmed #7152 rejected, four passed, fifteen cancelled, and TRAVEL_DISRUPTION_GENERAL failed. The edit UI explicitly says it creates a new registration ID; do not assume the old ID or evaluation status is preserved.
- Recovery YAML was hosted through the immutable public GitHub raw URL at commit `f86b7d74c9c8111b9e088ea7ee89c1261e6d18f4` (`docs/registration/intelmesh-v4-recovery.yaml`). Portal regenerated the exact expected SHA-256 `0x12a93fb4abc1a808f30b9cb4546f6d3a89ad8538a7cb374a37aacf81551facc8`. The 19 intents match the descriptor; payout address and $0.01 floor unchanged.
- The portal explicitly confirmed existing bond covers the update and no additional USDC is taken. Owner approved the recovery; the sponsored update was attempted once. It returned **Paymaster deposit for the User Operation is too low**, reference `eaf77936`. No success receipt or replacement ID was shown. Do not repeat until paymaster is funded and current registration is reconciled. No production deployment or additional funds spent.
