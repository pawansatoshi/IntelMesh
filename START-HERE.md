# IntelMesh · New chat handoff

> **Current status:** [docs/PROGRESS.md](docs/PROGRESS.md). The handoff below is from 20 December 2026 and is kept as history.

**20 December 2026 · Pawansatoshi · [working branch](https://github.com/pawansatoshi/IntelMesh/tree/feat/science-workbench)**

Start on `feat/science-workbench`. The implementation is unmerged. Reading only main misses it. Check the latest branch head and Actions before editing. The [release rehearsal](docs/RELEASE.md) and [website draft](docs/SUBMISSION-DRAFT.md) cover Phases 13 and 14. Start there. The earlier Phase 11 checkpoint is preserved below. Later verified evidence takes precedence. Read [AGENTS.md](AGENTS.md), the full [master mission](MASTER-MISSION.md), [runtime guide](README.md) and [46-commit history](docs/HISTORY.md). The [new chat prompt](NEW-CHAT.md) is ready to paste.

## Vision and qualification

Build a standalone science, engineering and public Web3 intelligence workbench useful beyond Telegraph Season II Part 2. Give users a result they can reproduce, with inputs, units, uncertainty, source times and an explanation of failures. Prefer deterministic calculations where a rule is known. Use learned judgment only where it demonstrates independent value. Keep the original Apple-inspired interface restrained, accessible and responsive. Preserve mobile readability, keyboard access, light and dark themes, clear errors, inspectable evidence and fast local interaction.

Stretch goals are 15–25 distinct qualifying providers, 3–5 compatible evaluator capabilities, 300–500 independently reviewed items and an internal 90/100 quality target. None is an official score. Current evidence covers 15 local tools, six disabled provider drafts, a separate numerical task endpoint, offline checkers and one unsigned research adapter tested in WASM. No independently reviewed items, promoted adapters, registered providers or official admissions are established here.

[Official research](docs/OFFICIAL-RESEARCH.md) maps all 18 missions. Treat competitor observations as dated. Recheck [rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules), [build](https://anjoman.ai/dashboard/hackathon/season-2/part-2/build), [issues](https://github.com/telegraphprotocol/bounties), [intent catalog](https://devnode.telegraphprotocol.com/engine/v1/intents), [MCP](https://github.com/telegraphprotocol/telegraph-mcp) and [training](https://anjoman.ai/docs/scoring/train-a-scoring-adapter) before relying on eligibility. Recorded deadline is 1 January 2027 23:59 UTC, 2 January 05:29 IST. Recorded thresholds are 70/100 overall plus 24/35 provider intelligence or 28/40 evaluation validity. Reconfirm all dates and rules. If the event has ended, continue the product and report that separately.

## Isolation and permissions

Work only in IntelMesh. PARL, GemRadar-AI, Arctis, GenLayer-Agent and Veridex including draft PR #256 stay read-only. Never share their credentials, databases, deployments, quotas or schedules. No wallet, signature, payment, funding, bounty, paid call, signed upload, live registration, entry, merge, production deployment or external communication. The owner previously approved only an isolated free synthetic preview. Keep that boundary and leave the existing preview unchanged. No approval to post the catalog question or contact reviewers. No unauthorized testing. Keep private reviewer data, keys, blind examples and signed material out of public Git and logs.

## Phase history

The early phase labels below reconstruct the sequence from commits. Phases 9 and 10 name the later workstreams for continuity. Completion of an experiment includes recording failures.

| Phase | Outcome | Evidence |
| --- | --- | --- |
| 0 | Independent repo, mission, safety rules and 18-mission review | [Research](docs/OFFICIAL-RESEARCH.md) |
| 1 | Fifteen local tools, responsive studio, JSON export, loopback server, 300 Python fixtures across five tools and mutation checks | [Evidence](docs/EVIDENCE.md) |
| 2 | NWS station temperature with observation timestamps and unavailable states | [Station check](docs/EVIDENCE.md#public-observation-smoke-test) |
| 3 | Ethereum finalized balance and nonce comparisons with two public RPCs | [Ethereum](docs/EVIDENCE.md#ethereum-mainnet-read) |
| 4 | USD prices and ECB conversions, historical and live comparison boundaries | [Market evidence](docs/EVIDENCE.md#phase-4--18-december-2026) |
| 5 | Crossref metadata, NWS forecast, Research dashboard, evaluation drafts and local packaging | [Phase 5](docs/PHASE5.md) |
| 6 | Six free MCP discovery checks, route preflight, static synthetic studio and precision guards | [Phase 6](docs/PHASE6.md) |
| 7 | Regression A scored 23/39 against 21/39. B scored 21/40 against 24/40. Both failed. Bounded upstream reads added | [Phase 7](docs/PHASE7.md) |
| 8 | C and D tied foundation at 83.33% and 93.75%. Review utility, 96-case review packet and CI snapshots. Stock builder rejected regression | [Phase 8](docs/PHASE8.md) |
| 9 | Structured CI checker scored 64/64 synthetic and 33/33 historical comparisons versus foundation 25/64 and 23/33. Historical comparisons share snapshots | [Trace](docs/TRACE.md) |
| 10 | Numerical task quality, independent tests, adapter export, stock WASM smoke and a failed harder comparison | [Quality](docs/QUALITY.md) |
| 11 | Blind offline numerical review, resume, export and local audit. No independent judgments collected. | [Review guide](docs/NUMERICAL-REVIEW.md) |

## Implementation blueprint

- Node 24 serves a loopback API through [server.mjs](server.mjs). [web/core.mjs](web/core.mjs) supplies the calculations, [web/evaluate.mjs](web/evaluate.mjs) the comparison policies, and [web/app.mjs](web/app.mjs) the browser interactions. The current runtime uses JavaScript modules and Python 3.12 QA. Preserve working behavior when adding types.
- [upstream.mjs](upstream.mjs) bounds external reads. Study [weather](weather.mjs), [Ethereum](ethereum.mjs), [markets](markets.mjs) and [research](research.mjs). Six disabled templates live in docs. Price, conversion, observation, forecast, paper and Ethereum samples prove limited historical reachability. Check licensing, freshness, independent agreement and precision before any activation. The exact Ethereum route retains strings. Its typed mapping rejects precision loss.
- [quality.mjs](quality.mjs) recomputes sum, mean, median, minimum, maximum or range. POST /api/quality takes task and result JSON strings. Exact cross multiplication tests tolerance. Full credit is 10, missing unit with correct value 5, wrong value or wrong supported unit 0. This narrow local rubric needs independent review. [Schema snapshot](docs/quality-contract.json).
- [Trace checker](packages/evaluators/trace.py) and [experiment](packages/evaluators/experiment.py) serve separate purposes. [Review instructions](docs/PHASE8.md#offline-independent-review) cover the offline packet. A prior chat prepared IntelMesh-Review.html. Rebuild privately if unavailable. Do not count automated comparisons as human review.
- [Standard CI](.github/workflows/verify.yml) runs tests, browser interactions and package checks. [Experiment workflow](.github/workflows/evaluator.yml) is opt-in and CPU intensive. Inspect its triggers before committing. Do not accidentally start another training run. Old GitHub artifacts expire. Replays use committed hashes and margins. [Operations](docs/OPERATIONS.md) documents activation gates.

## Last verified checkpoint

[Phase 11 implementation](https://github.com/pawansatoshi/IntelMesh/commit/55bda544b94de66eabd538f461620b8dc327480a) · [Verification run](https://github.com/pawansatoshi/IntelMesh/actions/runs/50620346487). The offline review step passed 36 synthetic cases per viewport at 360, 390, 768, 1024 and 1440 CSS pixels. The test covers export, resume, malformed imports, duplicate decisions and complete local audit. All responses are test controls. Physical devices remain unverified. See the [review guide and independent evaluation plan](docs/NUMERICAL-REVIEW.md). Next obtain permission for an independent reviewer and channel. Keep all packets private.

### Phase 10 evidence

[Code and evidence at 0e9088d](https://github.com/pawansatoshi/IntelMesh/commit/0e9088d81c707cef9ee35f66614e85d092e2aa64) passed [full CI](https://github.com/pawansatoshi/IntelMesh/actions/runs/50618418354). Chromium coverage spans 360, 390, 768, 1024 and 1440 CSS pixels for local and preview builds. Physical phones, Safari and full accessibility certification remain open.

- [Catalog](https://github.com/pawansatoshi/IntelMesh/actions/runs/50616858019) confirmed TASK_EXECUTION_QUALITY and its GENERAL intent. REGRESSION_VERIFY remains blocked by the pinned builder despite live metadata. Keep the guard and [unsent draft](docs/CATALOG-QUESTION.md). Never relabel regression.
- [Initial experiment](https://github.com/pawansatoshi/IntelMesh/actions/runs/50617133726) passed the stock builder and two repeated WASM smoke scores. Both float models scored 48/48. Word overlap alone reached 91.67%. [Matched replay](https://github.com/pawansatoshi/IntelMesh/actions/runs/50617906270) scored 82/144 for both models, 10/72 complete pairs and 0/24 complete unit-change pairs. Both failed the 65% gate. No promotion.
- The local deterministic path passed 138 generated judgments, 972 boundary trials and 144 matched cases. They are public software tests. Detailed [measurement notes](docs/QUALITY.md) distinguish the API from the model.

## Resume locally

Use an isolated checkout, inspect git status, compare the branch tip to this checkpoint and preserve all intervening work. Run from the root.

```sh
node tests/check.mjs
node tests/http.mjs
node tests/preflight.mjs
node tests/quality.mjs
python tests/quality_stress.py
python tests/quality_matched.py
python tests/quality_metrics.py docs/quality-evidence.json
python tests/quality_replay.py docs/quality-matched.json
python tests/trace_replay.py docs/trace-evidence.json
bash scripts/package.sh
```

Use the verification workflow for the full suite. Start the interactive workbench with `node server.mjs`. If local Git access is unavailable, use the authorized GitHub connector with the exact branch and current parent SHA. Verify every push and final Actions result. Keep the feature branch unmerged. Revert only your own changes if necessary, without resetting shared history.

## Phase 12 in progress

The [two-reviewer workflow](docs/NUMERICAL-REVIEW.md#phase-12-panel) prepares 36 synthetic cases, matches shuffled returns and blocks incomplete comparisons. Run `python tests/panel_test.py` for controls. No independent reviews or new model scores are claimed. Preserve the private owner packet. Never send it without named recipients and approved channels. The existing preference models still require a validated rubric scoring method before a four-system comparison.

## Phase 13 and 14 handoff

All six schemas passed the measured loopback checks. The standalone demo passed [offline Chromium tests](https://github.com/pawansatoshi/IntelMesh/actions/runs/50660188212). Run `python scripts/verify-release.py` for the local rehearsal and `python scripts/offline.py IntelMesh-Demo.html` for a portable demo. Public qualification, an MCP delivery record and official entry remain open. Focus on a single academic search candidate. Check the release guide before considering owner-authorized network activity.

## Original roadmap after Phase 11

1. **Phase 12 · Independent evaluation.** Obtain genuine external judgments through an owner-approved channel. Record provenance, consent, disagreements and adjudication. Separate tasks by source and template before training. Reserve a fresh blind test, freeze acceptance criteria and compare against the unchanged foundation, word overlap and deterministic rule. Require improvement on complete pairs and per-condition outcomes. Do not tune against the published 144 cases.
2. **Phase 13 · Provider qualification.** Recheck current rules, all six schemas, licensing, validated precision and source agreement. Rank candidates by user utility and independent evidence. Close gaps with bounded read-only measurements. Expand only when an actual intent and distinct need are proven. Keep disabled templates inert.
3. **Phase 14 · Product and release rehearsal.** Improve evidence inspection, accessibility, mobile interaction, failure handling and resource budgets. Run reproducible browser, differential, performance and package checks. Prepare an unsigned demo, evidence matrix, rollback instructions and clear owner decisions. Keep all external actions gated.

Update this handoff with each verified milestone. Report commit links, passed and failed measurements, missing evidence and the single next priority. Continue independent work when one path is blocked.
