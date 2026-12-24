# Evaluators

Work for the Telegraph adapter and evaluation material tracks. **State: local checks only.** Nothing here has been independently reviewed, uploaded, registered or admitted by Telegraph.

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

**What Telegraph decided so far** (its own status, 2026-12-24 04:41 UTC, [run 51510869484](https://github.com/pawansatoshi/IntelMesh/actions/runs/51510869484)). Most rows still wait for its check, so these are not final counts.

| Intent | Pairs | Admitted | Waiting | Held for a person | Rejected as off intent |
|---|---:|---:|---:|---:|---:|
| ACADEMIC_SEARCH_GENERAL | 800 | 0 | 782 | 16 | 2 |
| GAME_RESULT_GENERAL | 718 | 15 | 702 | 1 | 0 |
| VULNERABILITY_TRIAGE_GENERAL | 670 | 0 | 651 | 2 | 17 |
| FACT_CHECK_GENERAL | 380 | 15 | 364 | 1 | 0 |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 31 | 8 | 14 | 9 | 0 |

**Why vulnerability pairs were rejected.** They ask for the score of one CVE. Telegraph's catalogue wants VULNERABILITY_TRIAGE to rank a set of CVEs and assigns a single score lookup to CVE_LOOKUP_CVSS. Expect most of the 651 waiting pairs to be rejected too.

**Second batch, not uploaded.** 400 ranking pairs for VULNERABILITY_TRIAGE (three to five CVEs, ordered by NVD score or with CISA's exploited list first) and 400 single lookups for CVE_LOOKUP_CVSS, on CVEs that had no question in the first batch. `verify.py` confirmed all 800 against the NVD records and refused all 800 with the answers swapped. Only 20 ranking pairs use the exploited list. Telegraph has not judged either file.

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
| VULNERABILITY_TRIAGE | 155 | 133 | 146 | 13 | 0 | 0.00024 | 116 | 77% |

Run `python packages/evaluators/adapters/summary.py` to rebuild this table. "Fixed" and "Broken" count pairs that only the adapter or only the unmodified model gets right. p is a two-sided sign test. The trivial rules are longer, shorter, and most words shared with the reference. "Chance" is how often a random 30-pair draw from this test shows the two extra correct pairs that registration asks for. Telegraph's hidden pairs may be very different.

**Reading.** Only ACADEMIC_SEARCH shows a large gain. The unmodified model got 0 of 40 short correct answers and 0 of 45 pairs where the wrong answer copied the reference with another DOI. The adapter got all of them. VULNERABILITY_TRIAGE is a moderate gain, and it still misses 9 of 35 pairs with a wrong attack route. The other three start above 95%, so little room is left to show a gain.

**Why perfect scores need caution.** Test questions use new records and new wording, but the same program writes the answers. A perfect score shows the adapter learned these error types. It does not show the same accuracy on real Miner answers.

**Repeatability.** All five packages gave identical score bits in two engine runs. The file hash of each stored package matches the one the engine scored.

**Disclosure.** The kit's built-in catalogue predates some live intents. [network_classes.go](../../packages/evaluators/network_classes.go) loads the classes Telegraph publishes, using a function the kit provides for tools. The rest of the builder and the engine are unchanged.

**Real answers.** Both the unmodified model and the adapters got all 9 right, so they show no gain there. [miner-answers.jsonl](../../packages/evaluators/miner-answers.jsonl) has 9 pairs from our [paid testnet run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51459229728). Three compare two miners. Six compare a real answer with a copy whose number we changed. This is too few to support a claim about live accuracy.

**Still needed to register.** A public file address, a live `/runnable` endpoint, a $0.10 test USDC bond and the owner's signature. In our local test the official server used about 2.7 GB of memory and took 4 to 8 seconds per answer on this machine, so it does not fit a free Cloudflare Worker.

## Limits

- The VULNERABILITY_TRIAGE adapter was trained and tested on single score lookups, not on rankings. It does not fit what Telegraph's catalogue asks of that intent, so it should not be entered.
- Pairs come from templates, so results may not carry over to freely written answers.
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
