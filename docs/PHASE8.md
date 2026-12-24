# Phase 8 · Did a passing calculation start failing?

This experiment tests the binary regression verdict for one supplied numerical check. Each response identifies the test and gives a regression_found decision. It cannot replace running a build or validate full regression reports. The evidence is public synthetic QA and does not represent regressions in a deployed service.

## Experiment C · Controlled input loss

[Experiment commit](https://github.com/pawansatoshi/IntelMesh/commit/f4fae4453a78683415819acd0eae9e94cdf32e38) fixes the data, model and thresholds before the evaluation run. No Phase 7 test pairs were reused. The [participant kit](https://github.com/telegraphprotocol/telegraph-wasm-baseline/tree/702b82c89e62d7811e9764179a8ab7d2333a083a) and [training instructions](https://anjoman.ai/docs/scoring/train-a-scoring-adapter) specify the foundation, tokenization and evaluation path.

1. Create 420 synthetic cases with independent random streams by tool. Execute each with its complete input and with the final array entry dropped. Budget calculations may remain optimal after dropping an item. Only cases with a measurable difference enter this controlled experiment.
2. Compare both executions with separate Python computations. These use standard library statistics, explicit polynomial powers, exhaustive item subsets or trapezoid summation. The integration reference shares the same formula as the JavaScript implementation. Maximum allowed absolute error is 10⁻⁹ × max(1, |expected|).
3. Assign baseline and current evidence from those two actual outputs. Half of each partition goes from pass to fail. Stable passes, persistent failures and recoveries each contribute one sixth. The true and false answers differ only in the Boolean verdict. A checker recomputes the labels from numeric evidence, including displayed rounding.
4. Hold out whole tool families. Only validation loss selects the saved epoch. Model input includes a reference statement describing both outcomes. Accuracy measures how well the model ranks reports given this evidence. It does not measure independent numerical reasoning or general software QA.
5. Compare with the same foundation with the adapter disabled. A positive chosen-minus-rejected reward margin wins. Ties receive no credit. The official kit requires at least 65% and ten percentage points above the stronger answer-length heuristic. Export also requires strict improvement over the foundation. The internal target is 75% or more.

| Partition | Tools | Pairs | Regression / stable / persistent / recovery |
| --- | --- | ---: | --- |
| Training | Mean and trend | 96 | 48 / 16 / 16 / 16 |
| Validation | Budget allocation | 24 | 12 / 4 / 4 / 4 |
| Test | Integrated exposure and polynomial value | 48 | 24 / 8 / 8 / 8 |

Training uses up to two CPU epochs, rank 8 and alpha 16, learning rate 0.00004, batch size 2 and two accumulation steps. This is a different task from both previous samples. Only paired comparisons within this run support conclusions about adaptation.

### Measurement

[Run C](https://github.com/pawansatoshi/IntelMesh/actions/runs/50343759414) passed the participant kit gate. Both the candidate and foundation chose 40 of 48 correctly (83.33%, descriptive Wilson 95% interval 70.42–91.30%). Neither model got any of the eight persistent failures correct. Each got all 24 new failures, eight stable passes and eight recoveries right. The paired comparison found zero gains or losses. Brier score moved from 0.196954 to 0.196352. Lower is better, but this small difference does not establish better decisions. The first run required an accuracy improvement before export and therefore skipped export. [Recompute the margins](transitions-evidence.json) with `python tests/transition_metrics.py docs/transitions-evidence.json`.

## Experiment D · New and existing failures

[Follow-up commit](https://github.com/pawansatoshi/IntelMesh/commit/f49f62bd6c27360a85809b518444b0d123853bbe) uses a separate generator and new seeds, more persistent training failures (32 instead of 16), and a plain-language reference. The prompt asks only for the regression decision. The truth describes the transition in words. This may make a verbal shortcut possible and does not measure a model's ability to run or interpret a repository by itself. The two tasks should not be compared as one leaderboard.

The 96 training pairs use spread and trend, the 24 validation pairs use budget. The 48 new test pairs use 24 linear systems with a unit offset on the first equation and 24 temperature conversions with a rounded-down input. The holdout has 24 new failures and eight examples each of persistence, stability and recovery. Only the validation set chooses the saved epoch. The same accuracy and improvement requirements apply for keeping a package. Temporary local WASM diagnostics are now permitted for a kit pass even on a tie, to separate compatibility from comparative quality. The workflow has no activation or submission step.

### Measurement and release decision

[Run D](https://github.com/pawansatoshi/IntelMesh/actions/runs/50346391964/job/155311987790) verified all 3,040 tokenizer vectors. Zero of 192 rendered training inputs exceeded 512 tokens. Both epochs scored 24/24 on validation. The selected second epoch reduced validation loss to 0.5676. On the test set the adapter and the foundation each chose 45/48 correctly (93.75%, descriptive Wilson 95% interval 83.16–97.85%). They made identical decisions. All eight persistent failures were correctly classified. Both mistakenly called three of eight recoveries regressions, all in the temperature cases. The adapter's paired log loss decreased from 0.628358 to 0.571712 and its Brier score from 0.217692 to 0.189775. There were zero wins or losses relative to the baseline on the binary decisions. The result gives no basis for claiming superior accuracy. Both experiments use small balanced test sets and shared templates. The intervals assume independent trials and may understate uncertainty.

[Recorded comparison](boundary-evidence.json) can be replayed using `python tests/boundary_metrics.py docs/boundary-evidence.json`. Neither experiment qualifies for promotion under the team's strict improvement rule. The later run exported a temporary 3,162,928-byte rank-8 safetensors package with alpha 16. The stock builder rejected the family before scoring. The job failed and the temporary model was not retained. No IntelMesh WASM score or acceptance is claimed.

[Unsent maintainer question](CATALOG-QUESTION.md) documents the discrepancy. The workflow now checks the stock resolver before installing training dependencies and downloading the 1.74 GB checkpoint. A future official kit update must be verified before rerunning. Do not rename this model to a different family or change the official classifier. No requests were sent to reviewers or maintainers.

## Reproduction

From the IntelMesh branch with Python 3.12 and Node 24, use a fresh destination.

```sh
python tests/transitions.py private/phase8-reproduction
python tests/transition_metrics.py
python tests/boundary.py private/phase8-boundary
python tests/boundary_metrics.py
python scripts/transition_review.py private/independent-review.html
python tests/review_ui.py
```

The last command requires Playwright and Chrome or Chromium. For the official training path see the pinned checkout and exact commands in [evaluator.yml](../.github/workflows/evaluator.yml). The run uses public training files with the kit's hash checks. The experiment workflow is opt-in. Routine CI does not download the model.

### Offline independent review

The combined review includes 48 cases from C and 48 from D. Each generated review randomizes case order and answer labels. Save a JSON draft before closing and load it into the same HTML file to continue. Record the calculation or the reason for abstaining. Keep personal details out of the answers. Export only after completing every case. Run `python scripts/transition_review.py private/returned.json --check` on a privately returned JSON export. The comparator reconstructs cases from the pinned generator and rejects missing or duplicated prompts and edited choices. It cannot authenticate a person, prove blinding or establish reviewer independence. Keep actual review records out of Git. The form displays numbers and withholds the model reference text so reviewers can compute the verdict independently. The public generator exposes the underlying data, so these questions cannot qualify as a secret assessment pool.

No reviewer was contacted and no human review is counted. No source project grouping, external build histories or naturally sampled prevalence are claimed. Before a broader study, recruit independent reviewers with permission, resolve discrepancies, collect rights-cleared examples from separate projects and reserve a new blind holdout.

## Real CI evidence kept separate from training

[The public metadata check](https://github.com/pawansatoshi/IntelMesh/actions/runs/50344373759) returned [version 4](regression-contract.json) at 17:00 UTC. The family is a judgment task with a required change string. The answer includes the scored regression_found Boolean, verdict, failing_tests and summary. No live provider or general repository runner is claimed.

The [CI snapshots](ci-history.json) preserve five actual IntelMesh job IDs, commits, step names and conclusions. The offline reference tool compares explicitly selected matching steps only. Existing failures do not count as new. A skip, cancellation, absent step or duplicate name makes the result inconclusive and withholds the scored answer. It does not establish causation or compare the underlying implementations of same-named steps.

```sh
python tests/ci_history.py
python packages/evaluators/ci_report.py 50340368902 50340915401 'Run node server.mjs &'
python packages/evaluators/ci_report.py 50340915401 50341144848 'Run node server.mjs &'
```

The first comparison identified the UI job regression. The second recorded recovery. The other tests cover the market benchmark's recovery, unchanged passing steps and five unresolved or ambiguous inputs, including a deliberately absent name and an actual repeated step name. No historical run is an additional training row or human review.

## Review QA

[Browser job](https://github.com/pawansatoshi/IntelMesh/actions/runs/50344103915) exercised the offline form in Chromium at 360, 390, 768 and 1440 CSS pixels with light and dark modes. Test-only temporary abstentions exercised export, resume and tamper rejection. All controls were discarded. A local browser launcher lacked its executable, so browser results come from CI. Physical devices were not tested.

## Compatibility control

[Stock resolver and fixture job](https://github.com/pawansatoshi/IntelMesh/actions/runs/50348737779/job/155320098856) reproduced rejection of both the family and the full intent name. Its success indicates that the guard correctly refused training. All three upstream tiny-fixture tests passed, covering agreement with the Torch reference, golden bits and identical results across lanes and interleaving. These tests used the kit's own weights. They do not validate the IntelMesh package. The [combined review UI](https://github.com/pawansatoshi/IntelMesh/actions/runs/50346641845/job/155312885094) passed 96-case export and draft checks.
