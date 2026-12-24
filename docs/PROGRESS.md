# IntelMesh progress

Last checked 24 December 2026, 05:10 UTC (10:40 AM IST). This is the only current status document. Older handoffs and checkpoints are history. The newest copy is on [`feat/science-workbench`](https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/PROGRESS.md).

> **Blocker: Telegraph's registration page rejected our Miner file on 24 December.** The owner tried the file from commit `c1903ae`. The page reported three errors: `input_schema is required`, `output_schema is required` and `Must validate "then" as "if" was valid`. Our 74 passing live checks test the services, not Telegraph's file rules, so they did not catch this. Telegraph's own documentation calls both fields optional, but [all 120 registered files we read](https://github.com/pawansatoshi/IntelMesh/actions/runs/51514508813) contain them. A corrected file is being prepared. Do not retry until this page says that it passed.

**In short:** the website and 15 Miner services are live and pass our checks. No competition entry has been submitted, and no Miner is registered on Telegraph. The critical path is the corrected file, then Miner registration, then one Telegraph request answered by our own Miner, then the entry form. The official deadline is 1 January 2027, 23:59 UTC (2 January, 5:29 AM IST).

## Master checklist

"Verified" means that the linked evidence was opened or the check was run again. "Reported" means that the workstream said so and the testing workstream has not repeated it.

| # | Item | State | Evidence or next step |
|---|---|---|---|
| 1 | One progress document and dependency map | Done | This page |
| 2 | Pull requests reconciled | Verified. 1 to 32 and the live release are merged, no conflicts. 33 and 34 stay open for the corrected file | [Pull requests](https://github.com/pawansatoshi/IntelMesh/pulls?q=is%3Apr) |
| 3 | Miners at a public address | Verified. Commit `c1903ae`, 74 of 74 live checks | [Release run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513332160) |
| 4 | Limit of 300 calls a minute per caller | Verified. Of 700 calls in 1.6 seconds, 125 were refused, and calls worked again after a minute. The limit is approximate | [Production test](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513793010) |
| 5 | Company filings service | Held back. Reported: the SEC still refuses requests that name only the project and its repository, because it wants an email address | None, unless the owner chooses to share one |
| 6 | Miner registration files | **Rejected by Telegraph's page.** One Miner, `intelmesh`, with 8 question types first and 20 after an update | Corrected file, regression test and an independent check |
| 7 | Miner registration | Not done | Needs item 6 and the owner's wallet |
| 8 | Telegraph request answered by our Miner | Not done | Needs item 7 |
| 9 | Telegraph MCP requests to other Miners | Verified. 13 of 15 answered, $0.14 of test USDC | [Paid run](telegraph/PAID-RUN.md) |
| 10 | Evaluation material | Uploaded, being checked by Telegraph. See the counts below | [Entry draft](SUBMISSION-ENTRIES.md) |
| 11 | Rejected vulnerability pairs | Cause found: this intent wants several CVEs ranked, not one score looked up. 800 replacement pairs are ready, checked only by our program and not uploaded | Two owner signatures. [Details](evaluators/README.md) |
| 12 | Evaluator adapter for academic search | Verified. 240 of 240 pairs, against 151 for the unmodified judge. Our program wrote the pairs, so this is not accuracy on real answers. The rules workstream found the entry eligible without a live server, and the owner approved it on that condition | [Results](../packages/evaluators/adapters), [demo](DEMO-ADAPTER.md) |
| 13 | Website | Verified on `c1903ae`. All 15 services answered, every page is within 90 KB, Lighthouse 99 to 100. Not tested on a real low-end phone or in Safari | [Production test](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513793010) |
| 14 | Daily copy to Google Drive | Reported. The first copy matched its SHA-256 | [Recovery guide](RECOVERY.md) |
| 15 | Six-hour backup on GitHub | **Not working yet.** Runs started by a push pass. No scheduled run had appeared by 04:42 UTC | Check after the 06:23 UTC slot |
| 16 | Contract security | Closed. No new in-scope vulnerability found, so no entry | [Audit log](security) |
| 17 | Full production test | Passed on `c1903ae`. Repeat if a later release changes the served code | [Run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513793010) |
| 18 | Working branch merged into `main` | Approved by the owner, after integration and testing succeed | Needs item 6 |
| 19 | Entries submitted | None | Needs the rows above for each track |

**Evaluation counts** at 04:41 UTC, from [Telegraph's own status](https://github.com/pawansatoshi/IntelMesh/actions/runs/51510869484) and not final:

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
  F[Corrected registration file] --> K[Independent check against Telegraph's file rules]
  K --> M[Merge into main]
  T[Production test, passed] --> M
  K --> S[Owner signs registration]
  S --> Q[Telegraph request answered by our Miner]
  T --> E1[Miner entry]
  Q --> E1
  P[Owner registered for Part 2] --> E1
  P --> E2[Adapter entry]
  V[Replacement vulnerability files] --> U[Owner signs new upload]
  U --> C[Final admission counts]
  C --> E3[Material entry]
  P --> E3
```

The adapter entry does not wait for the Miners. A new release changes the commit and test run that the Miner entry must cite.

## Readiness by track

| Track | Ready | Missing |
|---|---|---|
| Miners | 15 services, 20 question types, demo, live evidence | Accepted file, registration, one request answered by our Miner |
| Evaluator adapters | One adapter, results, demo, form text | Part 2 registration confirmed |
| Evaluation material | 2,599 pairs and 16 sources uploaded, demo | Final accepted counts, batch IDs, review evidence |
| Contract security | No entry | Nothing |

The text to paste is in [FORM-TEXT.md](FORM-TEXT.md), and its evidence and open items are in [SUBMISSION-ENTRIES.md](SUBMISSION-ENTRIES.md). Rules and scoring are in [SUBMISSION-PLAN.md](SUBMISSION-PLAN.md).

## Owner actions

**Do not retry the Miner registration yet.** These are the actions we know of. The project chat carries the single current list, with steps when each one is ready.

1. Confirm registration for [Part 2](https://anjoman.ai/dashboard/hackathon/season-2/part-2).
2. Sign the Miner registration, once the corrected file passes. By Telegraph's published prices the refundable bond is 1.70 test USDC for the first 8 question types and 0.87 more for all 20, plus a little Sepolia test ETH. Go by the amount the wallet shows.
3. Sign the upload of the replacement vulnerability files.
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
| Miners and routing | `claude/project-thread-fkj1qp` | Corrected registration file and regression test |
| Rules and submissions | `claude/project-thread-cimih2` | Final text per track |
| Evaluators | `claude/project-thread-o246jk` | Admission counts |
| Telegraph MCP and backups | `claude/project-thread-3oem5d` | Six-hour schedule, test of our own Miners |
| Website | `claude/project-thread-uwcljt` | Fixes for anything the tests find |
| Testing and integration | `claude/project-thread-camzug` | This page, merges, production test |
| Contract security | `claude/project-thread-kqp0do` | Finished |

Each workstream opens its pull requests into `feat/science-workbench`. The testing workstream reviews, tests and merges them.
