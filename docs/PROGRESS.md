# IntelMesh progress

## 29 December 2026, 16:52 UTC (10:22 PM IST): past weather repaired and checked

The active Miner `7329` now reads NOAA's station records for days older than two weeks. A separate check, which shares no code with the Miner, asked the live service about 22 past days and compared the stations it used with NOAA's raw files. [All 44 station values match](https://github.com/pawansatoshi/IntelMesh/actions/runs/52567428083).

The first check found a wrong answer: 27.2 °C for London on 19 July 2022, a record heat day. NOAA's British files from one source, marked E, date the high one day early. This held in all [56 station-years tested](https://github.com/pawansatoshi/IntelMesh/actions/runs/52564657045). Files marked S were on the right day in all 10. The first repair moved both kinds, on our own wrong advice. The live version moves only those marked E. For London it now gives 30.8, 37.1, 40.2 and 27.2 °C for 17 to 20 July 2022, as in the Heathrow record. In a [test of 50 countries](https://github.com/pawansatoshi/IntelMesh/actions/runs/52561258133), one South African station was also a day off.

Limits: we chose the days. Matching NOAA's files shows that the Miner reads them correctly, not that every station is right. Where no station report is complete, as for Cape Town on 10 February 2024, the answer is an estimate for the area and says so.

## 29 December 2026, 15:48 UTC (9:18 PM IST): results of the four registrations

Read from [Telegraph's public record](https://github.com/pawansatoshi/IntelMesh/actions/runs/52555270055):

| Miner | Question types | Telegraph's result |
|---|---|---|
| `7665` CVE | CVE_LOOKUP_CVSS | **Active**, 2 of 2 passed |
| `7667` Certificate | SSL_VERIFICATION_CERT | **Active**, 1 of 1 passed |
| `7666` FX | FX_NOW_EUR, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT | **Active**, 1 of 1 passed for each type |
| `7664` Forecast | WEATHER_FORECAST_GENERAL | **Rejected**, 5 of 5 answered but 2 passed, 3 needed |

With `7337` and `7329`, five Miners are active. The forecast left out expected rain. It is repaired and live, and a new file, `intelmesh-outlook.yaml`, is ready but not registered when this was written. Ten live forecasts [agreed](https://github.com/pawansatoshi/IntelMesh/actions/runs/52499570845) with a separate reading of the source. Outside the United States and the Nordic region the chance of rain is our own rough estimate: 13 points off on average at 42 US places and 15 at 25 Nordic ones. An earlier figure of 20.5 for the Nordic places was a mistake in our measurement, which counted hours after the window.

## 29 December 2026 — four additional specialist registrations

The signed-in Anjoman portal displayed **Miner registered** and returned a separate Sepolia transaction for each of these four descriptors pinned to `7628289e3db1453bbb325a5446643818ae37c045`. The owner approved a maximum 1.40 test USDC bond across the 12 candidates; actual quoted bonds for these four total 0.42 test USDC. Gas was sponsored. No existing registration was edited or deregistered.

| Specialist | Intent(s) | Test USDC bond | Registration transaction |
|---|---|---:|---|
| Forecast | WEATHER_FORECAST_GENERAL | 0.07 | [Receipt](https://sepolia.etherscan.io/tx/0x012845cce4fe025c38698b5dee6c7b6474f58126f2e24639418ee97950573b31) |
| CVE | CVE_LOOKUP_CVSS | 0.07 | [Receipt](https://sepolia.etherscan.io/tx/0x4f5b60818ddb479f7dcfc6c6e3e13b985c563c18fb9ab2c38982c87f823df414) |
| FX | FX_NOW_EUR, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT | 0.21 | [Receipt](https://sepolia.etherscan.io/tx/0xaf86391d3b74ea5fad781132cf34532a6b15608f083bfbbe7393a3857fa8ee95) |
| Certificate | SSL_VERIFICATION_CERT | 0.07 | [Receipt](https://sepolia.etherscan.io/tx/0x3875b7589a143212fe5cd97525938ea6b59334b0b35cb3500aba14e032ea8bee) |

These are **registration confirmations, not activation or hackathon entry confirmations**. The dashboard still showed two live and nine rejected older registrations immediately after the fourth receipt; the new registration IDs were not indexed in the visible list. Reconcile all four transaction receipts with the registry before any retry or further bond expenditure. The portal's endpoint preflight marked them accepted, including HTTP 400 responses on parameterless probes; that does not establish graded answer accuracy. Eight other candidate descriptors are still not registered: grid-price, wallet, vendor, registry, DNS, storm, patch-order, literature. The remaining approved ceiling is 0.98 test USDC, not an instruction to expend it blindly. Do not repeat these four transactions.

## Current checkpoint: 29 December 2026 (submission reconciliation)

- **Live service: verified.** The address runs `683fa4a`, and `main` contains it. Its [release run](https://github.com/pawansatoshi/IntelMesh/actions/runs/52637584119) passed all 116 live cases. We chose the cases ourselves, so this does not measure accuracy on other questions. An earlier release the same day repaired an error in the active Miner `7337`: it refused questions about 2026 and the country name "EUR". Twelve live monthly unemployment figures were [compared](https://github.com/pawansatoshi/IntelMesh/actions/runs/52554710772) with separately read sources. Ten match, and two are a month newer than the other source, so they could not be compared.
- **Paper search: repaired, with known gaps.** We asked the live service for [18 well-known papers](https://github.com/pawansatoshi/IntelMesh/actions/runs/52638469036) by title. For 15 the original came first. For "Generative Adversarial Nets" a 2023 book chapter came first, for "A Mathematical Theory of Communication" a 2009 reprint, and "Deep learning" was read as a subject. OpenAlex refused all 18 requests, so the search runs without it for now. We chose the papers ourselves. This Miner is not registered.
- **Registration files: checked.** A [separate check](https://github.com/pawansatoshi/IntelMesh/actions/runs/52500161163) found every hash and input of the 13 single files correct. The certificate check [agreed](https://github.com/pawansatoshi/IntelMesh/actions/runs/52466347509) with Python's own TLS library on all 15 websites that both could judge. It does not check revocation. Known weakness of the supplier check: "Siemens" alone still picks a small Belgian company first, and lists others.
- **Miners: reported from Telegraph's public status on 29 December.** `7337` (economic indicators) and `7329` (forecast verification) are active. Eight of the ten specialists of 27 December and the older `7152` were rejected, with the reasons in the [readiness note](LIVE-READINESS-E289-2026-12-27.md). Both active Miners have now been submitted in the signed-in Anjoman Part 2 portal on 29 December 2026. My submissions shows `intelmesh-macro` and `intelmesh-weather-verify`, and the portal displayed “Your Part 2 submission has been received.” Entries use the separate service folders, recorded validation, and actual named-miner MCP receipts from run [52423145771](https://github.com/pawansatoshi/IntelMesh/actions/runs/52423145771), with own-use and known limitations disclosed. No additional spend or registration change was made. The files they were registered with stay unchanged.
- **Adapter `2156`:** rejected by Telegraph on 29 December at 19:16 UTC, without a score. Our server was off for all three of its calls, because we had wrongly advised starting it only shortly before a check ([corrected advice](evaluators/SERVER.md)). It is still on the hackathon form, where its status has to be corrected. Two more adapters are ready but not registered. By our recount of the stored scores, vulnerability ranking gets 230 of 240 pairs right against 140 for the unmodified model. Event outcomes gets 299 of 300 against 280, but on answers judged by people only 179 of 211 against 170. The full path with Telegraph's engine of 28 December has not been tried ([details](evaluators/README.md)).
- **Cycle without a person or AI: proven.** From 24 to 28 December, 17 scheduled runs in a row asked all 20 question types, ran the checks and merged their own record, with every call answered ([record](live-record/README.md), [latest run](https://github.com/pawansatoshi/IntelMesh/actions/runs/52404354598)). Gaps between runs reached about ten hours, because GitHub skips scheduled runs. Backups ran 15 times in the same days, and each one restores its copy and tests it ([latest](https://github.com/pawansatoshi/IntelMesh/actions/runs/52401120944)).
- **Failed checks on the automatic record's pull requests: no test failed.** The cycle runs all checks before it opens the pull request and merges about three seconds later. GitHub then started a second check run that ended without a single job. That second run is now skipped when only the record changed, and the [next record](https://github.com/pawansatoshi/IntelMesh/pull/89) had no failed check.
- **One line of work again.** `feat/science-workbench` now contains everything that is on `main`. Release only from this version or a newer one.

## Checkpoint of 26 December 2026 (20:23 UTC), superseded where different

- **[Live completion ledger](COMPLETION-LEDGER-2026-12-26.md)** | **[Research ledger](research/README.md)** | **[WFV adapter plan](evaluators/WEATHER-FORECAST-VERIFY-PLAN-2026-12-26.md)** | **[Specialists](registration/specialists/manifest.json)**.
- **Miner `#7152` — `rejected` again (`20:06:43Z` / `20:09:18Z`):** `VULNERABILITY_TRIAGE_GENERAL` (`2/3` answered, `0/3` halfway) and `MINING_HASHPRICE_VERIFY_GENERAL` (`5/5` answered, `0/5` halfway); `17` cancelled. **ROOT CAUSE FOUND:** `7/7` top-ranked judgment leaders declare `semantics.signal_mapping.reason_field` + plain-English `answer` prose; `intelmesh-v4-recovery.yaml` declared **`0/19`**. Added verdict-first `result.answer` prose to all 13 judgment miners (+ `hashprice_sats_per_th_day`), fixed `STORM_ALERT_GENERAL` so missing observations return **`UNKNOWN/null`** (never `LOW`), and generated [`intelmesh-v5-recovery.yaml`](registration/intelmesh-v5-recovery.yaml) + **10 fault-isolated specialist YAMLs** (`$0` extra bond on unique intents per Telegraph docs!).
- **Adapter `#2156` (`ACADEMIC_SEARCH`):** Still `pending` (`awaiting_seed_epoch`; Epoch 283 `next_epoch_at: 23:17:35Z`). Blueprint ready for **`WEATHER_FORECAST_VERIFY`** (`champion: null`, 31 scored miners).
- **Eval Pool (`20:23 UTC`):** **`1,284` distinct non-ambiguous eligible** (+16!). Readiness gates: **`4/6` passing**.
- **Connected plugins:** `github`, `HF_TOKEN` (`pawansatoshi`, HTTP `200`), `google-cloud-agy-remote-beta` (connected, nothing deployed), `gdrive` (logged in; backup check logged separately).
- **PARL tooling & verification:** Added UCB1 bandit, beam search, Beta-Binomial reliability, failure clustering, Brier score, and champion-challenger gate to [`scripts/research_cycle.py`](../scripts/research_cycle.py). `67/67` miner/adapter tests, all JS/Python suites, and `4/4` `UNKNOWN`/prose checks **pass**.
- Owner approval required before Worker deploy, registration changes, spending, or submissions. Deadline 2 January 2027 05:29 IST.

## Historical checkpoint (24 December; superseded where inconsistent)

Last checked 24 December 2026, 14:34 UTC (8:04 PM IST). This section is historical. The current checkpoint above supersedes it. The newest copy is on [`feat/science-workbench`](https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/PROGRESS.md).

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
| 2 | Pull requests reconciled | Verified. 1 to 62 are merged | [Pull requests](https://github.com/pawansatoshi/IntelMesh/pulls?q=is%3Apr) |
| 3 | Miners at a public address | Commit `41584ed` is live since 14:29 UTC and stays until the Miner is active. It passed the health check, and all 20 question types answered at the addresses in the registration files. In the wider test 82 of 84 checks passed: past weather and one mining question failed because outside sources did not answer. The release before it, `a8c75e2`, passed 84 of 84. The only difference is a second copy of the official vulnerability records and a shorter wait in weather answers | [Release and tests](https://github.com/pawansatoshi/IntelMesh/actions/runs/51604763371), [the one before](https://github.com/pawansatoshi/IntelMesh/actions/runs/51603337346) |
| 4 | Limit of 300 calls a minute per caller | Verified. Of 700 calls in 1.6 seconds, 125 were refused, and calls worked again after a minute. The limit is approximate | [Production test](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513793010) |
| 5 | Company filings service | Held back. Reported: the SEC still refuses requests that name only the project and its repository, because it wants an email address | None, unless the owner chooses to share one |
| 6 | Miner registration files | Corrected and downloadable. Not yet judged by Telegraph. One Miner, `intelmesh`, with 8 question types first and 20 after an update | [Steps](REGISTRATION.md), [audit](https://github.com/pawansatoshi/IntelMesh/actions/runs/51516871527) |
| 7 | Miner registration | Blocked, not done | Needs the owner: retry with an emptied address box, then sign |
| 8 | Telegraph request answered by our Miner | Not done | Needs item 7 |
| 9 | Telegraph MCP requests to other Miners | Verified. 13 of 15 answered, $0.14 of test USDC | [Paid run](telegraph/PAID-RUN.md) |
| 10 | Evaluation material | Uploaded, being checked by Telegraph. See the counts below | [Entry draft](SUBMISSION-ENTRIES.md) |
| 11 | Rejected vulnerability pairs | Fixed for new pairs. This intent wants several CVEs ranked, not one score looked up. The owner uploaded 800 replacement pairs, and so far one ranking and one lookup are accepted, with 19 of each held for review. Most of the 670 old vulnerability pairs will probably be rejected | [Details](evaluators/README.md) |
| 12 | Evaluator adapter for academic search | Results verified by recount: 859 of 889 pairs on [HALLMARK](https://github.com/rpatrik96/hallmark), errors written by others, against 744 for the unmodified judge. On our own pairs 240 of 240, against 151. We ran both tests ourselves, so this is not an outside review. **The entry is blocked** until the adapter is registered, which needs a public server during Telegraph's check. A free server is prepared, and a fixed address on our Worker leads to it. It has not been started yet, so the whole path is untested | [Outside data](https://github.com/pawansatoshi/IntelMesh/actions/runs/51551119839), [server](evaluators/SERVER.md), [demo](DEMO-ADAPTER.md) |
| 13 | Website | Verified on `c1903ae`. All 15 services answered, every page is within 90 KB, Lighthouse 99 to 100. Not tested on a real low-end phone or in Safari | [Production test](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513793010) |
| 14 | Daily copy to Google Drive | Reported. The first copy matched its SHA-256 | [Recovery guide](RECOVERY.md) |
| 15 | Six-hour backup on GitHub | Working, but GitHub skips slots: 06:23 UTC ran, 00:23 and 12:23 did not. It is now offered every three hours | [Run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51526913179) |
| 16 | Contract security | Closed. No new in-scope vulnerability found, so no entry | [Audit log](security) |
| 17 | Full production test | Passed on `c1903ae`. The page checks have not been repeated on `41584ed`, which changed only the Miners and the registration files | [Run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513793010) |
| 18 | Working branch merged into `main` | Done at 05:33 UTC with the owner's approval, checks passed. Later document changes follow in batches | [Pull request 39](https://github.com/pawansatoshi/IntelMesh/pull/39) |
| 19 | Entries submitted | None | Needs the rows above for each track |
| 20 | Automatic cycle without a person or AI | Once every four hours it asks all 20 question types, records each result, runs all checks and merges the record. GitHub skips many scheduled runs, so it is offered every hour and stops early if the record is there. A test run opened, checked and merged [pull request 50](https://github.com/pawansatoshi/IntelMesh/pull/50) by itself. [Fixed rules](../scripts/low_risk.py) stop every other kind of change. Proven: 17 scheduled runs in a row from 24 to 28 December | [Workflow](../.github/workflows/cycle.yml), [record](live-record/README.md) |
| 21 | Automatic return to the previous version after a bad release | Verified on the live site at 09:28 UTC. We released a version, treated it as faulty, and the workflow went back to `2e6b18d` and confirmed it healthy within 40 seconds. That run is marked failed on purpose | [Rehearsal](https://github.com/pawansatoshi/IntelMesh/actions/runs/51555481890), [release workflow](../.github/workflows/deploy.yml) |

**Evaluation counts** at 14:04 UTC, from Telegraph's own status. They are not final. The owner uploaded a third batch of 112 pairs in files of 16 rows, and 107 of them were accepted. In larger files Telegraph has so far judged only the first 16 to 20 rows:

| Status | Question pairs |
|---|---:|
| Accepted | 147 |
| Waiting for the first check | 3,275 |
| Held for review | 70 |
| Rejected | 19 |

Of 21 uploaded reference sources, 7 were accepted, 10 rejected and 4 were duplicates of sources Telegraph already had.

**Accuracy** on the live service at 14:23 UTC, commit `a8c75e2`, with questions drawn at random just before the test and answers from outside references: 126 of 139 right, 9 different from the reference and 4 refused. 22 more had no reference to compare, mostly weather and power prices. A different random draw 14 minutes earlier, before the last fixes, gave 108 of 141. Each draw is small, and the two contain different questions, so read this as an indication, not as an exact gain. The weakest type is vulnerability scores, where 7 of 16 differ from the reference because bodies score the same vulnerability differently or because we returned no score. The release that followed should fix the missing scores, and no new draw has measured it yet. The testing workstream recounted both draws from the raw rows. This is our own test, not Telegraph's score.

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
  V[Free server started for the check] --> R[Adapter registered]
  R --> E2[Adapter entry]
  U[3,511 pairs uploaded] --> C[Final admission counts]
  C --> E3[Material entry]
```

The adapter entry does not wait for the Miners. A new release changes the commit and test run that the Miner entry must cite.

## Readiness by track

| Track | Ready | Missing |
|---|---|---|
| Miners | 15 services, 20 question types, demo, live evidence | Telegraph's acceptance of the file, registration, one request answered by our Miner |
| Evaluator adapters | One adapter, results, demo, form text | The free server started, then registration |
| Evaluation material | 3,511 pairs and 21 sources uploaded, demo | Final accepted counts, batch IDs, review evidence |
| Contract security | No entry | Nothing |

The text to paste is in [FORM-TEXT.md](FORM-TEXT.md), and its evidence and open items are in [SUBMISSION-ENTRIES.md](SUBMISSION-ENTRIES.md). Rules and scoring are in [SUBMISSION-PLAN.md](SUBMISSION-PLAN.md).

## Owner actions

These are the actions we know of. The project chat carries the single current list, with steps when each one is ready.

The [phone workflow](PHONE-WORKFLOW.md) lists every step in order, with amounts. In short:

1. Register the Miner. Empty the address box before pasting. If the page shows an error, stop and send it to us.
2. After we confirm that the Miner is active, add the other 12 question types.
3. Submit each finished entry on the [official form](https://anjoman.ai/dashboard/submit).

No separate Part 2 enrolment step is visible on the public pages or in the submission API.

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
| Registration files | https://intelmesh.pawansatoshi.workers.dev/miner-v1.yaml (8 question types) and [miner-v3.yaml](https://intelmesh.pawansatoshi.workers.dev/miner-v3.yaml) (all 20, for the second step) |
| Health and deployed commit | https://intelmesh.pawansatoshi.workers.dev/v1/health |
| Workflow runs | https://github.com/pawansatoshi/IntelMesh/actions |

A release is a push with `[deploy]` in its message on the Miners branch. A push to `main` deploys nothing. After each release a health check decides whether the new version stays.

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
