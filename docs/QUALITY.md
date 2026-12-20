# Numerical task quality

[Catalog check](https://github.com/pawansatoshi/IntelMesh/actions/runs/50616858019) on 20 December 2026 confirmed the [live intent](quality-contract.json) and the participant kit both support TASK_EXECUTION_QUALITY. The compiled resolver still rejected REGRESSION_VERIFY. No regression data enters this experiment.

## Two separate checks

The local [HTTP evaluator](../README.md#numerical-task-quality) recomputes a quantity and judges a structured submission. It can return all three contract verdicts. The rubric and numerical subset are IntelMesh design choices. The [test suite](../tests/quality.mjs) checks every synthetic judgment and exact reference target against Python. A further [972 trials](../tests/quality_stress.py) check fractional boundaries, negative inputs, repeated values and array sizes up to 512. These tests establish agreement on the sampled inputs. They confer no human review credit.

The [model experiment](https://github.com/pawansatoshi/IntelMesh/actions/runs/50617133726) ranks two English assessments with a supplied reference that already summarizes correctness. It measures interpretation of evidence. It cannot establish independent arithmetic ability or validate general agent tasks. The API never loads these weights.

## Protocol

[Experiment source](https://github.com/pawansatoshi/IntelMesh/commit/e90726fa349a394a4e9bf6d7602e919c68975011) uses the [participant kit](https://github.com/telegraphprotocol/telegraph-wasm-baseline/tree/702b82c89e62d7811e9764179a8ab7d2333a083a) for a single CPU epoch at learning rate 0.00004, batch size two, two gradient accumulation steps. For each split the Python generator balances correct answers, missing units and wrong answers. Wrong answers include quantity and unit errors. Each prompt uses four positive integer inputs. Candidate responses are short templates. The stock data checks run before fetching the model.

| Split | Operations | Pairs | Reference word overlap heuristic |
| --- | --- | ---: | ---: |
| Train | Mean, sum, median | 72 | 88.19% |
| Validation | Minimum | 18 | 91.67% |
| Test | Maximum, range | 48 | 91.67% |

The heuristic picks whichever response has greater Jaccard similarity to the reference, awarding half credit for ties. Its strong result makes this an easy benchmark even though operations are disjoint. The stock gate compares accuracy to a length heuristic. A pass alone is insufficient for adoption. Require additional matched examples with the same answer text and reversed correctness under different task conditions before considering generalization.

Run the following commands in the repository root to regenerate examples, exercise the API and replay the recorded float results. The destination directory must be new.

```sh
python tests/quality_pairs.py quality-sample
node tests/quality.mjs
python tests/quality_stress.py
python tests/quality_metrics.py docs/quality-evidence.json
```

## Matched challenge

Run `python tests/quality_matched.py` for a separate 144-case developer challenge. Each of 72 pairs holds the result and candidate texts constant. Changing only the unit requirement or tolerance reverses the correct preference. The generator covers missing units, mismatched units and values just outside a tighter threshold across six operations. The same text appears equally often as chosen and rejected. A deterministic answer-only ranker gets half credit on average with ties split equally. The measured overlap heuristic also earns 50%.

The structured JavaScript evaluator agrees with all 144 controlled outcomes. These cases were designed after inspecting reference overlap. They were excluded from the training experiment. There is no learned-model score for this challenge yet. Neither suite contains independently reviewed human data.

## Initial measurement

The [float results and stock WASM output](quality-evidence.json) show 48/48 for each model, including 16/16 per verdict. Pairwise loss decreased from 0.251072 to 0.220528. This tie rules out an accuracy gain on this sample. The stock builder accepted the unsigned 3,162,936-byte diagnostic package and returned score bits `0xbfbdb904` for its smoke input. The 48 comparisons used the float runtime. They were not repeated in WASM. No package was promoted, signed, registered or submitted.
