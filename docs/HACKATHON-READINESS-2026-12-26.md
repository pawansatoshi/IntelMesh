# IntelMesh — December 26 three-track readiness checkpoint

This is an additive audit; historical checkpoints retain their original dates. No registration, deployment, spend, bounty claim, upload or submission is authorized by this change. Deadline: 2027-01-01 23:59 UTC / 2027-01-02 05:29 IST.

## Evidence and authority

- Official [Part 2 rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules), [miner update procedure](https://anjoman.ai/docs/miners/miner-registration), [adapter guide](https://anjoman.ai/docs/scoring/build-a-scoring-module) and [pool guide](https://anjoman.ai/docs/scoring/contribute-evaluation-data) checked on December 26. A fresh canonical catalogue response could not be obtained in this audit. Protocol changes require fresh canonical schemas.
- User-provided Discord guidance on December 26, as reported in the project conversation: additional intents may be submitted now; multiple miner services can share a repository; relevant actual MCP evidence may be cited in related missions; existing EVAL records may be supplemented with evidence. These are guidance, not independent eligibility decisions. A receipt must genuinely support each mission, and the same result cannot count as multiple distinct contributions. Private screenshots and evaluation text are deliberately not committed.
- Registration #7152: user-provided screenshot reports 6/8 passed, two queued (VULNERABILITY_TRIAGE_GENERAL and MACRO_ECONOMIC_INDICATOR_GENERAL). [User-supplied Sepolia transaction](https://sepolia.etherscan.io/tx/0x047cfc4832c048b68a57b5e7f10ca95ad36157c243b36821cbd4d94ca7e80c82); on-chain settlement and present activation status not independently verified here. Older December 24 “not registered” notes are stale relative to that report.
- **December 26, 14:08 IST Discord clarification:** when the owner asked specifically about updating #7152 with all 23 intents without resetting six passed evaluations, Ahmed Ali replied: “You can update, registering miners or updating them is separate from evaluations.” This removes the earlier wait-for-activation planning blocker. Use the same miner; first preflight the published 20-intent manifest, capture before/after portal status and owner-confirm the displayed update. The reply is user-supplied platform guidance, not an observed transaction outcome; verify evaluations after update. No duplicate registration or deregistration. Do not wait for three stretch intents before the first safe update.
- Latest repository cycle [51879798137](https://github.com/pawansatoshi/IntelMesh/actions/runs/51879798137) succeeded; [auto PR verification 51880269393](https://github.com/pawansatoshi/IntelMesh/actions/runs/51880269393) failed, with no jobs returned by the connector. The auto-cycle record nevertheless merged in commit [437b256](https://github.com/pawansatoshi/IntelMesh/commit/437b256bd61f2ebb18983809d9ebd0e0dfd56aac). It records 140/140 own endpoint calls answered, not accuracy or independent consumption. Remove the only-job skip for auto PRs so they actually execute verification; cause of historical failures is not proven without logs.

## 1. Miner track
Current repository review: 8 first + 12 additional = 20 unique manifest intents, not 23. Neither manifest nor production address was changed. The first manifest SHA-256 is fb29947e80d11e5135925ab71ef9ac7a4206ed58532a27913d2286aed1c492a5. The registration check from December 24 answered all 20, but its recorded hash is not the current full manifest hash. The historical canonical schema snapshot also names hashprice_usd_per_ph_day, while the current manifest maps only the sats-based hashprice; confirm current canonical units before a fix, never substitute an unverified currency conversion.

Additional 12 already represented in v3:

- ACADEMIC_SEARCH_GENERAL
- WEATHER_FORECAST_GENERAL
- STORM_ALERT_GENERAL
- CORPORATE_REGISTRY_LOOKUP_GENERAL
- VENDOR_VERIFY_GENERAL
- GRID_POWER_PRICE_GENERAL
- MINING_HASHPRICE_VERIFY_GENERAL
- TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL
- WALLET_BALANCE_CHECK_GENERAL
- WEATHER_FORECAST_VERIFY_GENERAL
- TRAVEL_DISRUPTION_GENERAL
- DNS_RECORD_LOOKUP_GENERAL

Three further candidates, not qualifying inventory: ONCHAIN_METRIC_VERIFY_GENERAL (existing local Ethereum cross-check, needs fresh canonical mapping and production-safe tests); company filings capability (held because source requires a contact email); CRYPTO_PRICE_USD (existing local route, redistribution terms prohibit using the current source in public service). These are research paths only; replace blocked candidates with useful distinct service intents if rights or schema cannot be resolved. Do not count local tools, aliases or held implementations. The requested 23 remains blocked at 20 until three distinct candidates have canonical schemas, legal sources, reproducible tests and explicit deployment approval.

Run:
```sh
python tests/submission_readiness.py
python scripts/submission_readiness.py --target 23 --require-target
```
First is an offline structural check; second exits 2 on shortfall or historical output gaps. Neither grants official validation. The next step is fresh read-only official catalogue checks and live endpoint evidence for the frozen revision before owner-approved update. Then capture a real mission-relevant MCP request served by IntelMesh, with matching receipt, client/version, network, accounting and result. The existing December 23 MCP run used other providers; it cannot demonstrate IntelMesh routing.

## 2. Evaluator adapter track
Prioritize ACADEMIC_SEARCH judgment-family LoRA; historical HALLMARK run 51551119839 measured 859/889 vs 744/889 foundation (not independent review). Package metadata and pinned model hashes are in packages/evaluators/adapters/ACADEMIC_SEARCH/package.json. Other four trained packages have weaker or mismatched evidence; do not claim their qualification. The vulnerability adapter was trained on single lookups instead of the required ranking task. The official guide excludes adapters for deterministic intents.

Updated check_server.py to reject fewer than 15 held-out pairs, bad identities, malformed/nonfinite score bits, wrong score count, oversize responses, excessive runtime or fewer than 11 correctly ordered pairs. Local fixture checks do not start a server or score real model data. Next: verify artifact hash against package metadata, start an authorized server, test its public fixed route with a legitimate 15-pair batch and record hash/runtime/margins. Confirm server availability through the evaluation window; reported Discord infrastructure delays are platform reports, not an explanation for our own status. Register only after owner approval of hosting, bond and endpoint. Preserve baseline comparisons and limitations; reviewers may assess compatibility and value before canonical activation, but never claim registered/active without evidence.

## 3. Evaluation pool track
Historical counts from December 24: 3,511 pairs (147 accepted, 3,275 waiting, 70 review, 19 rejected); 21 reference sources had separate counts. Do not treat this as current. Use the account-wide, read-only status tool with the public wallet:
```sh
python packages/evaluation-material/pool_status.py PUBLIC_WALLET
```
It now pages all intents instead of a fixed list, rejects duplicate/malformed pages and reports newly encountered intents; 'eligible' is not necessarily used in the current epoch. Keep raw row exports and labels private. Compare the active snapshot with the latest freeze via the official pool status API for actual activation. Preserve existing EVAL IDs, add legitimate receipts/evidence through the supported UI, and avoid re-uploading queued/held data. Investigate rejection reasons and only produce new independently reproducible, licensed, distinct cases; no fillers or leaked hidden material. For submitted rows, archive row hashes/status counts, private evidence, mission and review receipts. Only claim accepted, distinct material supported by actual status and reviewer evidence.

## Submission decision
| Track | Evidence already present | Blocking item |
|---|---|---|
| Miner | 20 mapped / 15 services, 6 passed reported, public endpoint records | 3 absent intents if pursuing 23; current canonical compatibility; current activation; own routed receipt; independent review |
| Adapter | Academic benchmark and artifact metadata; improved validator-response preflight | Real endpoint check; owner-approved registration; reviewer evidence |
| Pool | Historic submission counts and verification harness; account-wide status tool | Fresh status and IDs, provenance/private review packet, independent review |

Submit each independently when its evidence is complete; do not wait for stretch goals if deadline is near. Official rules require genuine MCP use for all three main tracks, a reproducible mission-linked result and accounting/delivery evidence, versioned artifacts, relevant errors and limitations, and demo or accessible equivalent. Final entry goes through https://anjoman.ai/dashboard/submit with the owner's approval. No claim of qualification, ranking, official submission or prizes from this audit.

## Local test evidence
- python tests/submission_readiness.py: passed; 3 malformed manifest controls rejected.
- python scripts/submission_readiness.py --require-target: intentional exit 2, 20/23, historical hash mismatch and one unresolved historical output gap.
- python tests/pool_pagination.py: passed; 5,001 synthetic rows, all-intent pagination, duplicate and malformed page checks.
- python tests/adapter_reply.py: passed; 30 synthetic scores, 8 malformed-response controls rejected.
- Python compilation of changed modules: passed.
- Direct git transport failed certificate validation; connector reads verified source and branch changes will use GitHub connector. No live network calls or full existing CI suite run locally; targeted regression tests use extracted repository files. Existing evaluation_prepare requires pycryptodome, unavailable locally; CI installs it.


## Live deadline checkpoint — 26 December 2026, 14:22 IST
- Official read-only registration validation: #7152 pending, 6 approved (CVE_LOOKUP_CVSS, WEATHER_CHECK_TEMPERATURE, FX_NOW_EUR, FX_NOW_CAD, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT); VULNERABILITY_TRIAGE_GENERAL and MACRO_ECONOMIC_INDICATOR_GENERAL queued. No registration mutation.
- Both hosted miner manifests now returned matching SHA-256 using the established registration-check client: v1 `fb29947e80d11e5135925ab71ef9ac7a4206ed58532a27913d2286aed1c492a5`, v3 `dd90cc1b8f8aac0612adc358be74beaeb813f98388fe65087fd92ed013d19f61`. Earlier default-client HTTP 403 is resolved for that read-only check; still require portal validation.
- All 20 mapped live outputs passed registration preflight, including the initial 8: https://github.com/pawansatoshi/IntelMesh/actions/runs/51924236050. This is not Telegraph evaluation approval for the other 12.
- Account-wide pool status (pairs and sources combined): 3,660 rows, 1,258 eligible/accepted, 2,007 waiting, 184 held, 207 rejected, 4 superseded. No inference of active inclusion or independent review: https://github.com/pawansatoshi/IntelMesh/actions/runs/51924287556.
- Adapter artifact fetched and SHA-256 verified: 3,162,928 bytes, `e4d752dfbbdc73518d33f491dc9ebb45f60e41432036b825e8d45e743041bd64`. Public scoring server still unverified.
- All four jobs (miner, pool, adapter, canonical catalogue) completed successfully: https://github.com/pawansatoshi/IntelMesh/actions/runs/51924402587. Read-only informational checks are not proof of activation. Earlier full PR CI: https://github.com/pawansatoshi/IntelMesh/actions/runs/51923459121.
- Stretch intents remain held: ONCHAIN_METRIC_VERIFY_GENERAL (chain coverage, numeric precision and end-to-end evidence), CRYPTO_PRICE_USD (source reuse permissions), REGULATORY_FILING_MONITOR_GENERAL (contact and source compliance). Canonical hashprice USD reference is offchain and optional, not a scored requirement. No fabricated results.
- Owner next actions: start free adapter Codespace and send READY output; validate v3 YAML in Update for existing #7152, check same ID and transaction preview before explicit approval/signing; confirm pool form and any actual batch IDs; approve bounded testnet-only costs/requests separately; submit independent track entries with real evidence and approval. Deadline 2 January 2027 05:29 IST. Do not wait for 23 if the 20 are ready.

## Live autonomous execution audit — 26 December 2026, 13:27–13:30 UTC
- **Miner #7152 live state (update complete):** `https://devnode.telegraphprotocol.com/api/miners/7152/validation` now lists all **20 intents** on `#7152` (`activation_status: pending`, `routable: false`): 4 approved (`CVE_LOOKUP_CVSS` 2/2, `WEATHER_CHECK_TEMPERATURE` 2/3, `FX_NOW_SEK` 1/1, `CURRENCY_EXCHANGE_CONVERT` 2/2), 1 running (`ACADEMIC_SEARCH_GENERAL`), 15 queued (positions #9–#30, plus `FX_NOW_CAD` #67 and `FX_NOW_EUR` #68). Both hosted YAML hashes match local files (`miner-v1.yaml`: `fb29947e...`, `miner-v3.yaml`: `dd90cc1b...`); live Worker `/v1/health` reports `41584ed7999021700b86b52081f6eccb5d0307d5` (15 miners). `docs/live-record` on `main` (PR #72) records 160/160 own endpoint calls answered across 8 runs (2026-12-24 to 2026-12-26).
- **Live canonical schema confirmation (stretch intents + hashprice):**
  - `MINING_HASHPRICE_VERIFY_GENERAL`: `hashprice_sats_per_ph_day` is the sole `scored: true` field; `hashprice_usd_per_ph_day` is `off_chain: true` ("when given"). Existing v3 mapping matches the live schema.
  - `ONCHAIN_METRIC_VERIFY_GENERAL`: live schema requires `address`, `block`, `chain` (`ethereum`, `polygon`, `arbitrum`), `metric` (`balance`, `tx_count`) and scores `balance_gwei` (`decimals: 6`, `unit: Gwei`, `range: [0, 1e20]`). Existing local code covers Ethereum only and is held for precision-loss (409) and multi-chain coverage.
  - `CRYPTO_PRICE_USD`: deterministic comparator (tolerance 100 bps, scale 10000); remains held pending source redistribution permission.
  - `REGULATORY_FILING_MONITOR_GENERAL`: judgment family; built in `miners/companies.mjs` but held because SEC EDGAR requires a contact email.
  - Decision: keep manifest at **20/23**; do not advertise held or unverified intents.
- **Evaluation pool & signed API:** live snapshot at 13:30 UTC returned 3,660 rows (`1,258 eligible`, `1,909 quarantine`, `489 rejected`, `4 superseded`), 5 cross-intent duplicate hashes (1 eligible `FX_NOW_SEK`, withheld). Scoped `bulk_eval.py plan --intent FACT_CHECK_GENERAL --intent GAME_RESULT_GENERAL` selected **1,220 rows** (444 + 776; SHA-256 `c6f454013fcc6c03c7474e3652c4abe7558f1d91e4fb27627ecf5fdb6183c6e3` with placeholder `--account == --contributor`). Unsigned probe of `POST https://backend.telegraphprotocol.com/hackathon/signed/submissions/list` confirmed `Telegraph Hackathon S2P2` is required (`S2` rejected HTTP 400; `S2P2` returned HTTP 401 unreadable signature). Remaining blocker: authorized EIP-191 contributor signer for the 1,220 submissions.
- **Evaluator adapter:** `ACADEMIC_SEARCH.safetensors` verified locally for both SHA-256 (`e4d752dfbbdc73518d33f491dc9ebb45f60e41432036b825e8d45e743041bd64`, 3,162,928 bytes) and keccak256 (`0x6a2be4dadba8e0afd271e4eb695bba5e4d3e266cb52eb50db980f29102583b07`); raw GitHub URLs at `a1a790b` and `6e19cb32...` return HTTP 200. Live `POST https://intelmesh.pawansatoshi.workers.dev/adapter/runnable` returns safe `HTTP 503 Retry-After: 1800` (no `adapter-server` branch exists yet).
  - **Local `adapterexec` + `relay.py` end-to-end test (13:34–13:40 UTC, localhost only, no publish/registration):** Built pinned `telegraph-wasm-baseline` commit `702b82c89e62d7811e9764179a8ab7d2333a083a` (`go 1.25.7`) and downloaded/SHA-256-verified foundation `ec915083f2861de46875bfafee1a9c93070d81d71a91cb22689a4adb4705b726` (`tokenizer_hash` `8bfb874b...`, `engine_hash` `7927d9c8...`).
  - `GET /health` returned `200` with `X-IntelMesh-Adapter: 1`; empty `POST /runnable` returned `400` with `X-IntelMesh-Adapter: 1` (matches `serve.sh` and `miners/adapter.mjs`).
  - 2-item smoke batch scored in `1.65s` (387 bytes) with exact identity echoes and bit-exact repeat (`[{"score": 1050542769}, {"score": 1056320716}]`).
  - Validator-sized **30-item batch** (18 real tokenized `miner-answers.jsonl` items + 12 repeats from those same 9 pairs solely for batch sizing; 36,300-byte payload, max 512 tokens) returned `HTTP 200`, `X-IntelMesh-Adapter: 1`, `Transfer-Encoding: chunked`, **26 leading keepalive spaces**, `elapsed=273.1s`, `reply_bytes=1001`, peak RSS **2.98 GB** (`VmHWM: 2,978,656 kB`). `check_server.py:validate_reply()` passed (all 30 finite f32 bits, exact identity echoes, bounds OK); the 9 distinct `miner-answers.jsonl` pairs scored `9/9` right order (not reported as 15-pair accuracy), and all 12 repeated items matched bit-for-bit.
- **13:40 UTC re-check:** `#7152` remains `pending` (`routable: false`) with 4 approved and 16 queued (`ACADEMIC_SEARCH_GENERAL` re-queued at #65; `TRAVEL_DISRUPTION_GENERAL` #7; `WALLET_BALANCE_CHECK_GENERAL` #12). Pool: `1,258 eligible`, `1,896 quarantine`, `502 rejected`, `4 superseded` (still 1,220 remaining unsubmitted eligible rows).
- **MCP evidence:** `docs/telegraph/paid-run-2026-12-23T2302Z.json` verified (5 routed asks with receipt hashes, `spend` $5.00 → $4.86 test USDC, `complete: 0`, `agreed: 4/5`; all served by third-party miners, none by IntelMesh `#7152`, and no `FACT_CHECK_GENERAL` / `GAME_RESULT_GENERAL` asks).

