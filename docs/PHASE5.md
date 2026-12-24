# Research and evaluation checkpoint · 18 December 2026

## Independent observations
[Benchmark job](https://github.com/pawansatoshi/IntelMesh/actions/runs/50298875930/job/155147518971) at d8c52b0. Run node tests/benchmark.mjs for a new sample. Public APIs change. Each row below represents a single observation. Error is the absolute difference divided by the reference multiplied by 10,000. Crypto comparison uses Coinbase against Bitstamp ticker time within 120 seconds. Currency comparison uses ECB conversion for USD 100 against [Bank of Canada](https://www.bankofcanada.ca/valet/docs) daily CAD cross rates on the same reference date. Daily fixing times may differ.

| Key | UTC time or reference date | Time gap ms | Absolute difference in bp | Comparison limit bp |
|---|---|---:|---:|---:|
| BTC | 2026-12-18T12:50:49.519822941Z | 481 | 1.8718 | 100 |
| ETH | 2026-12-18T12:50:50.439816067Z | 1439 | 1.3948 | 100 |
| SOL | 2026-12-18T12:50:49.671754521Z | 671 | 2.3531 | 100 |
| XRP | 2026-12-18T12:50:49.974186992Z | 1026 | 1.4504 | 100 |
| BNB | 2026-12-18T12:49:46.957684085Z | 63043 | 9.5299 | 100 |
| EUR | 2026-12-17 | daily | 1.0830 | 50 |
| GBP | 2026-12-17 | daily | 5.1982 | 50 |
| JPY | 2026-12-17 | daily | 15.6038 | 50 |
| INR | 2026-12-17 | daily | 3.7338 | 50 |

Mean absolute percentage differences were 0.0332% and 0.0640% respectively. All nine observations were available and inside the comparison thresholds. INR is extra coverage using the FX threshold. These are cross-source differences at one point in time. They do not establish trading accuracy, sustained performance or a Telegraph score. The benchmark reports missing observations separately and only requires at least one matched pair per family for process success.

## Provider evidence
[Live provider job](https://github.com/pawansatoshi/IntelMesh/actions/runs/50299235934/job/155148738782) at 5d7f38e returned HTTP 200 for a Boston 12-hour NWS forecast and a Crossref search for solar cell efficiency with five paired titles and DOIs. These are coverage samples. No other city was live tested. Review [Crossref public API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) and [NWS](https://www.weather.gov/documentation/services-web-api) use policies before external distribution. No journal abstracts or full text stored. The live public Intent metadata lists both families as judgment tasks. Field presence and numeric ranges are checked locally. External miner validation and evaluation runtime acceptance are pending.

## Regression evaluation
The public synthetic generator creates 120 distinct baseline/current combinations over ten named tests and a one-flag incorrect alternative per case. No build IDs. Run python3 tests/score_regression.py to compare a separate set-difference oracle with the length heuristic. The oracle accepted all 120 chosen and rejected all 120 incorrect alternatives. The longer-answer heuristic got 69/120 including ties at half credit. This is a narrow structured exercise with a known answer grammar, unsuitable as evidence of general model quality.

To reproduce the [official dataset check](https://anjoman.ai/docs/scoring/train-a-scoring-adapter), use Python 3.12 with NumPy 2.3.5 and a checkout of telegraphprotocol/telegraph-wasm-baseline at 702b82c89e62d7811e9764179a8ab7d2333a083a. Run bash scripts/check-pairs.sh /path/to/kit. The script checks the trainer blob hash before running check-data. Local result PASS. Unique negatives 99.2%, largest negative share 1.7%, length shortcut 57.5%, held-out leakage 0%, surface probe 52.2%, reference coverage 100%. This check was run locally. CI runs the local validator and oracle. No human reviews, private pool items, model training or adapter registrations claimed. Keep public fixtures out of private evaluation pools.

## Remaining gates
Obtain separately reviewed and licensed examples and blind holdouts. Train and compare an eligible family adapter against the foundation, validate the exported artifact and repeat provider benchmarks across time. Recheck network interfaces and source permissions before activation. No deployment, signing or claims in this checkpoint.
