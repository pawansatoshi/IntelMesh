# Entry drafts · 23 December 2026

The paste-ready versions are in [FORM-TEXT.md](FORM-TEXT.md). This file keeps the evidence, limits and open steps behind them.

Text for the [official form](https://anjoman.ai/dashboard/submit). **PENDING** marks evidence that does not exist yet. Do not submit a section that still contains it. The form's exact fields are behind sign-in, so match these to it once it is open. Contact details are given in the form only and never stored here.

## What each entry still lacks

In the order they can be finished. Submit each track once its rows are done, without waiting for the others.

Checked 24 December 2026, 04:37 UTC. The Miner entry is otherwise ready.

| Entry | Missing step | Who |
|---|---|---|
| All main tracks | Follow the [phone workflow](PHONE-WORKFLOW.md). No separate Part 2 enrolment step is visible on the public pages or in the submission API | Owner |
| Adapters | A trial of the prepared [free server](evaluators/SERVER.md), then registration | Evaluator workstream, then owner |
| Miners | Corrected files are at new addresses, and Telegraph has not judged them there yet. When the coordinator says to retry, follow [REGISTRATION.md](REGISTRATION.md): register the first file on the Earn page, then send the full file as an update once the Miner is active. The refundable bond is about 1.70 test USDC, then 0.87 more, plus a little Sepolia test ETH. Go by the amount the wallet shows. | Owner |
| Miners | The registration ID, then one Telegraph request answered by an IntelMesh Miner | Telegraph workstream, after registration |
| Material | Final counts once Telegraph has checked the pairs. The lookup gives row IDs but no batch ID, so look for one on the evaluation page | Evaluator workstream, owner for the page |
| All main tracks | Demo of the submitted revision, final check, form text | Rules workstream |
| All entries | Press Submit on the signed-in form, or approve another supported route | Owner |

**Competition seen on GitHub.** In copies of the mission pages from 20 December, other entrants reported four or five live Miners each, and one reported 1,770 eligible evaluation rows. These are their own claims and we have not checked them. They suggest that our number of distinct Miners is competitive, while a few hundred evaluation pairs would be a small count.

## Shared answers

- **Project:** IntelMesh, https://github.com/pawansatoshi/IntelMesh
- **Network:** Telegraph testnet, Ethereum Sepolia
- **MCP client:** official Telegraph MCP server 2.4.4 through [packages/telegraph](https://github.com/pawansatoshi/IntelMesh/tree/feat/science-workbench/packages/telegraph)
- **Real MCP requests:** [paid run, 23 December 2026, 23:02 UTC](https://github.com/pawansatoshi/IntelMesh/actions/runs/51459229728), commit `db00011`. All 5 routed questions and 8 of 10 questions to named Miners were answered, with receipts. The balance fell by $0.14 of test USDC. The [record](telegraph/paid-run-2026-12-23T2302Z.json) and [summary](telegraph/PAID-RUN.md) are in this repository.
- **What it shows:** 4 of the 5 routed answers agreed with a source outside Telegraph. The academic answer did not, because it gave PubMed links where DOIs belong. The named-Miner answers were not checked against an outside source in that run.
- **What it does not show:** every answer came from other providers' Miners, not ours. The network sent no completion status, so never call the answers confirmed complete.
- **Demo:** the [guided demo](DEMO.md), about four minutes, is the accessible equivalent for the Miner track. The adapter track has [its own](DEMO-ADAPTER.md). The material track has [its own](DEMO-MATERIAL.md) too.
- **Showcase consent:** yes, decided by the owner on 24 December 2026.

## Track 1 · Miners

**Summary.** IntelMesh answers business questions from official and openly available records. Where more than one source exists, it compares them and shows any conflict. Each answer lists its sources, times, licences and content hashes. When no source can answer, it returns an error instead of a guess.

**Inventory.** 15 services with 20 Miner–Intent pairs, all callable at the public address. The four FX Intents are one capability, and so are the first three weather Intents. On 29 December 2026 five Miners are active on Telegraph: #7337 (macro), #7329 (observed), #7665 (CVE severity), #7666 (exchange rates) and #7667 (website certificate, a newer service). Registration #7152, which held them together, was rejected.

| Service | Canonical Intents | Main mission |
|---|---|---|
| papers | ACADEMIC_SEARCH_GENERAL | 18 Science & Engineering |
| weather | WEATHER_CHECK_TEMPERATURE, WEATHER_FORECAST_GENERAL, STORM_ALERT_GENERAL | None listed |
| cve | CVE_LOOKUP_CVSS | None listed |
| triage | VULNERABILITY_TRIAGE_GENERAL | 10 Model Economy |
| registry | CORPORATE_REGISTRY_LOOKUP_GENERAL | 16 Business & Commerce |
| vendor | VENDOR_VERIFY_GENERAL | 16 Business & Commerce |
| macro | MACRO_ECONOMIC_INDICATOR_GENERAL | 03 Institutional Markets |
| fx | FX_NOW_EUR, FX_NOW_CAD, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT | 02 Stablecoin |
| power | GRID_POWER_PRICE_GENERAL | 12 Mining & Power |
| hashprice | MINING_HASHPRICE_VERIFY_GENERAL | 12 Mining & Power |
| supply | TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 01 Exchange |
| airport | TRAVEL_DISRUPTION_GENERAL | 15 Consumer Automation |
| wallet | WALLET_BALANCE_CHECK_GENERAL | None listed |
| dns | DNS_RECORD_LOOKUP_GENERAL | None listed |
| observed | WEATHER_FORECAST_VERIFY_GENERAL | 06 Resources & Agriculture |

"None listed" means that Telegraph's official Intent catalogue links the Intent to no commercial mission. The weather, cve, wallet and dns services answer published Intents, but we do not claim mission coverage for them, or for CURRENCY_EXCHANGE_CONVERT. The other 11 services are each linked to the mission shown.

**Access.** https://intelmesh.pawansatoshi.workers.dev, on a free Cloudflare Worker. No key is needed. `GET /v1/miners` lists the services and their inputs, `GET /v1/<INTENT>` answers, and `GET /v1/health` shows the deployed commit.

**Version.** The entry texts cite the release [`213454f`](https://github.com/pawansatoshi/IntelMesh/commit/213454f39ef901ff3a09173a1d46f9b245ae832a) of 29 December 2026. `GET /v1/health` shows the commit that is live now, and [every release run is listed here](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml). The texts for the form are in [entries/](entries/).

**Evidence.** The live cases include valid questions, unknown items and malformed inputs.

- [Release `d2ac49f`](https://github.com/pawansatoshi/IntelMesh/actions/runs/52461592070), 29 December 2026: 92 of 94 cases passed, so the run is marked failed. A Solana token balance got no answer, and a paper search returned the wrong paper.
- [Release `213454f`](https://github.com/pawansatoshi/IntelMesh/actions/runs/52425461645), 29 December 2026: 94 of 94 cases passed.
- [Release `3a93c6b`](https://github.com/pawansatoshi/IntelMesh/actions/runs/52424926815), a few minutes earlier: 90 of 92 cases passed, so the run is marked failed. Both misses were in the wallet service: a Solana read that its nodes refused, and a Bitcoin case with a wrong expectation of ours.
- [Release `f660d3f`](https://github.com/pawansatoshi/IntelMesh/actions/runs/52054076802), 27 December 2026: 84 of 84 cases passed.
- [Release `41584ed`](https://github.com/pawansatoshi/IntelMesh/actions/runs/51604763371), 24 December 2026, 14:31 UTC: 82 of 84 cases passed, so the run is marked failed. The US National Weather Service and mempool.space did not reply in time, and the service returned an error (503) instead of an answer.
- [The release just before](https://github.com/pawansatoshi/IntelMesh/actions/runs/51603337346), `a8c75e2`, 14:22 UTC: 84 of 84 cases passed. We chose the cases ourselves, so this is not a measure of accuracy on questions we haven't seen.
- [An earlier release the same day](https://github.com/pawansatoshi/IntelMesh/actions/runs/51555813590): 83 of 84. The dns service answered for a full web address instead of refusing it.
- [The release before that](https://github.com/pawansatoshi/IntelMesh/actions/runs/51516459274): 73 of 74. A search for the paper "Attention is all you need" returned other papers, because two sources did not answer.
- Two deployments on 23 December failed, with 71 and 70 of 72, when outside sources timed out. The hashprice and currency services were changed to cope with that.
- The rules workstream called five services from a separate client on an earlier commit, and each answer was consistent with its sources. Nobody outside the project has tested the services yet.

**Registration files.** [Version 1](https://intelmesh.pawansatoshi.workers.dev/miner-v1.yaml) has 8 Intents and [version 3](https://intelmesh.pawansatoshi.workers.dev/miner-v3.yaml) has all 20. [The release run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51604763371) got answers from every endpoint in both. Telegraph's page refused an earlier file for missing schemas, then could not download the corrected one from GitHub, for a reason we could not reproduce. It has not judged the files at the new addresses yet. Company filings is not entered.

Seconds per answered request in the 82 of 84 run on `41584ed`. The samples are small, may include cached replies, and give no uptime guarantee.

| Service | Answers | Median | Slowest |
|---|---:|---:|---:|
| dns | 9 | 0.04 | 0.23 |
| fx | 5 | 0.06 | 1.02 |
| airport | 1 | 0.09 | 0.09 |
| macro | 5 | 0.25 | 1.04 |
| cve | 3 | 0.28 | 0.33 |
| triage | 2 | 0.36 | 0.68 |
| weather, forecast and temperature | 7 | 0.40 | 3.31 |
| wallet | 4 | 0.42 | 1.34 |
| weather, storm risk | 3 | 0.50 | 1.03 |
| power | 5 | 0.50 | 1.51 |
| vendor | 3 | 0.52 | 0.97 |
| supply | 4 | 0.55 | 0.84 |
| registry | 6 | 0.69 | 2.21 |
| papers | 5 | 4.22 | 5.28 |
| observed | 2 | 4.34 | 8.40 |
| hashprice | 3 | 6.05 | 11.42 |

**Cost and licences.** Serving costs nothing today on Cloudflare's free plan, which allows 100,000 requests a day across the whole account. Every answer names the licence of each source it used.

**MCP evidence for this track.** Use the ACADEMIC_SEARCH_GENERAL request for mission 18. It shows a real gap: both top-listed Miners for that Intent searched only PubMed and missed a named computer science paper. Our papers service found that paper at the public address. This compares one question only and is not a ranking.

**Known limits to disclose.** FX answers use daily central bank reference rates, which can lag a market rate. Airport status does not track single flights. Several services rest on one official source, and their answers say so. In that run every papers answer was marked single source. OpenAlex, the second source, often limits requests from Cloudflare's shared addresses. Public blockchain nodes can also limit or slow requests. In that run one of three supply answers and one of four wallet answers rested on one node. Paper searches are slow: they took 4 to 5 seconds in that run, and up to 15 in others. When sources do not answer in time, a search can miss a well-known paper, as in the release run.

**Still needed**

- PENDING: Telegraph's acceptance of the corrected file, the registration ID, and whether the 12 added Intents are active. The rules do not require registration, but it adds identity and usage evidence.


## Track 2 · Evaluator adapters

**Status.** One entry, ACADEMIC_SEARCH, without a live server. The owner approved it on 24 December 2026, provided that eligibility is verified.

**Eligibility check, 24 December 2026.** Eligible to enter, on these points:

- Telegraph's [Intent catalogue](https://github.com/telegraphprotocol/bounties/blob/main/docs/INTENTS.md) invites an "adapter on `ACADEMIC_SEARCH`" and links the family to Science & Engineering.
- Section 05 of the [official rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules) lets adapter work qualify before activation on the network. **But the way in needs a registration.** Telegraph's [submission API](https://anjoman.ai/docs/using/hackathon-submission-api) refuses an adapter that the signing wallet has not registered, and says the website lists only what the signed-in wallet registered. So this entry is blocked until the adapter is registered.
- Section 08 asks for a versioned artifact, evaluation method, target, reproducible tests, and baseline or new-coverage evidence. The entry has all of them.
- Section 03 needs a real Telegraph MCP request. The paid run includes one for this Intent.

The live rules page was read again on 24 December 2026, 14:08 UTC ([text](https://github.com/pawansatoshi/IntelMesh/actions/runs/51601497028)). The main risk is compatibility: an unmodified official builder rejects this family, so judges may score that point low. Being eligible does not mean the entry passes the 70/100 and 28/40 gates.

**Summary.** A small adapter for Telegraph's own judge model, for the ACADEMIC_SEARCH family. It corrects a measured weakness: the unmodified judge prefers long answers and answers that copy the reference, even when the DOI is wrong.

**Artifact.** [ACADEMIC_SEARCH.safetensors](../packages/evaluators/adapters/ACADEMIC_SEARCH/ACADEMIC_SEARCH.safetensors), about 3 MB, format lora-v2, for `minicheck-deberta-v3-large`. SHA-256 `e4d752dfbbdc73518d33f491dc9ebb45f60e41432036b825e8d45e743041bd64`.

**Evidence.** On the same 240 held-out pairs, the unmodified judge got 151 right and the adapter 240. No pair got worse. The best simple rule, most words shared with the reference, got 155. The test uses papers, conference editions and question wording that training did not, although the ACL series is in both. The official builder packaged the file, with the one addition described under known limits, and the official engine scored it twice with identical results. Method and reproduction steps are in the [evaluator notes](evaluators/README.md) and the [guided demo](DEMO-ADAPTER.md).

**Outside data.** [HALLMARK](https://github.com/rpatrik96/hallmark) is a public set of citation errors by other authors. On 889 pairs, the unmodified judge got 744 right and the adapter 859. It fixed 115 and broke none ([run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51551119839)). Call this "tested on outside data", not "independently tested": we chose the layout and ran it. Also state that counting the words shared with the reference gets 835.5, and that the adapter misses 16 of 76 invented DOIs.

**Other adapters, for context.** These are not proposed as entries, because the gain is smaller. The vulnerability adapter also learned single score lookups, while Telegraph wants rankings for that Intent.

| Family | Unmodified judge | Adapter |
|---|---:|---:|
| VULNERABILITY_TRIAGE | 133/155 | 146/155 |
| GAME_RESULT | 229/240 | 240/240 |
| FACT_CHECK | 232/240 | 240/240 |
| MACRO_ECONOMIC_INDICATOR | 230/240 | 238/240 |

**Known limits to disclose.** The same program wrote the training and test answers, so the scores say nothing about accuracy on real Miner answers. None of our real Miner answers in the test are for academic search. Questions cover computational linguistics only. The official builder's built-in catalogue does not know ACADEMIC_SEARCH, so an unmodified builder rejects this family. We load Telegraph's published Intent classes through the kit's own hook, in [network_classes.go](../packages/evaluators/network_classes.go). The rest of the builder and the engine are unchanged. Nobody outside the project has reviewed the adapter.

**Registration.** Not registered, and needed for the entry. The values and steps are in the [phone workflow](PHONE-WORKFLOW.md). It takes a public server that stays up while the check is pending, a $0.10 test USDC bond and the owner's confirmation. Telegraph then tests the adapter on its own hidden pairs. Do not claim any live ranking.

**Still needed**



## Track 3 · Evaluation material

**Summary.** Question pairs for six Intents, built from openly licensed records, and 16 reference sources for Intents scored against a value.

| Intent | Record | Pairs prepared |
|---|---|---:|
| ACADEMIC_SEARCH_GENERAL | ACL Anthology | 800 |
| FACT_CHECK_GENERAL | World Bank, 16 series | 380 |
| GAME_RESULT_GENERAL | openfootball, checked against a second dataset | 718 |
| VULNERABILITY_TRIAGE_GENERAL | NVD CVSS v3.1 scores, and CISA's exploited list for 20 rankings | 1,070 |
| CVE_LOOKUP_CVSS | NVD CVSS v3.1 scores | 400 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | World Bank unemployment rate | 31 |

**Upload.** The owner uploaded two batches on 24 December 2026. Telegraph's public lookup lists all 3,399 pairs and 16 reference sources under the owner's wallet. Most pairs still wait for the first check, so these counts are not final ([run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51515538344)):

| Status on 24 December 2026, 05:13 UTC | Question pairs |
|---|---:|
| Accepted: 38 eligible, 2 admitted | 40 |
| Waiting for the first check | 3,275 |
| Held for review | 65 |
| Rejected as off intent | 19 |

The accepted pairs are 15 football, 15 fact check, 8 unemployment, 1 vulnerability ranking and 1 CVE lookup. No academic pair is accepted yet. Seven of the 16 reference sources are eligible.

Of the 19 rejected pairs, 17 ask for one CVE's score under VULNERABILITY_TRIAGE_GENERAL, which Telegraph's catalogue wants to rank several CVEs. Expect most of the other vulnerability pairs in the first batch to be rejected too. The second batch has 400 ranking pairs and 400 single CVE lookups that fit the catalogue. [pool_status.py](../packages/evaluation-material/pool_status.py) repeats the lookup without a key.

**Third batch, 14:08 UTC.** The owner uploaded seven small files with 112 new football and fact-check pairs. The public lookup then listed 3,511 pairs under the wallet: **147 accepted**, 3,275 waiting, 70 held and 19 rejected. The accepted pairs are 75 football, 62 fact check, 8 unemployment, 1 vulnerability ranking and 1 CVE lookup. Seven reference sources are also accepted. The held pairs show no confirmed common cause. By type they are 19 vulnerability, 19 CVE lookup, 16 academic, 9 unemployment, 5 football and 2 fact check. The 09:01 UTC lookup, before this batch, still had 40 accepted ([run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51551071478)).

**Telegraph request.** It was an academic question. Telegraph's catalogue places both that Intent and FACT_CHECK_GENERAL, which has 62 accepted pairs, in Science & Engineering, so the request fits a mission of our accepted pairs.

**What the counts mean.** Apart from Telegraph's own checks, these pairs have been checked only by us. The rules count distinct accepted items and exclude duplicate, paraphrased and superficial ones, so claim only the number Telegraph accepts. An earlier draft of 2,940 pairs was withdrawn because filler sentences made similar questions look different. The current questions have no filler, and within each Intent no two reach a text similarity of 0.80. Unemployment has few pairs because its questions vary only by country and year.

**Evidence.** Our verifier re-reads each source record and decides which answer is right. In a control it flagged all 1,115 deliberately swapped test pairs. The reference sources agreed with the comparison values on all 36 questions in two runs about seven hours apart ([first](https://github.com/pawansatoshi/IntelMesh/actions/runs/51402375662), [second](https://github.com/pawansatoshi/IntelMesh/actions/runs/51462317828)). Those runs covered 23 documents, of which 16 are offered.

**Known limits to disclose.** Our program wrote the question wording and both answers, so every row is marked as generated and Telegraph labels it unverified. The generator and the verifier have the same author. FX sources partly share central bank data. Academic questions cover computational linguistics only and use three question wordings, and football covers five European leagues.

**Decision rule.** Leave out the seven exchange documents until the owner has read the exchanges' terms. Row content stays private.

**Still needed**

- PENDING: review evidence, which the rules list for this track. Our own scripts are not independent review.
- PENDING: batch IDs, and final accepted and rejected counts

## Track 4 · Contract security

No entry. Two review passes, including fuzzing, invariant tests and symbolic checks, found no new in-scope vulnerability. If a finding is verified later, it goes only through the [private report](https://github.com/telegraphprotocol/telegraph-contracts/security/advisories/new) and is never described here.

## Final check before the owner submits

1. No PENDING text remains in the section.
2. Every run, address, registration ID and count opens and matches the submitted revision.
3. The routed MCP request belongs to a mission named in the entry.
4. Limits, costs and licences are stated.
5. The owner has confirmed contact details and showcase consent.
6. After sending, save the confirmation and check My Submissions.
