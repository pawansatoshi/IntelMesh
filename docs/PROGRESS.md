# IntelMesh progress

Last checked 24 December 2026, 04:45 UTC (10:15 AM IST). This is the only current status document. Older handoffs and checkpoints are history. The newest copy is on [`feat/science-workbench`](https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/PROGRESS.md).

**In short:** the website and 15 Miner services are live and pass our checks. No competition entry has been submitted, and no Miner is registered on Telegraph. The critical path is Miner registration, then one Telegraph request answered by our own Miner, then the entry form. The official deadline is 1 January 2027, 23:59 UTC (2 January, 5:29 AM IST).

## Master checklist

"Verified" means that the linked evidence was opened or the check was run again. "Reported" means that the workstream said so and the testing workstream has not repeated it.

| # | Item | State | Evidence or next step |
|---|---|---|---|
| 1 | One progress document and dependency map | Done | This page |
| 2 | Pull requests reconciled | Verified. 1 to 26 merged, no conflicts | [Pull requests](https://github.com/pawansatoshi/IntelMesh/pulls?q=is%3Apr) |
| 3 | Miners at a public address | Verified. Commit `d7fe5c9`, 72 of 72 live checks | [Release run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51510415978) |
| 4 | Limit of 300 calls a minute per caller | Released. The free plan accepted it. Not yet tested by exceeding it | Same run |
| 5 | Company filings service | Held back. The SEC refuses requests without a contact. The owner approved naming the project and its repository | Test whether the SEC accepts that |
| 6 | Miner registration files | Prepared, not signed. **Do not sign yet:** the Miners workstream is checking whether a different split of the files is safer | [Files](registration) |
| 7 | Miner registration | Not done | Needs item 6 and the owner's wallet |
| 8 | Telegraph request answered by our Miner | Not done | Needs item 7 |
| 9 | Telegraph MCP requests to other Miners | Verified. 13 of 15 answered, $0.14 of test USDC | [Paid run](telegraph/PAID-RUN.md) |
| 10 | Evaluation material | Uploaded, being checked by Telegraph. See the counts below | [Entry draft](SUBMISSION-ENTRIES.md) |
| 11 | Rejected vulnerability pairs | Cause reported: this intent wants ranking questions, not single lookups. Replacement files are being built | Evaluator workstream |
| 12 | Evaluator adapter for academic search | Verified. 240 of 240 pairs, against 151 for the unmodified judge. Our program wrote the pairs, so this is not accuracy on real answers. The owner approved an entry without a live server if the official rules allow it | [Results](../packages/evaluators/adapters), [demo](DEMO-ADAPTER.md) |
| 13 | Website | Verified on the previous release. Largest page 80 KB, Lighthouse 99 to 100 | [Public check](https://github.com/pawansatoshi/IntelMesh/actions/runs/51466371509). Repeat on the final release |
| 14 | Daily copy to Google Drive | Reported. The first copy matched its SHA-256 | [Recovery guide](RECOVERY.md) |
| 15 | Six-hour backup on GitHub | **Not working yet.** Runs started by a push pass. No scheduled run had appeared by 04:42 UTC | Check after the 06:23 UTC slot |
| 16 | Contract security | Closed. No new in-scope vulnerability found, so no entry | [Audit log](security) |
| 17 | Full production test | Waiting for the final Miner release | Testing workstream |
| 18 | Working branch merged into `main` | Approved by the owner, after integration and testing succeed | Needs item 17 |
| 19 | Entries submitted | None | Needs the rows above for each track |

**Evaluation counts** at 04:37 UTC, reported by the evaluator workstream and not final:

| Status | Question pairs | Reference sources |
|---|---:|---:|
| Accepted | 38 | 7 |
| Waiting for the first check | 2,513 | 0 |
| Held for review | 29 | 0 |
| Rejected | 19 | 5 |
| Duplicate of an existing source | 0 | 4 |

## What depends on what

```mermaid
flowchart TD
  F[Final registration files] --> R[Final Miner release]
  R --> T[Full production test]
  T --> M[Merge into main]
  F --> S[Owner signs registration]
  R --> S
  S --> Q[Telegraph request answered by our Miner]
  T --> E1[Miner entry]
  Q --> E1
  P[Owner registered for Part 2] --> E1
  P --> E2[Adapter entry]
  L[Official eligibility without a live server] --> E2
  V[Replacement vulnerability files] --> U[Owner signs new upload]
  U --> C[Final admission counts]
  C --> E3[Material entry]
  P --> E3
```

The adapter entry does not wait for the Miners. A new release changes the commit and test run that the Miner entry must cite.

## Readiness by track

| Track | Ready | Missing |
|---|---|---|
| Miners | 15 services, 20 question types, demo, live evidence | Registration, one request answered by our Miner, final commit and run |
| Evaluator adapters | One adapter, results, demo | Eligibility confirmed against the official rules |
| Evaluation material | 2,599 pairs and 16 sources uploaded, demo | Final accepted counts, batch IDs, review evidence |
| Contract security | No entry | Nothing |

Entry text and its open items are in [SUBMISSION-ENTRIES.md](SUBMISSION-ENTRIES.md). Rules and scoring are in [SUBMISSION-PLAN.md](SUBMISSION-PLAN.md).

## Owner actions

Nothing needs signing right now. These are the actions we know of. The project chat carries the single current list, with steps when each one is ready.

1. Confirm registration for [Part 2](https://anjoman.ai/dashboard/hackathon/season-2/part-2).
2. Sign the Miner registration, once the files are final. The refundable bond is about 2.36 test USDC by the published contract code, plus a little Sepolia test ETH. Go by the amount the wallet shows.
3. Sign the replacement vulnerability files, if the evaluator workstream finishes them.
4. Submit each finished entry on the [official form](https://anjoman.ai/dashboard/submit).

## Architecture

```mermaid
flowchart LR
  B[Browser] --> W[Cloudflare Worker: intelmesh]
  G[Telegraph network] -. after registration .-> W
  W --> P[web/: static pages and 15 calculators]
  W --> K[miners/: input checks, comparison, evidence, errors]
  K --> S[Official public sources]
  A[GitHub Actions] -->|deploy, then live checks| W
  A --> TC[packages/telegraph: MCP client]
  TC --> G
```

- **One free Worker** serves the website and the Miner API. Its limit of 100,000 requests a day is shared with the owner's other Workers. See [MINERS.md](MINERS.md).
- **Miners** check the input, ask independent sources, compare them and return the evidence. If no source can answer, they return an error.
- **Evaluator work** in `packages/evaluators` and `packages/evaluation-material` runs in GitHub Actions and is not part of the live service. See the [evaluator notes](evaluators/README.md).
- **AXIOM** keeps a copy of `main`. It does not run this code.

## Addresses

| What | Where |
|---|---|
| Website | https://intelmesh.pawansatoshi.workers.dev |
| Services and their inputs | https://intelmesh.pawansatoshi.workers.dev/v1/miners |
| Health and deployed commit | https://intelmesh.pawansatoshi.workers.dev/v1/health |
| Workflow runs | https://github.com/pawansatoshi/IntelMesh/actions |

A release is a push with `[deploy]` in its message on the Miners branch. A push to `main` deploys nothing.

## Workstreams

| Workstream | Branch | Working on |
|---|---|---|
| Miners and routing | `claude/project-thread-fkj1qp` | Registration files, filings contact, final release |
| Rules and submissions | `claude/project-thread-cimih2` | Eligibility and final text per track |
| Evaluators | `claude/project-thread-o246jk` | Replacement files, admission counts |
| Telegraph MCP and backups | `claude/project-thread-3oem5d` | Six-hour schedule, test of our own Miners |
| Website | `claude/project-thread-uwcljt` | Known gaps, fixed together with the next release |
| Testing and integration | `claude/project-thread-camzug` | This page, merges, production test |
| Contract security | `claude/project-thread-kqp0do` | Finished |

Each workstream opens its pull requests into `feat/science-workbench`. The testing workstream reviews, tests and merges them.
