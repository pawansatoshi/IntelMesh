# Entry drafts · 23 December 2026

Text for the [official form](https://anjoman.ai/dashboard/submit). **PENDING** marks evidence that does not exist yet. Do not submit a section that still contains it. The form's exact fields are behind sign-in, so match these to it once it is open. Contact details are given in the form only and never stored here.

## What each entry still lacks

In the order they can be finished. Submit each track once its rows are done, without waiting for the others.

Checked 23 December 2026, 23:10 UTC.

| Entry | Missing step | Who |
|---|---|---|
| All main tracks | Part 2 registration, contact details, showcase choice | Owner |
| Miners | A public-address run of the final commit where every entered Miner passes. Keep out any that fails. | Miners workstream |
| Miners | Choose the contact sent to data sources | Owner, on the card in the miners thread |
| Miners | Final registration files, then a dry run | Miners workstream |
| Miners | Sign registrations. Bond is test USDC, plus a little Sepolia test ETH. | Owner |
| Miners | One Telegraph request answered by an IntelMesh Miner, for consumption evidence | Telegraph workstream, after registration |
| Material | Final batches that match the live Intent inputs, repeat source check, exact upload message | Evaluator workstream |
| Material | Sign the upload. It costs nothing and needs no test ETH. | Owner |
| Material | Eligible and rejected counts, review evidence | Evaluator workstream |
| Adapters | Beat the foundation model on untouched pairs, pass the official builder, host the runnable endpoint | Evaluator workstream |
| All main tracks | Demo of the submitted revision, final check, form text | Rules workstream |
| All entries | Press Submit on the signed-in form, or approve another supported route | Owner |

**Competition seen on GitHub.** In copies of the mission pages from 20 December, other entrants reported four or five live Miners each, and one reported 1,770 eligible evaluation rows. These are their own claims and we have not checked them. They suggest that our number of distinct Miners is competitive, while a few hundred evaluation pairs would be a small count.

## Shared answers

- **Project:** IntelMesh, https://github.com/pawansatoshi/IntelMesh
- **Network:** Telegraph testnet, Ethereum Sepolia
- **MCP client:** official Telegraph MCP server 2.4.4 through [packages/telegraph](https://github.com/pawansatoshi/IntelMesh/tree/feat/science-workbench/packages/telegraph)
- **Real MCP requests:** [paid run, 23 December 2026, 23:02 UTC](https://github.com/pawansatoshi/IntelMesh/actions/runs/51459229728), commit `db00011`. All 5 routed questions and 8 of 10 questions to named Miners were answered, with receipts. The balance fell by $0.14 of test USDC. The [record](telegraph/paid-run-2026-12-23T2302Z.json) and [summary](telegraph/PAID-RUN.md) arrive with [PR 9](https://github.com/pawansatoshi/IntelMesh/pull/9).
- **What it shows:** 4 of the 5 routed answers agreed with a source outside Telegraph. The academic answer did not, because it gave PubMed links where DOIs belong. The named-Miner answers were not checked against an outside source in that run.
- **What it does not show:** every answer came from other providers' Miners, not ours. The network sent no completion status, so never call the answers confirmed complete.
- **Demo, 2 to 5 minutes or accessible equivalent:** PENDING. The [existing three-minute guide](RELEASE.md#accessible-three-minute-demonstration) covers the older workbench only.
- **Showcase consent:** PENDING, owner's choice.

## Track 1 · Miners

**Summary.** IntelMesh answers business questions from official and openly available records. Where more than one source exists, it compares them and shows any conflict. Each answer lists its sources, times, licences and content hashes. When no source can answer, it returns an error instead of a guess.

**Inventory.** 15 services are built, answering 20 Intents. Enter only those that pass at the public address on the submitted commit. The four FX Intents count as one capability. Set the final count when that run exists.

| Service | Canonical Intents | Main mission |
|---|---|---|
| papers | ACADEMIC_SEARCH_GENERAL | 18 Science & Engineering |
| weather | WEATHER_CHECK_TEMPERATURE, WEATHER_FORECAST_GENERAL, STORM_ALERT_GENERAL | 06 Resources & Agriculture |
| cve | CVE_LOOKUP_CVSS | 10 Model Economy |
| triage | VULNERABILITY_TRIAGE_GENERAL | 10 Model Economy |
| registry | CORPORATE_REGISTRY_LOOKUP_GENERAL | 16 Business & Commerce |
| vendor | VENDOR_VERIFY_GENERAL | 16 Business & Commerce |
| filings | REGULATORY_FILING_MONITOR_GENERAL | 04 Legal |
| macro | MACRO_ECONOMIC_INDICATOR_GENERAL | 03 Institutional Markets |
| fx | FX_NOW_EUR, FX_NOW_CAD, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT | 02 Stablecoin |
| power | GRID_POWER_PRICE_GENERAL | 12 Mining & Power |
| hashprice | MINING_HASHPRICE_VERIFY_GENERAL | 12 Mining & Power |
| supply | TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 01 Exchange |
| airport | TRAVEL_DISRUPTION_GENERAL | 15 Consumer Automation |
| wallet | WALLET_BALANCE_CHECK_GENERAL | 01 Exchange |
| observed | WEATHER_FORECAST_VERIFY_GENERAL | 06 Resources & Agriculture |

**Access.** https://intelmesh.pawansatoshi.workers.dev, on a free Cloudflare Worker. No key is needed. `GET /v1/miners` lists the services and their inputs, `GET /v1/<INTENT>` answers, and `GET /v1/health` shows the deployed commit.

**Evidence.** The [first full check at the public address](https://github.com/pawansatoshi/IntelMesh/actions/runs/51459220514), commit `ea4c513`, passed 63 of 65 cases. The SEC refused the filings case and two blockchain sources failed on one wallet case. The [next check](https://github.com/pawansatoshi/IntelMesh/actions/runs/51459914856), commit `6aa9fa2`, passed 62 of 65. Filings failed again, and rate limits on public blockchain nodes failed two token supply cases. Both runs are marked failed, so cite neither as the final result.

**MCP evidence for this track.** Use the ACADEMIC_SEARCH_GENERAL request for mission 18. It shows a real gap: both top-listed Miners for that Intent searched only PubMed and missed a named computer science paper. Say that our papers service covers more fields only after it finds that same paper at the public address.

**Known limits to disclose.** FX answers use daily central bank reference rates, which can lag a market rate. Airport status does not track single flights. Several services rest on one official source, and their answers say so.

**Still needed**

- PENDING: passing public-address run of the submitted commit, with per-service latency and reliability
- PENDING: registration IDs, if the owner signs in time. The rules do not require them.
- PENDING: test by someone outside the project
- PENDING: serving cost, and data terms for each source

## Track 2 · Evaluator adapters

**Summary.** Adapters planned for ACADEMIC_SEARCH, MACRO_ECONOMIC_INDICATOR and VULNERABILITY_TRIAGE. The academic one is trained and being measured. The other two need retraining, because their first pairs did not match what the live Intents accept. They target a weakness measured in early tests: the foundation model often preferred a long wrong answer to a short correct one.

**Evidence.** Exploratory only, reported by the evaluator workstream. The foundation model scored 118 of 160 academic pairs and 142 of 160 inflation pairs. Those pairs have since been reworded, so do not quote these as final baselines.

**Decision rule.** Enter only adapters that beat the foundation model on untouched test pairs and pass the official builder. The earlier TASK_EXECUTION_QUALITY adapter tied its baseline and is excluded.

**Still needed**

- PENDING: measured results and artifacts with hashes, baseline comparison and repeatability check
- PENDING: official engine check
- PENDING: public artifact address, runnable endpoint and registration IDs

## Track 3 · Evaluation material

**Summary.** Truth sources for Intents scored against a reference value, and question pairs built from primary records (CVE List, World Bank, ACL Anthology).

**Evidence.** The [truth source check](https://github.com/pawansatoshi/IntelMesh/actions/runs/51402375662) covers 23 documents and 36 questions. All 36 agreed with the comparison values within the stated tolerance on one day. FX sources partly share central bank data, so they are not fully independent. An earlier set of 360 private pairs was checked against source records. The inflation and vulnerability pairs in it are being rebuilt to match the live Intents, so do not claim 360. Row content stays private.

**Decision rule.** Leave out the four crypto price documents until the owner has read the exchanges' terms. That leaves 19 truth source documents.

**Still needed**

- PENDING: independent review evidence. Our own scripts do not count as review.
- PENDING: upload with the owner's wallet signature, batch IDs, and eligible and rejected counts
- PENDING: repeat of the truth source check on another day

## Track 4 · Contract security

No entry. Two review passes, including fuzzing, invariant tests and symbolic checks, found no new in-scope vulnerability. If a finding is verified later, it goes only through the [private report](https://github.com/telegraphprotocol/telegraph-contracts/security/advisories/new) and is never described here.

## Final check before the owner submits

1. No PENDING text remains in the section.
2. Every run, address, registration ID and count opens and matches the submitted revision.
3. The routed MCP request belongs to a mission named in the entry.
4. Limits, costs and licences are stated.
5. The owner has confirmed contact details and showcase consent.
6. After sending, save the confirmation and check My Submissions.
