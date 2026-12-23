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

**First upload batch.** 2,599 pairs: 800 for academic search, 718 for football, 670 for vulnerabilities, 380 for fact check and 31 for unemployment. Every question passes a similarity limit of 0.80, stricter than Telegraph's 0.85. Pairs on one country and series are at least four years apart, and one product has at most 25 vulnerability pairs. The rows stay out of this repository because published questions stop being a fair test. The batch waits for the owner's signature.

**Correction.** The first version had 2,940 pairs, and 2,095 of its questions carried filler sentences that helped similar questions pass the limit. An internal check caught this. The filler is gone and rows that then read alike were dropped. That version was withdrawn before we had any report of an upload.

## Reference sources

[TRUTH-SOURCES.md](TRUTH-SOURCES.md) lists 23 public services with evidence and terms. All 36 checks agreed in two runs about seven hours apart ([first](https://github.com/pawansatoshi/IntelMesh/actions/runs/51402375662), [second](https://github.com/pawansatoshi/IntelMesh/actions/runs/51462317828)). The batch holds 16 of them. The seven Coinbase, Kraken, Bitfinex and Crypto.com documents wait until the owner has read the exchanges' terms.

## Adapters

[adapters.yml](../../.github/workflows/adapters.yml) trains one LoRA adapter per family with the official kit, measures it against the unmodified foundation model on the same held-out pairs, and loads the package twice in the official engine. Completed packages and measurements are committed to `packages/evaluators/adapters`. **No result is claimed until that folder holds it.** An adapter is worth entering only if it beats the foundation model there.

**Disclosure.** The kit's built-in catalogue predates some live intents. [network_classes.go](../../packages/evaluators/network_classes.go) loads the classes Telegraph publishes, using a function the kit provides for tools. The rest of the builder and the engine are unchanged.

**Real answers.** [miner-answers.jsonl](../../packages/evaluators/miner-answers.jsonl) has 9 pairs from our [paid testnet run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51459229728). Three compare two miners. Six compare a real answer with a copy whose number we changed. This is too few to support a claim about live accuracy.

**Still needed to register.** A public file address, a live `/runnable` endpoint, a $0.10 test USDC bond and the owner's signature.

## Limits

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
