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
