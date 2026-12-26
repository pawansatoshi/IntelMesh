# Evaluation Pool submission checkpoint — 26 December 2026

Verified by the signed-in Anjoman Part 2 **My submissions** page, after Google OAuth sign-in and the owner's explicit approval of eligible Evaluation Pool submissions.

| Intent | Eligible portal rows | Saved contributions | Remaining eligible |
|---|---:|---:|---:|
| VULNERABILITY_TRIAGE_GENERAL | 7 | 7 | 0 |
| ACADEMIC_SEARCH_GENERAL | 3 | 3 | 0 |
| CVE_LOOKUP_CVSS | 15 | 15 | 0 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 8 | 8 | 0 |
| CURRENCY_EXCHANGE_CONVERT | 1 | 1 | 0 |
| FX_NOW_CAD | 2 | 2 | 0 |
| FX_NOW_EUR | 1 | 1 | 0 |
| FX_NOW_SEK | 1 | 0 | 1 (withheld) |
| FACT_CHECK_GENERAL | 444 | 0 | 444 |
| GAME_RESULT_GENERAL | 776 | 0 | 776 |
| **Total** | **1258** | **37** | **1221** |

37 includes the original pilot; 36 new contributions saved. The one FX_NOW_SEK row shares a hash with a rejected CURRENCY_EXCHANGE_CONVERT record and was deliberately withheld. Thus 1,220 distinct eligible unsubmitted rows remain in the reviewed scope.

The portal confirmed received batches and all 37 records in My submissions. Submission is not judge acceptance, independent review, active snapshot inclusion or payout. Related rather than direct MCP calls for CVE and FX were explicitly labeled. Historical evidence: [MCP run](https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/telegraph/PAID-RUN.md), [guided demo](https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/DEMO-MATERIAL.md), [pool status](https://github.com/pawansatoshi/IntelMesh/actions/runs/51933941251).

No funds spent or production deployment, registration, wallet, or consent settings changed. Portal submission controls are per row; parallel UI field entry caused mismatches, and sequential UI actions hit intermittent timeouts. Do not retry an ambiguous save without reconciling My submissions. The signed bulk API still needs the verified contributor signer or an officially supported Google-smart-account signing flow; no credentials, keys, cookies, or session tokens are stored here.

Remaining high-volume FACT_CHECK and GAME_RESULT rows should be processed only with truthful mission-related portfolio evidence, explicit limitations, and deduplication. Direct matching MCP requests for those two intents are not present in the cited historical run. Do not imply such a request happened. An official bulk pathway or organizer confirmation of evidence reuse would be preferable to hours of individual UI forms. Do not upload private evaluation questions publicly.


## Follow-up audit — 26 December 2026

- Official [signed-submission documentation](https://anjoman.ai/docs/using/hackathon-submission-api), retrieved today: EVAL uses `POST /hackathon/signed/eval-submissions`, a fresh EIP-191 signature bound to one row hash and contributor account per request. There is no documented multi-row endpoint or single signature for many rows. Limit: 30 requests/minute; signature validity: 10 minutes. 1,220 requests require at least about 41 minutes at the ceiling, plus validation/reconciliation. A new unrelated wallet cannot sign for the original contributor. Do not extract the Google smart wallet key or session credential.
- Direct public registry check of [IntelMesh #7152](https://anjoman.ai/dashboard/explore/miners/7152), refreshed: pending; six of eight intents passed, VULNERABILITY_TRIAGE_GENERAL waiting for an operator, MACRO_ECONOMIC_INDICATOR_GENERAL queued (#54). Existing v1 YAML unchanged.
- Owner supplied organizer message reporting that the paymaster was funded. This is reported, not a verified successful transaction. Funding addresses gas sponsorship; it does not establish support for bulk EIP-191 signing.
- The historical paid MCP record contains neither FACT_CHECK_GENERAL nor GAME_RESULT_GENERAL. Obtain mission-related MCP evidence via the official supported client with separately authorized testnet spending, or obtain organizer confirmation of a valid reusable evidence approach; no fabricated or mismatched claim.
- Current browser was signed out; wallet sign-in requires explicit owner authorization. No new submission, signature, spending, registration update or deployment performed in this audit. Do not retry an ambiguous prior submission or send a quarantined record. If a supported signing flow is confirmed, first reconcile My submissions, then use new signatures per unique eligible row, paced below the documented rate, and checkpoint successful receipt IDs privately. Stop and reconcile after ambiguous failures; do not blindly retry.
- For the Miner update, validate the frozen v3 manifest and same-account existing registration before the owner signs any displayed testnet bond; preserve the previous six passed results and record the resulting identity and validation states. No create/deregister workaround.

## Autonomous execution audit — 26 December 2026, 13:27–13:30 UTC

- **Live signed-API header verified** against `https://backend.telegraphprotocol.com/hackathon/signed/submissions/list` with a harmless invalid signature (zero submissions made):
  - `Telegraph Hackathon S2P2` → HTTP 401 (`The signature could not be read. Sign the exact message text with personal_sign.`)
  - `Telegraph Hackathon S2` → HTTP 400 (`The signed message must start with "Telegraph Hackathon S2P2".`)
  This closes the header compatibility gap. The remaining blocker for bulk submission of the 1,220 rows is signer access: the Google-login smart wallet has no authorized external EIP-191 signer available here, and no keys/cookies/tokens are extracted or stored.
- **Live pool snapshot** (`0x9544ca3319bff138bb9e75329d2297a1ee70eb32`, 3,660 total rows; `quarantine` actively draining into `rejected` between reads):
  - 13:27 UTC: `eligible: 1,258`, `quarantine: 1,912`, `rejected: 486`, `superseded: 4`
  - 13:30 UTC: `eligible: 1,258`, `quarantine: 1,909`, `rejected: 489`, `superseded: 4`
  - 5 cross-intent duplicate hashes exist; 1 is `eligible` (`59991b68ec6e8e5d...`, shared by `FX_NOW_SEK` eligible and `CURRENCY_EXCHANGE_CONVERT` rejected) and remains withheld.
  - Per-intent eligible counts remain unchanged: 37 already saved via the portal (7 triage, 3 academic, 15 CVE, 8 macro, 1 FX convert, 2 FX CAD, 1 FX EUR), 1 withheld (`FX_NOW_SEK`), and **1,220 remaining unsubmitted eligible rows** (`444 FACT_CHECK_GENERAL` + `776 GAME_RESULT_GENERAL`).
  - Read-only `bulk_eval.py plan` verified live (temp plan files deleted immediately; no row text exported):
    - All non-ambiguous eligible (1,257 rows, placeholder `--account == --contributor`): SHA-256 `6a3c12ea0a7e50021005f4a26a08bcd3f5ab2032fc832244fce43f6dac75b6b5`
    - Remaining unsubmitted scope (`--intent FACT_CHECK_GENERAL --intent GAME_RESULT_GENERAL`, 1,220 rows, placeholder `--account == --contributor`): SHA-256 `c6f454013fcc6c03c7474e3652c4abe7558f1d91e4fb27627ecf5fdb6183c6e3`
  - Owner must regenerate the plan locally with their actual target account wallet if different from `0x9544...`, reconcile My submissions first, verify mission-relevant evidence and limitations for `FACT_CHECK_GENERAL` / `GAME_RESULT_GENERAL`, and run a 1-row pilot before any batch. At 24 req/min (`INTERVAL=2.5s`), 1,220 rows take at least ~51 minutes plus signing/network latency.
- **Live Miner #7152 verified** via `https://devnode.telegraphprotocol.com/api/miners/7152/validation` at 13:27 UTC: all **20 intents** are now registered on `#7152` (`activation_status: pending`, `routable: false`): 4 approved (`CVE_LOOKUP_CVSS` 2/2, `WEATHER_CHECK_TEMPERATURE` 2/3, `FX_NOW_SEK` 1/1, `CURRENCY_EXCHANGE_CONVERT` 2/2), 1 running (`ACADEMIC_SEARCH_GENERAL`), and 15 queued (positions #9–#30, plus `FX_NOW_CAD` #67 and `FX_NOW_EUR` #68). Both live hosted YAML digests match local files.
- **13:40 UTC re-check:** `#7152` remains `pending` (`routable: false`), 4 approved and 16 queued (`ACADEMIC_SEARCH_GENERAL` re-queued at #65; `TRAVEL_DISRUPTION_GENERAL` #7; `WALLET_BALANCE_CHECK_GENERAL` #12). Pool: `eligible: 1,258`, `quarantine: 1,896`, `rejected: 502`, `superseded: 4` (1,220 remaining unsubmitted eligible rows unchanged).
- **No mutations performed:** zero submissions, zero signatures, zero spend, zero registration changes, zero production deployments, zero credentials exposed.

