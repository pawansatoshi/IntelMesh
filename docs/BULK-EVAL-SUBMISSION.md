# Evaluation Pool batch submission: safe owner handoff (26 December 2026)

## Official findings
- [Part 2 rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules), sections 05–08: judges count distinct accepted material with valid references and useful coverage. Submit a complete inventory, provenance, reproducibility, representative evidence, and mission-related real MCP evidence. Pool status alone is not a hackathon entry or judge approval.
- [Signed submission API](https://anjoman.ai/docs/using/hackathon-submission-api): EVAL identifies an individual row hash; the original contributor wallet must sign the exact message. The target account can be different if ownership requirements are satisfied. Rate limit 30 requests/minute. API list covers only entries through that API, not website entries. No documented aggregate or bulk endpoint.
- **Signing header verified (26 December, 13:28 UTC):** an unsigned read-only probe of `POST https://backend.telegraphprotocol.com/hackathon/signed/submissions/list` returned HTTP 400 (`The signed message must start with "Telegraph Hackathon S2P2".`) for `Telegraph Hackathon S2`, and HTTP 401 (`The signature could not be read. Sign the exact message text with personal_sign.`) for `Telegraph Hackathon S2P2`. The Part 2 header is confirmed required. Do not use the old S2 header.
- [Pool guide](https://anjoman.ai/docs/scoring/contribute-evaluation-data): eligible rows are included in a frozen snapshot; this does not establish that a given row was used in a specific epoch or accepted in hackathon judging. Quarantine/admitted/rejected/superseded are not eligible for this conservative plan.

## Current read-only evidence
At 13:30 UTC on 26 December, the public lookup for the repository's known pool contributor returned 3,660 rows: 1,258 eligible, 1,909 quarantine (actively being judged), 489 rejected, 4 superseded. Earlier 10:19 UTC counts were 1,258 eligible, 1,915 waiting, 191 held for review, 292 rejected, 4 superseded ([read-only run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51933787761)). These counts are scoped to that contributor, not automatically to all accounts. The miner account address shown by the portal differs from the contributor address recorded in the pool workflow; do not assume they are interchangeable. Compare actual signed-in account and contributor identity before acting.

The owner's portal screenshots show a Google-login smart wallet and a separate form expanded for each selected row. The official public API uses an EIP-191 signature from the contributing address; a request API key, a fee address or an unrelated wallet is not sufficient. No supported external local signer for this Google-login account has been established. Do not export keys, send keys in chat, create another registration, or transfer funds to work around this. If ownership cannot be demonstrated through a supported signer, use the existing signed-in website or seek a supported bulk feature from Telegraph. No assumption that entering one aggregate inventory automatically files the remaining rows.

## Read-only plan (no submission)
Run in a trusted local environment from repository root. Substitute only public addresses, confirmed by the owner; the known pool address is recorded in the read-only workflow `.github/workflows/deadline-preflight.yml`.

```sh
umask 077
python3 packages/submission/bulk_eval.py plan \
  --contributor PUBLIC_CONTRIBUTOR_WALLET \
  --account PUBLIC_TARGET_ACCOUNT_WALLET \
  --intent FACT_CHECK_GENERAL \
  --intent GAME_RESULT_GENERAL \
  --exclude-hashes-file /tmp/private-already-submitted-hashes.txt \
  --out /tmp/private-intelmesh-eval-plan.json
```

Passing `--intent FACT_CHECK_GENERAL --intent GAME_RESULT_GENERAL` isolates the **1,220 remaining unsubmitted eligible rows** (444 + 776) and avoids duplicating the 37 rows already saved in My submissions (7 triage, 3 academic, 15 CVE, 8 macro, 1 FX convert, 2 FX CAD, 1 FX EUR) as well as the 1 withheld ambiguous `FX_NOW_SEK` row. `--exclude-intent` and `--exclude-hashes-file` (owner-only `0600` newline list or checkpoint JSON) add explicit denylist protection even if more rows graduate from quarantine. For a single-row pilot, use `--row-hash REVIEWED_ROW_HASH`. The plan includes candidate row hashes/intent IDs and aggregate status counts but never question text, secrets or signatures. Keep it private (mode 0600), not in Git, logs or public artifacts. Inspect the exact plan and verify target account. Only eligible rows are included; same-intent duplicate or malformed hashes, mismatched contributor and stale eligibility stop the process. Hashes repeated across different intents are withheld completely, because the documented API addresses rows by hash alone; review them separately.

Before signing anything, run a zero-mutation preflight (validates plan digest, `0600` regular files, live eligibility, contact env vars, `pending` state, `body_for()` length limits, and ETA):

```sh
python3 packages/submission/bulk_eval.py apply \
  --plan /tmp/private-intelmesh-eval-plan.json \
  --checkpoint /tmp/private-intelmesh-eval-checkpoint.json \
  --approved-plan-sha256 REVIEWED_SHA256 --dry-run --limit 1220
```

## Optional owner-run pilot (currently blocked)
This is not a deployment workflow and cannot run automatically. Use only if:
1. The actual original contributor has a supported locally controlled EIP-191 signer; the tool checks recovered address. Smart-contract signatures requiring other verification are not supported by this runner.
2. The exact current Part 2 message header (`Telegraph Hackathon S2P2`) and route have been confirmed, and the target account has the supported login/ownership relationship (pass `--confirm-different-account` explicitly when `account != contributor`).
3. The owner approves the exact SHA-256 plan and one submission; checks My submissions for duplicates; supplies contact information locally as CONTACT_NAME, CONTACT_EMAIL, DISCORD_USERNAME. No credentials are committed or sent in chat.
4. The owner reviews the row-specific evidence (the shared inventory is context only, never a claim all other rows are submitted). Exclude rows unsupported by the mission or independent evidence; restrict the plan with repeated `--intent`, `--exclude-intent`, `--exclude-hashes-file` or `--row-hash` flags, or use the website. Never select all solely because the rows are eligible.

Install `eth-account` in an isolated trusted local environment to verify the signature; no runtime dependencies are needed for the read-only plan. A trusted local signer command receives the exact message on stdin and returns JSON containing only its 65-byte EIP-191 signature, never private keys. No signer implementation or wallet access is supplied here. The pilot refuses to run without all approval flags.

```sh
python3 packages/submission/bulk_eval.py apply \
  --plan /tmp/private-intelmesh-eval-plan.json \
  --checkpoint /tmp/private-intelmesh-eval-checkpoint.json \
  --approved-plan-sha256 REVIEWED_SHA256 --owner-approved \
  --confirmed-part2-signing --limit 1 --signer TRUSTED_LOCAL_SIGNER
```

Verify the result against My submissions. Only when the pilot is independently confirmed and the owner approves the next batch, change the limit for the same reviewed plan. At 24 requests/minute (`INTERVAL=2.5s`), 1,220 rows need at least ~51 minutes plus signing/network time. Checkpoint saves use unique atomic temp files with `fsync`, reject symlinks (`O_NOFOLLOW`), record an in-flight `pending` row before each POST (cleared on 2xx or clean 429; retained on `409`, `5xx`, network/HTTP errors, or malformed `2xx` to block blind retries), and **preserve the lockfile on any error** so ambiguous outcomes must be reconciled against My submissions before resuming.

## Tests and limits
`python3 tests/bulk_eval.py` uses synthetic rows, simulated signatures and mocked responses. No actual wallet, network, paid requests or submitted entries; not evidence of successful EIP-191 signing in the user's smart wallet. This batch tool is prepared only, not approved or executed. The official live interface and user approval remain required. Deadline 2 January 2027 05:29 IST.
