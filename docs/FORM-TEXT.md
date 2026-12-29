# Text for the official form

Copy one track at a time into the [official form](https://anjoman.ai/dashboard/submit). Telegraph's [submission API](https://anjoman.ai/docs/using/hackathon-submission-api) names the fields, and [our tool](../packages/submission/entry.py) maps these headings to them. The order of steps is in the [phone workflow](PHONE-WORKFLOW.md). The background is in [SUBMISSION-ENTRIES.md](SUBMISSION-ENTRIES.md).

Public showcase: yes for every track, decided by the owner on 24 December 2026. The owner has the entrant details. They go in the form only, never here.

**The text to use now is in [entries/](entries/), one page per entry.** The sections below are the older, longer versions.

| Track | State on 29 December 2026 | Text |
|---|---|---|
| Miners | #7337 and #7329 are active and submitted; both received confirmation on Anjoman on 29 December 2026. #7665, #7666 and #7667 are active and not entered yet. #7152 is entered, but its registration was rejected | [#7337](entries/miner-7337.md), [#7329](entries/miner-7329.md), [#7665](entries/miner-7665.md), [#7666](entries/miner-7666.md), [#7667](entries/miner-7667.md) |
| Evaluator adapters | #2156 is entered. Telegraph rejected the registration on 29 December 2026 because our scoring server was off. It was never scored | [#2156](entries/adapter-2156.md) |
| Evaluation material | 1,350 rows entered, each as its own entry | They cannot be edited, only withdrawn and sent again |
| Contract security | No entry | No new in-scope vulnerability was found |

Do not submit a track while its text contains `[[ ]]`.

---

## Evaluator adapters

**Title:** IntelMesh ACADEMIC_SEARCH judge adapter

**Mission:** Science & Engineering

**Intent family:** ACADEMIC_SEARCH

**Summary:** A small LoRA adapter for Telegraph's own judge model. The unmodified judge often prefers a wrong answer that is long or copies the reference, even when the DOI is wrong. On 240 held-out pairs, the adapter chose the right answer in 240 and the unmodified judge in 151.

**Artifact:** https://github.com/pawansatoshi/IntelMesh/blob/a1a790b/packages/evaluators/adapters/ACADEMIC_SEARCH/ACADEMIC_SEARCH.safetensors

Format lora-v2, about 3 MB, for minicheck-deberta-v3-large. SHA-256 e4d752dfbbdc73518d33f491dc9ebb45f60e41432036b825e8d45e743041bd64

**Version:** commit a1a790b

**Evaluation method:** Each pair has a question about a real paper, a reference, one right answer and one wrong answer. The judge must score the right one higher. Test papers, conference editions and question wording do not appear in training. The ACL conference series appears in both. Both models scored the same file.

**Baselines:** Unmodified judge 151 of 240. Always choosing the shorter answer 148.5. Choosing the answer that shares most words with the reference 155. No pair got worse with the adapter. On HALLMARK, a public set of citation errors by other authors, the unmodified judge got 744 of 889 and the adapter 859. It fixed 115 pairs and broke none. Counting words shared with the reference got 835.5, so a simple rule also does well there. Record: https://github.com/pawansatoshi/IntelMesh/actions/runs/51551119839

**How to repeat it:** Follow https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/evaluators/README.md. Every source and tool version is pinned in https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/.github/workflows/adapters.yml

**Demo:** https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/DEMO-ADAPTER.md

**Compatibility:** The official builder packaged the file, and the official engine scored it twice with identical results. The builder's built-in catalogue does not know ACADEMIC_SEARCH, so we load Telegraph's published Intent classes through the kit's own hook. An unmodified builder rejects this family. The rest of the builder and the engine are unchanged.

**Telegraph MCP request:** On 23 December 2026 we asked Telegraph an ACADEMIC_SEARCH_GENERAL question through the official MCP server 2.4.4 on the testnet (Ethereum Sepolia). A PubMed Miner returned five papers. Our check marked the answer wrong, because it gave PubMed links where DOIs belong. Wrong identifiers are one of the error types in the adapter's test. Receipt 0xb7ec0d135788533d9c896a9c020a70a37056ee615a06c778deae351b04fde07c. The answer came from another provider's Miner, and the network sent no completion status. Record: https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/telegraph/PAID-RUN.md

**Integrity safeguards:** The test includes wrong answers that copy the reference, long wrong answers against short right ones, and changed DOIs, authors and titles. Scores are compared with simple rules such as answer length and shared words. A separate checker reads the source records again. File hashes are published.

**Licences and reused parts:** Telegraph's official adapter kit (MIT) and its MiniCheck foundation model. Paper records from ACL Anthology (CC BY 4.0).

**Costs:** None to use the file. We did not pay for training.

**Limits:** Our own program wrote the training answers and the 240-pair test. HALLMARK's errors are by other authors, but we chose the layout and ran the test. The adapter still misses 16 of 76 invented DOIs there. We have not compared it with the adapter now live for this family. None of this shows accuracy on real Miner answers. The papers cover computational linguistics only. The adapter is registered as #2156 and still pending. Its server is not always on. Nobody outside the project has reviewed it.

---

## Miners

**Title:** IntelMesh: answers checked against official records

**Missions:** Science & Engineering, Business & Commerce, Mining & Power, Institutional Markets, Stablecoin, Exchange, Model Economy, Consumer Automation, Resources & Agriculture

**Summary:** IntelMesh answers business questions from official and openly available records. Where more than one source exists, it compares them and shows any conflict. Each answer lists its sources, times, licences and content hashes. When no source can answer, it returns an error instead of a guess.

**Address:** https://intelmesh.pawansatoshi.workers.dev. No key is needed. GET /v1/miners lists the services and inputs, and GET /v1/<INTENT> answers.

**Services and Intents:** 15 services, 20 Miner–Intent pairs.

- papers: ACADEMIC_SEARCH_GENERAL
- cve: CVE_LOOKUP_CVSS
- triage: VULNERABILITY_TRIAGE_GENERAL
- registry: CORPORATE_REGISTRY_LOOKUP_GENERAL
- vendor: VENDOR_VERIFY_GENERAL
- macro: MACRO_ECONOMIC_INDICATOR_GENERAL
- airport: TRAVEL_DISRUPTION_GENERAL
- supply: TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL
- weather: WEATHER_CHECK_TEMPERATURE, WEATHER_FORECAST_GENERAL, STORM_ALERT_GENERAL
- fx: FX_NOW_EUR, FX_NOW_CAD, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT
- power: GRID_POWER_PRICE_GENERAL
- hashprice: MINING_HASHPRICE_VERIFY_GENERAL
- wallet: WALLET_BALANCE_CHECK_GENERAL
- dns: DNS_RECORD_LOOKUP_GENERAL
- observed: WEATHER_FORECAST_VERIFY_GENERAL

We count the four fx Intents as one capability, and the three weather Intents as one. The weather, cve, wallet and dns services answer published Intents, but the official catalogue links those Intents to no mission.

**Registration ID:** #7152 on Ethereum Sepolia, slug intelmesh. Live official read-only API verified 26 December 2026 at 13:55 UTC: activation_status rejected (updated 13:54:08Z), routable false — 4 approved (CVE_LOOKUP_CVSS 2/2, WEATHER_CHECK_TEMPERATURE 2/3, FX_NOW_SEK 1/1, CURRENCY_EXCHANGE_CONVERT 2/2), 1 rejected (TRAVEL_DISRUPTION_GENERAL: 0/4 graded, no answer to 2 of 4 questions; US-only FAA endpoint vs canonical "Flight, route or station"), and 15 queued (WALLET_BALANCE_CHECK_GENERAL #2, WEATHER_FORECAST_GENERAL #6, WEATHER_FORECAST_VERIFY_GENERAL #9, VULNERABILITY_TRIAGE_GENERAL #10, GRID_POWER_PRICE_GENERAL #11, DNS_RECORD_LOOKUP_GENERAL #12, MINING_HASHPRICE_VERIFY_GENERAL #13, MACRO_ECONOMIC_INDICATOR_GENERAL #14, CORPORATE_REGISTRY_LOOKUP_GENERAL #15, VENDOR_VERIFY_GENERAL #16, STORM_ALERT_GENERAL #17, TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL #18, ACADEMIC_SEARCH_GENERAL #57, FX_NOW_CAD #58, FX_NOW_EUR #59). Non-fatal warning: 5 CVE_LOOKUP_CVSS mapped output fields are non-canonical. Both hosted YAML digests match local files. Fix/update requires owner approval.

**Version:** live worker revision verified via GET /v1/health on 26 December: 41584ed7999021700b86b52081f6eccb5d0307d5 (15 miners); historical tests below refer to commit a8c75e2d8e0993a063a281eaf64a2ff8954fff17. Registration files: https://intelmesh.pawansatoshi.workers.dev/miner-v1.yaml (8 Intents) and https://intelmesh.pawansatoshi.workers.dev/miner-v3.yaml (all 20)

**Latest read-only preflight:** On 26 December 2026, all 20 mapped live outputs passed the registration preflight (including the initial 8): https://github.com/pawansatoshi/IntelMesh/actions/runs/51924236050. Both hosted manifests matched their expected SHA-256 on 26 December at 13:27 UTC (v1 fb29947e80d11e5135925ab71ef9ac7a4206ed58532a27913d2286aed1c492a5; v3 dd90cc1b8f8aac0612adc358be74beaeb813f98388fe65087fd92ed013d19f61), and automatic cycle records on main show 160 of 160 self-calls answered across 8 runs (2026-12-24 to 2026-12-26).

**Tests:** Live cases at the public address on 24 December 2026, including unknown items and malformed inputs. On this commit 84 of 84 passed: https://github.com/pawansatoshi/IntelMesh/actions/runs/51603337346. We chose these cases ourselves. Earlier releases had failures: 73 of 74, when one paper search missed a well-known title, and 83 of 84, when the dns service answered for a full web address. Two deployments the day before failed with 71 and 70 of 72 when outside sources timed out, and we changed two services to cope with that.

**Demo:** https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/DEMO.md

**Telegraph MCP request:** On 23 December 2026 we asked Telegraph an ACADEMIC_SEARCH_GENERAL question through the official MCP server 2.4.4 on the testnet. Receipt 0xb7ec0d135788533d9c896a9c020a70a37056ee615a06c778deae351b04fde07c. The answer came from another provider's Miner, and the network sent no completion status. Record: https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/telegraph/PAID-RUN.md. Request answered by an IntelMesh Miner: [[receipt after registration]]

**Costs:** Serving costs nothing today on Cloudflare's free plan, which allows 100,000 requests a day across the whole account.

**Limits:** Most answers in the cited test took under 3 seconds, but paper searches took 4 to 5, and up to 15 in an earlier test. Block and blockchain lookups sometimes took 7 to 12. Every paper answer rested on one source, because the second often limits our requests. When sources do not answer in time, a search can miss a well-known paper. Currency answers use daily central bank rates. Airport status does not track single flights or non-US airports. Several services rest on one official source, and their answers say so. Nobody outside the project has tested the services.

---

## Evaluation material

**Title:** IntelMesh question pairs and reference sources

**Missions:** Science & Engineering, Institutional Markets, Model Economy

**Intents:** ACADEMIC_SEARCH_GENERAL, FACT_CHECK_GENERAL, GAME_RESULT_GENERAL, VULNERABILITY_TRIAGE_GENERAL, CVE_LOOKUP_CVSS, MACRO_ECONOMIC_INDICATOR_GENERAL. Reference sources for FX_NOW_EUR, FX_NOW_CAD, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT and CVE_LOOKUP_CVSS.

**Batch IDs:** The aggregate lookup did not expose batch IDs; add actual IDs from the signed-in portal if shown; do not invent them. The public lookup gives a row hash and case ID for each row. To repeat it, use https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/packages/evaluation-material/pool_status.py with the wallet in https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/.github/workflows/pool-status.yml

**Counts:** We checked the repository's public contributor pool on 26 December 2026 at 13:55 UTC; the lookup returned 3,660 rows (question pairs and sources combined): 1,258 eligible, 1,878 quarantine, 520 rejected and 4 superseded. Five cross-intent duplicate hashes exist (1 eligible, FX_NOW_SEK, deliberately withheld). Of the 1,257 distinct non-ambiguous eligible rows, 37 are already saved in Anjoman My submissions (7 triage, 3 academic, 15 CVE, 8 macro, 1 FX convert, 2 FX CAD, 1 FX EUR) and 1,220 remain unsubmitted: 444 FACT_CHECK_GENERAL (8.19% of 5,424 global eligible across 25 submitters) and 776 GAME_RESULT_GENERAL (9.53% of 8,141 global eligible across 14 submitters). Eligibility does not prove use in a particular epoch or hackathon judge approval. Checkpoint: https://github.com/pawansatoshi/IntelMesh/blob/audit/three-track-readiness-2026-12-26/docs/EVAL-SUBMISSION-CHECKPOINT-2026-12-26.md

**Summary:** Each pair has a question, a reference from a public record, one right answer and one plausible wrong answer. The wrong answers cover specific errors, such as a wrong year, a half-time score, a misplaced decimal point, or a verdict that contradicts its own evidence.

**Provenance:** ACL Anthology (CC BY 4.0), World Bank indicators (CC BY 4.0), US National Vulnerability Database (public domain), openfootball (CC0). Every pair links to its source.

**Checks:** A separate program reads each source record again and decides which answer is right. With right and wrong answers swapped in our test sets, it flagged every pair. The reference sources agreed with a comparison value on all 36 questions in two runs: https://github.com/pawansatoshi/IntelMesh/actions/runs/51402375662 and https://github.com/pawansatoshi/IntelMesh/actions/runs/51462317828

**Review evidence:** The dated public pool status records 1,258 eligible rows (37 saved via the portal; 1,220 distinct eligible rows remaining). Independent human review and active snapshot inclusion have not been established.

**How to repeat it, and demo:** https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/DEMO-MATERIAL.md. The uploaded questions are private and can be shared securely with reviewers.

**Telegraph MCP request:** On 23 December 2026 we asked Telegraph an ACADEMIC_SEARCH_GENERAL question through the official MCP server 2.4.4 on the testnet. Receipt 0xb7ec0d135788533d9c896a9c020a70a37056ee615a06c778deae351b04fde07c. The answer came from another provider's Miner, and the network sent no completion status. Record: https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/docs/telegraph/PAID-RUN.md

**Costs:** None.

**Limits:** Our program wrote the question wording and both answers, so the pairs are marked as generated and Telegraph labels them unverified. The same author wrote the generator and the checker. Academic questions cover computational linguistics only and use three wordings. Football covers five European leagues.
