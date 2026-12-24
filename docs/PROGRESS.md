# IntelMesh progress

Last checked 24 December 2026, 05:50 UTC (11:20 AM IST). This is the only current status document. Older handoffs and checkpoints are history. The newest copy is on [`feat/science-workbench`](https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/PROGRESS.md).

> **Registration is still blocked. Nothing is registered, and Telegraph has not yet read the corrected file.** To retry, empty the address box, paste `https://intelmesh.pawansatoshi.workers.dev/miner-v1.yaml` and check that the box ends in `miner-v1.yaml`. Its SHA-256 is `0xfb29947e80d11e5135925ab71ef9ac7a4206ed58532a27913d2286aed1c492a5`. Telegraph's page refused these attempts on 24 December:
>
> 1. **Missing schemas.** The file from commit `c1903ae` gave `input_schema is required`, `output_schema is required` and `Must validate "then" as "if" was valid`. Our live checks test the services, not Telegraph's file rules, so they missed this. The corrected file has both, and a test reproduces the three errors on the old one.
> 2. **`Link is not publicly downloadable (HTTP 404)` at the short address: cause found.** Our Cloudflare log shows that at 05:26:35 and 05:27:31 UTC the page was asked for `/miner-v1.yamlirst.yamlfirst.yaml`. Pieces of the old address were still in the box behind the new one. Two workstreams read the log separately and found the same two requests. The log holds no failed request for the correct address after the release settled.
> 3. **The same error at the earlier GitHub address: cause unknown.** We have no log for GitHub. That address answered every request of ours.
>
> The file itself passed [120 requests without sign-in](https://github.com/pawansatoshi/IntelMesh/actions/runs/51516871527). Every key and type in it also occurs in 500 active registered files, and all its endpoints answered in the declared format. Telegraph's own validator needs the owner's sign-in, so its page is still the first official check. Do not deploy until the Miner is active, because the site gives a few 404 replies for some seconds after a release.
>
> **The "Build a YAML" form** is only a fallback. It also asks for a hosted file at the end, and it leaves out `intent_mapping`. The [values for it](BUILDER-FALLBACK.md) were compared by script with the registration file: all 8 endpoints, question types, inputs and both schemas are the same. Its Integration ID is optional and ignored by Telegraph, so there is no ID to find.

**In short:** the website and 15 Miner services are live and pass our checks. No competition entry has been submitted, and no Miner is registered on Telegraph. The critical path is Telegraph's acceptance of the corrected file, then Miner registration, then one Telegraph request answered by our own Miner, then the entry form. The official deadline is 1 January 2027, 23:59 UTC (2 January, 5:29 AM IST).

## Master checklist

"Verified" means that the linked evidence was opened or the check was run again. "Reported" means that the workstream said so and the testing workstream has not repeated it.

| # | Item | State | Evidence or next step |
|---|---|---|---|
| 1 | One progress document and dependency map | Done | This page |
| 2 | Pull requests reconciled | Verified. 1 to 41 merged, no open conflicts | [Pull requests](https://github.com/pawansatoshi/IntelMesh/pulls?q=is%3Apr) |
| 3 | Miners at a public address | Commit `2e6b18d` is live. 73 of 74 live checks passed: one paper search missed a title when two sources did not answer. The services' code is the same as in `c1903ae`, which passed 74 of 74 | [Newest run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51516459274), [earlier run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513332160) |
| 4 | Limit of 300 calls a minute per caller | Verified. Of 700 calls in 1.6 seconds, 125 were refused, and calls worked again after a minute. The limit is approximate | [Production test](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513793010) |
| 5 | Company filings service | Held back. Reported: the SEC still refuses requests that name only the project and its repository, because it wants an email address | None, unless the owner chooses to share one |
| 6 | Miner registration files | Corrected and downloadable. Not yet judged by Telegraph. One Miner, `intelmesh`, with 8 question types first and 20 after an update | [Steps](REGISTRATION.md), [audit](https://github.com/pawansatoshi/IntelMesh/actions/runs/51516871527) |
| 7 | Miner registration | Blocked, not done | Needs the owner: retry with an emptied address box, then sign |
| 8 | Telegraph request answered by our Miner | Not done | Needs item 7 |
| 9 | Telegraph MCP requests to other Miners | Verified. 13 of 15 answered, $0.14 of test USDC | [Paid run](telegraph/PAID-RUN.md) |
| 10 | Evaluation material | Uploaded, being checked by Telegraph. See the counts below | [Entry draft](SUBMISSION-ENTRIES.md) |
| 11 | Rejected vulnerability pairs | Fixed for new pairs. This intent wants several CVEs ranked, not one score looked up. The owner uploaded 800 replacement pairs, and so far one ranking and one lookup are accepted, with 19 of each held for review. Most of the 670 old vulnerability pairs will probably be rejected | [Details](evaluators/README.md) |
| 12 | Evaluator adapter for academic search | Verified. 240 of 240 pairs, against 151 for the unmodified judge. Our program wrote the pairs, so this is not accuracy on real answers. The rules workstream found the entry eligible without a live server, and the owner approved it on that condition | [Results](../packages/evaluators/adapters), [demo](DEMO-ADAPTER.md) |
| 13 | Website | Verified on `c1903ae`. All 15 services answered, every page is within 90 KB, Lighthouse 99 to 100. Not tested on a real low-end phone or in Safari | [Production test](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513793010) |
| 14 | Daily copy to Google Drive | Reported. The first copy matched its SHA-256 | [Recovery guide](RECOVERY.md) |
| 15 | Six-hour backup on GitHub | **Not working yet.** Runs started by a push pass. No scheduled run had appeared by 04:42 UTC | Check after the 06:23 UTC slot |
| 16 | Contract security | Closed. No new in-scope vulnerability found, so no entry | [Audit log](security) |
| 17 | Full production test | Passed on `c1903ae`. Repeat if a later release changes the served code | [Run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513793010) |
| 18 | Working branch merged into `main` | Done at 05:33 UTC with the owner's approval, checks passed. Later document changes follow in batches | [Pull request 39](https://github.com/pawansatoshi/IntelMesh/pull/39) |
| 19 | Entries submitted | None | Needs the rows above for each track |

**Evaluation counts** at 05:13 UTC, from [Telegraph's own status](https://github.com/pawansatoshi/IntelMesh/actions/runs/51515538344) and not final:

| Status | Question pairs |
|---|---:|
| Accepted | 40 |
| Waiting for the first check | 3,275 |
| Held for review | 65 |
| Rejected | 19 |

Of the 16 reference sources, 7 were accepted, 5 rejected and 4 were duplicates of sources Telegraph already had.

## What depends on what

```mermaid
flowchart TD
  F[Corrected registration file] --> K[Our audit, passed]
  K --> M[Merged into main]
  T[Production test, passed] --> M
  K --> O[Telegraph's page accepts the file]
  O --> S[Owner signs registration]
  S --> Q[Telegraph request answered by our Miner]
  T --> E1[Miner entry]
  Q --> E1
  P[Owner registered for Part 2] --> E1
  P --> E2[Adapter entry]
  U[3,399 pairs uploaded] --> C[Final admission counts]
  C --> E3[Material entry]
  P --> E3
```

The adapter entry does not wait for the Miners. A new release changes the commit and test run that the Miner entry must cite.

## Readiness by track

| Track | Ready | Missing |
|---|---|---|
| Miners | 15 services, 20 question types, demo, live evidence | Telegraph's acceptance of the file, registration, one request answered by our Miner |
| Evaluator adapters | One adapter, results, demo, form text | Part 2 registration confirmed |
| Evaluation material | 3,399 pairs and 16 sources uploaded, demo | Final accepted counts, batch IDs, review evidence |
| Contract security | No entry | Nothing |

The text to paste is in [FORM-TEXT.md](FORM-TEXT.md), and its evidence and open items are in [SUBMISSION-ENTRIES.md](SUBMISSION-ENTRIES.md). Rules and scoring are in [SUBMISSION-PLAN.md](SUBMISSION-PLAN.md).

## Owner actions

These are the actions we know of. The project chat carries the single current list, with steps when each one is ready.

1. Confirm registration for [Part 2](https://anjoman.ai/dashboard/hackathon/season-2/part-2).
2. Retry the Miner file on Telegraph's page by following [these steps](REGISTRATION.md). Empty the address box before pasting. If it passes, sign. If it shows any error, stop and send it to us. By Telegraph's published prices the refundable bond is 1.70 test USDC for the first 8 question types and 0.87 more for all 20, plus a little Sepolia test ETH. Go by the amount the wallet shows.
3. Submit each finished entry on the [official form](https://anjoman.ai/dashboard/submit).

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
| Registration files | https://intelmesh.pawansatoshi.workers.dev/miner-v1.yaml (8 question types) and [miner-v2.yaml](https://intelmesh.pawansatoshi.workers.dev/miner-v2.yaml) (all 20) |
| Health and deployed commit | https://intelmesh.pawansatoshi.workers.dev/v1/health |
| Workflow runs | https://github.com/pawansatoshi/IntelMesh/actions |

A release is a push with `[deploy]` in its message on the Miners branch. A push to `main` deploys nothing.

## Workstreams

| Workstream | Branch | Working on |
|---|---|---|
| Miners and routing | `claude/project-thread-fkj1qp` | Registration support, fixes for anything Telegraph's page reports |
| Rules and submissions | `claude/project-thread-cimih2` | Final text per track |
| Evaluators | `claude/project-thread-o246jk` | Admission counts |
| Telegraph MCP and backups | `claude/project-thread-3oem5d` | Six-hour schedule, test of our own Miners |
| Website | `claude/project-thread-uwcljt` | Fixes for anything the tests find |
| Testing and integration | `claude/project-thread-camzug` | This page, merges, production test |
| Contract security | `claude/project-thread-kqp0do` | Finished |

Each workstream opens its pull requests into `feat/science-workbench`. The testing workstream reviews, tests and merges them.
