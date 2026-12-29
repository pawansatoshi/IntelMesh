# Evaluators

Work for the Telegraph adapter and evaluation material tracks. **State.** On 29 December 2026 Telegraph had judged all 3,660 uploaded rows and accepted 1,351. Telegraph rejected adapter 2156 (academic search) that day without scoring it, because our server was off for its three calls. The vulnerability and event adapters are ready but not registered. Nobody outside the project has reviewed this work.

## Question pairs

[pairs.py](../../packages/evaluators/pairs.py) writes a question, a reference, a right answer and a wrong answer. Facts come from the records below. Our program writes the wording and both answers, so every row carries `source_kind: generated`, which Telegraph labels "unverified".

| Intent | Record | Licence |
|---|---|---|
| ACADEMIC_SEARCH | [ACL Anthology](https://github.com/acl-org/acl-anthology) | CC BY 4.0 |
| FACT_CHECK | [World Bank indicators](https://github.com/datasets/world-development-indicators), 16 series | CC BY 4.0 |
| MACRO_ECONOMIC_INDICATOR | World Bank unemployment rate, `SL.UEM.TOTL.ZS` | CC BY 4.0 |
| VULNERABILITY_TRIAGE | NVD's own CVSS v3.1 score, through [nvd-json-data-feeds](https://github.com/fkie-cad/nvd-json-data-feeds) | US public domain. Upload questions quote one sentence of the CVE description under the [CVE terms of use](https://www.cve.org/Legal/TermsOfUse). |
| GAME_RESULT | [openfootball](https://github.com/openfootball/football.json) | CC0 1.0 |

[sources.sh](../../packages/evaluators/sources.sh) fetches the pinned revisions.

**Controls.** Each family mixes 6 to 8 conditions. They include short right answers against long wrong ones, wrong answers that copy the reference wording, answers that contradict their own evidence, true statements about another record, and near-miss figures.

**Independent recomputation.** [verify.py](../../packages/evaluation-material/verify.py) does not trust the generator. It reads each record again and decides from the answer text which side is right. Football scores are checked against a [second dataset](https://github.com/datasets/football-datasets). As a control we swapped the right and wrong answers in every test set, and the verifier flagged all 1,115 swapped pairs.

**Leakage.** Training, validation, test and upload rows use different CVEs, countries, conferences or seasons. Test and upload rows use question wording that training never sees. No record key or question is shared between them.

**First upload batch.** 2,599 pairs: 800 for academic search, 718 for football, 670 for vulnerabilities, 380 for fact check and 31 for unemployment. Every question passes a similarity limit of 0.80, stricter than Telegraph's 0.85. Pairs on one country and series are at least four years apart, and one product has at most 25 vulnerability pairs. The rows stay out of this repository because published questions stop being a fair test. The owner uploaded the batch on 2026-12-24, and Telegraph's public lookup returned every row.

**Second upload batch.** 400 ranking pairs for VULNERABILITY_TRIAGE (three to five CVEs, ordered by NVD score or with CISA's exploited list first) and 400 single lookups for CVE_LOOKUP_CVSS, on CVEs that had no question in the first batch. `verify.py` confirmed all 800 against the NVD records and refused all 800 with the answers swapped. Only 20 ranking pairs use the exploited list. The owner uploaded it on 2026-12-24.

**What Telegraph had decided on 24 December** (its own status, 09:01 UTC, [run 51551071478](https://github.com/pawansatoshi/IntelMesh/actions/runs/51551071478)). These are not final counts.

| Intent | Pairs | Accepted | Waiting | Held for a person | Rejected as off intent |
|---|---:|---:|---:|---:|---:|
| ACADEMIC_SEARCH_GENERAL | 800 | 0 | 782 | 16 | 2 |
| CVE_LOOKUP_CVSS | 400 | 1 | 380 | 19 | 0 |
| FACT_CHECK_GENERAL | 380 | 15 | 364 | 1 | 0 |
| GAME_RESULT_GENERAL | 718 | 15 | 702 | 1 | 0 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 31 | 8 | 14 | 9 | 0 |
| VULNERABILITY_TRIAGE_GENERAL | 1,070 | 1 | 1,033 | 19 | 17 |
| **Total** | **3,399** | **40** | **3,275** | **65** | **19** |

- **Why most rows wait.** Telegraph judged only the first 16 to 20 rows of each file, about 20 seconds after upload. No other row had been judged by 09:01 UTC, about four hours after the last upload. [prepare.py](../../packages/evaluation-material/prepare.py) can now write files of 16 rows.
- **Why vulnerability pairs were rejected.** They ask for the score of one CVE. Telegraph's catalogue wants VULNERABILITY_TRIAGE to rank a set and assigns single lookups to CVE_LOOKUP_CVSS. None of the 18 ranking pairs judged was off intent.
- **Why rows are held.** Telegraph gives no reason beyond `needs_review`. All nine held unemployment questions name neither the source nor the definition of the rate, but three accepted ones do not either. We have no confirmed cause for the CVE and academic rows.

[pool_status.py](../../packages/evaluation-material/pool_status.py) repeats this lookup without a key.

**Correction.** The first version had 2,940 pairs, and 2,095 of its questions carried filler sentences that helped similar questions pass the limit. An internal check caught this. The filler is gone and rows that then read alike were dropped. That version was withdrawn before we had any report of an upload.

## Reference sources

[TRUTH-SOURCES.md](TRUTH-SOURCES.md) lists 23 public services with evidence and terms. All 36 checks agreed in two runs about seven hours apart ([first](https://github.com/pawansatoshi/IntelMesh/actions/runs/51402375662), [second](https://github.com/pawansatoshi/IntelMesh/actions/runs/51462317828)). The batch holds 16 of them. The seven Coinbase, Kraken, Bitfinex and Crypto.com documents wait until the owner has read the exchanges' terms.

## Adapters

[adapters.yml](../../.github/workflows/adapters.yml) trains one LoRA adapter per family with the official kit on 600 pairs. It measures the adapter and the unmodified foundation model on the same held-out pairs, then loads the package in the official engine and scores it twice. Packages and measurements are in [adapters](../../packages/evaluators/adapters), from runs [51461839532](https://github.com/pawansatoshi/IntelMesh/actions/runs/51461839532) and [51462317685](https://github.com/pawansatoshi/IntelMesh/actions/runs/51462317685).

| Family | Pairs | Unmodified | Adapter | Fixed | Broken | p | Best trivial rule | Chance |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| ACADEMIC_SEARCH | 240 | 151 | 240 | 89 | 0 | 3.2e-27 | 155 | 100% |
| FACT_CHECK | 240 | 232 | 240 | 8 | 0 | 0.0078 | 154.5 | 27% |
| GAME_RESULT | 240 | 229 | 240 | 11 | 0 | 0.00098 | 142 | 41% |
| MACRO_ECONOMIC_INDICATOR | 240 | 230 | 238 | 8 | 0 | 0.0078 | 167.5 | 26% |
| VULNERABILITY_TRIAGE, first version | 155 | 133 | 146 | 13 | 0 | 0.00024 | 116 | 77% |

Run `python packages/evaluators/adapters/summary.py` to rebuild this table. "Fixed" and "Broken" count pairs that only the adapter or only the unmodified model gets right. p is a two-sided sign test. The trivial rules are longer, shorter, and most words shared with the reference. "Chance" is how often a random 30-pair draw from this test shows the two extra correct pairs that registration asks for. Telegraph's hidden pairs may be very different.

**Reading.** Only ACADEMIC_SEARCH shows a large gain. The unmodified model got 0 of 40 short correct answers and 0 of 45 pairs where the wrong answer copied the reference with another DOI. The adapter got all of them (85 of the 89 fixed synthetic pairs are `reference_copy` + `terse_right` de-biasing, and +4 are factual: `wrong_doi` +3, `wrong_author` +1). `pairs.py`'s `wrong_doi` swaps another real ACL DOI rather than inventing a synthetic one, which matches the remaining 16/76 invented-DOI misses on HALLMARK. VULNERABILITY_TRIAGE is a moderate gain, and it still misses 9 of 35 pairs with a wrong attack route. The other three start above 95%, so little room is left to show a gain. Note that `GAME_RESULT` was trained with `bfloat16=false` (`training.json`), unlike the other four adapters.

**Two later adapters.** Both were measured against the unmodified model on the same pairs, by us. The stored packages and measurements replace the first vulnerability adapter, which trained on single scores that Telegraph rejects as off intent.

| Family | Test | Pairs | Unmodified | Adapter | Fixed | Broken |
|---|---|---:|---:|---:|---:|---:|
| VULNERABILITY_TRIAGE | Rankings | 240 | 140 | 230 | 91 | 1 |
| | Second set of rankings | 480 | 282 | 450 | 180 | 12 |
| | Single scores | 155 | 133 | 141 | 12 | 4 |
| EVENT_OUTCOME_RESOLUTION | Settled events | 300 | 280 | 299 | 19 | 0 |
| | Second set of events | 400 | 373 | 400 | 27 | 0 |
| | Answers by other systems, judged by people | 211 | 170 | 179 | 10 | 1 |

The last row uses the [Answer Equivalence dataset](https://github.com/google-research-datasets/answer-equivalence-dataset) (Apache 2.0). Its questions are general, not about event settlement, and its other half was part of the training data. It is the only test here whose answers our program did not write, and the gain is small. Training runs: [vulnerability](https://github.com/pawansatoshi/IntelMesh/actions/runs/51600520677), [event](https://github.com/pawansatoshi/IntelMesh/actions/runs/51605631797).

**Why perfect scores need caution.** Test questions use new records and new wording, but the same program writes the answers. A perfect score shows the adapter learned these error types. It does not show the same accuracy on real Miner answers.

**Errors we did not write.** [HALLMARK](https://github.com/rpatrik96/hallmark) is a public benchmark of corrupted citations by other authors ([paper](https://arxiv.org/abs/2607.18360)). We paired each corrupted citation with the real one for the same title: 889 pairs on 584 papers, none from our source collection. Both answers have the same layout, so only HALLMARK's error separates them. No adapter was trained or tuned on it.

| Error | Pairs | Unmodified | Adapter |
|---|---:|---:|---:|
| Invented DOI | 76 | 14 | 60 |
| Venue that does not exist | 86 | 25 | 75 |
| Preprint given as published | 77 | 69 | 76 |
| Wrong venue | 92 | 83 | 92 |
| Seven other types | 558 | 553 | 556 |
| **All** | **889** | **744 (83.7%)** | **859 (96.6%)** |

The adapter fixed 115 pairs and broke none (96 of 115 are invented DOIs and nonexistent venues). A random 30-pair draw shows two extra correct pairs 91.5% of the time (`hallmark.json`: `0.915`). It still misses 16 of 76 invented DOIs and 11 of 86 nonexistent venues. Counting the words shared with the reference gets 835.5 of 889 (94.0%), so this test is easy for a rule that sees the reference. We wrote the question and the layout, and we ran the test ourselves, so it is outside data but not an outside review. [Run 51551119839](https://github.com/pawansatoshi/IntelMesh/actions/runs/51551119839), [all margins](../../packages/evaluators/adapters/ACADEMIC_SEARCH/hallmark.json).

**Repeatability.** All five packages gave identical score bits in two engine runs. The file hash of each stored package matches the one the engine scored.

**Disclosure.** The kit's built-in catalogue predates some live intents. [network_classes.go](../../packages/evaluators/network_classes.go) loads the classes Telegraph publishes, using a function the kit provides for tools. The rest of the builder and the engine are unchanged.

**Real answers.** Both the unmodified model and the adapters got all 9 right, so they show no gain there. [miner-answers.jsonl](../../packages/evaluators/miner-answers.jsonl) has 9 pairs from our [paid testnet run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51459229728): 5 `MACRO_ECONOMIC_INDICATOR` and 4 `VULNERABILITY_TRIAGE` (**0** `ACADEMIC_SEARCH` pairs). Three compare two miners. Six compare a real answer with a copy whose number we changed. This is too few to support a claim about live accuracy.

**Still needed to register.** A running server, a $0.10 test USDC bond and the owner's approval. [SERVER.md](SERVER.md) has the free server and the exact values.

## Limits

- The first VULNERABILITY_TRIAGE adapter was trained on single score lookups, which Telegraph calls off intent for this type, and must not be entered. The stored second version was trained mainly on rankings of several CVEs. Its rankings test comes from the same generator as its training pairs.
- The full tests ran in PyTorch, not in Telegraph's engine, so its new engine of 28 December does not change them. On that engine we ran one 30-text batch per adapter. For the vulnerability and event adapters its score gaps differed from PyTorch by at most 0.00003.
- Our own pairs come from templates, so results may not carry over to freely written answers.
- One program author wrote both the generator and the verifier. That is not independent review.
- Public records can be wrong or revised. Values match the pinned revisions only.
- Academic questions cover computational linguistics only, and football covers five European leagues.

## Reproduce

```bash
bash packages/evaluators/sources.sh SRC
python packages/evaluators/pairs.py --family GAME_RESULT --source SRC --split test --count 240 --out test.jsonl
python packages/evaluation-material/verify.py test.jsonl --source SRC --training
python tests/evaluation_material.py
```

`--source` is `SRC` for football, `SRC/wdi`, `SRC/nvd` or `SRC/acl` for the others. The upload split also needs a private `EVALPOOL_SALT`.
