# Phase 7 · Regression scoring and provider evidence

## Experiment A · Flag vectors

[Official training guide](https://anjoman.ai/docs/scoring/train-a-scoring-adapter) and [competition rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules) checked 18 December 2026. The [catalogue](https://github.com/telegraphprotocol/bounties/blob/5c8a1ac5d4873844e20d857914013e1755dfb1ff/catalog/intents.json) identifies REGRESSION_VERIFY as a judgment family. This experiment tests reasoning from supplied pass/fail vectors. It never runs user code or verifies an external build.

The public generator uses 10 named tests per question. A regression means an old pass and new failure. Include every current failure separately, even if it was failing before. A distractor flips one previously passing test's new state. A set-based Python oracle and the JavaScript suite implementation independently check the labels. All questions share a template, so results measure a narrow task. They cannot demonstrate natural-language generalization or blind human agreement.

The initial 84-row training slice failed the participant kit's duplicate rule. One repeated rejected answer was removed across the entire 120-row corpus before training. The first 64 retained pairs are for training, next 16 for validation, last 39 for testing. All full prompts and candidate answer strings are disjoint across partitions. Same generator and test vocabulary across partitions. Do not reuse this public test set for tuning or private pool admission.

| Split | Pairs | SHA-256 of sorted-key JSONL |
| --- | ---: | --- |
| Training | 64 | 639c3236b5e53d7b296cbb0e19480447c17cb1c44704f3ffe8b337c0a9228392 |
| Validation | 16 | ececc16325228d24932e9a289ad5241ca2d1d7714289ebdd8e2e8eaf93c32669 |
| Test | 39 | d8f34020f7c28a6f7d597d25f31c2ef3b812ed7c7151c89f54680dca96d1c482 |

Run from repository root with Python 3.12 and Node 24.

```sh
python tests/splits.py private/reproduction
python tests/score_regression.py
node tests/crosscheck.mjs
python tests/robustness.py
python tests/review_packet.py
```

The 120 source pairs passed both checks. The JS test exercises 1,200 single-flag changes. On the 39 held-out cases the strict parser accepted 78 correct responses including reordered answers and rejected 195 negative controls, with an additional 156 malformed prompt checks. These are repeated variants, not independent samples. The parser is local and cannot be substituted for an official scoring adapter.

[Training run A](https://github.com/pawansatoshi/IntelMesh/actions/runs/50340369017) verified 3,040 tokenizer vectors and trained 788,482 parameters. Training loss was 0.8665 and validation accuracy 62.5%. No training inputs were truncated. On the same 39 test pairs the foundation ranked 21 correctly, length alone ranked 22 and the candidate ranked 23. Candidate mean pairwise loss was 0.863251 versus 0.908809 for the foundation. The observed improvement was two choices, too little to meet the 26/39 requirement. Export was withheld.

## Experiment B · Named failure reports

This is a different task distribution. Compare models within each run only. The generator samples old and current failed test names. The correct response partitions current failures into new and persistent groups. Each incorrect answer swaps one new and one persistent test. Each pair has identical answer length and token multiset. References give a prior status for each currently failing test. The three sets of test names are disjoint. Each case has equal numbers of new and persistent failures, so this experiment cannot establish performance on all-green builds or markedly imbalanced classes.

Run `python tests/named_reports.py private/named-reproduction` and `node tests/named-check.mjs` for 64 training, 16 validation and 40 test pairs. The latter replays a JS implementation against the Python generator, verifies references and checks split hashes. The participant kit found 100% unique negatives, zero detected leakage, and 50% accuracy for the length, token overlap and surface shortcuts in training. The experiment retains the same quality thresholds but takes an optimizer step every two microbatches instead of four. It does not reuse the first test split.

[Training run B](https://github.com/pawansatoshi/IntelMesh/actions/runs/50341869936) verified the same tokenizer and trainable parameter count. No training inputs were truncated. Training loss was 1.7630 and validation accuracy 37.5%. The foundation scored 24/40 and the candidate scored 21/40 against a 20/40 length baseline. Pairwise loss rose from 0.767805 to 0.783039. This is an observed regression. The candidate required 26/40 and did not qualify for export.

## Decision

Neither candidate cleared the unchanged participant kit gate. Neither was exported, run in WASM or submitted. The small public samples cannot establish a statistically reliable advantage. Retain the original foundation for comparison. Before another training run, obtain rights-cleared reports covering recoveries, zero failures, unequal groups, renamed tests and partial evidence. Have independent reviewers check labels and reserve a fresh test set grouped by source project. Freeze all model choices on validation data before inspecting that new test set. Do not tune against either published result.

### Human review

Run `python scripts/review_queue.py private/reviewer-one` once per reviewer. Keep key.json private. For the named reports run `python scripts/review_queue.py private/reviewer-two --corpus named`. In this set, classify each current failure by whether it failed before. The reviewer receives only packet.json after separate authorization. Independently derive the old and new failing sets, compare both candidates and record A, B or abstain with a reason. Abstain if both or neither match or if the evidence is ambiguous. Keep reviewer identity, consent and independent evidence outside Git. Run `python scripts/review_queue.py private/reviewer-one --compare` after returning the completed packet. The comparator checks for edited questions, duplicates, missing decisions and empty reasons. It cannot establish reviewer identity or independence. Resolve disagreements with evidence before any status change. No packet has been sent, no human reviews counted.

### Reproducing the training run

The [experiment workflow](../.github/workflows/evaluator.yml) pins the official kit at 702b82c89e62d7811e9764179a8ab7d2333a083a. For A use the workflow and experiment at commit 81f3e66. For B use d5892ef. Follow their shell commands using sibling kit and pairs directories. The trainer verifies the foundation checkpoint, configuration and tokenizer hashes. One CPU epoch uses rank 8, alpha 16, batch size 2 and four gradient accumulation steps in A or two in B. The baseline disables the PEFT adapter and restores the original classifier. Both models see exactly the same test split. The kit requires at least 65% pair accuracy and at least ten percentage points above the stronger length shortcut. We also require a strict improvement over the original model before export. A completed workflow records a measurement even when the model fails. The optional export path requires repeated matching WASM scores before preserving any unsigned package.

## Service checks

[First observation](https://github.com/pawansatoshi/IntelMesh/actions/runs/50340597520) failed because ECB and Bank of Canada dates differed. [Second observation](https://github.com/pawansatoshi/IntelMesh/actions/runs/50340915401/job/155292932586) on 18 December 2026 around 16:42 UTC completed the public checks before an unrelated browser import failure. The runner processed the two source dates separately. A diagnostic originally printed the last array entry as the latest date. The comparator selected by exact date and the subsequent fix sorts dates before reporting.

| Check | Result | Limit |
| --- | --- | --- |
| Coinbase vs Bitstamp | 5/5 within tolerance, mean absolute difference 9.6802 bp | 100 bp, at most 120 seconds apart |
| ECB vs Bank of Canada | 4/4 within tolerance, mean 6.4047 bp | 50 bp, historical 17 December replay only |
| NWS station | KBOS 5 °C observed 16:15 UTC | Single station |
| NWS forecast | Boston 12-hour HTTP 200 | Availability only |
| Crossref | Five title and DOI pairs, HTTP 200 | Metadata only |
| Ethereum | Two RPCs agreed at finalized block 26658433 | Exact evidence route only |

FX history uses the newest common date up to seven days before the live ECB date. It goes through the same conversion code in an isolated replay cache. Never present replay as current validation or count the repeated 17 December date as a second independent fixing. The provider tests measure reachability and bounded samples, with no uptime claim. The 18 December fixing remains unmatched. The Ethereum balance from that block exceeds JSON number round-trip precision. The typed route intentionally rejects that case. The exact evidence endpoint retains the decimal string.

Source reads now enforce decoded byte limits before full parsing. Reproduce offline with `node tests/upstream.mjs`, `node tests/overlap-check.mjs`, `node tests/preflight.mjs` and `bash scripts/package.sh`. The six config drafts remain disabled. Review source redistribution rights, Ethereum precision constraints and external hosting approval before [dashboard validation](https://anjoman.ai/docs/miners/validation-api). No public origin, live registration, signed data, paid query or competition submission was used.

[Full rerun](https://github.com/pawansatoshi/IntelMesh/actions/runs/50342153099) at cf55171 passed all selected checks. At 16:48 UTC five current crypto quotes differed from Bitstamp by 13.2897 bp on average. The latest Bank of Canada date was 17 December and the ECB date was 18 December. The four historical comparisons reused the same fixing. Both RPCs agreed on the WETH contract balance at block 26658465. Boston station temperature was 6 °C. The forecast and search checks returned HTTP 200. Chromium passed at all five widths on both the local runtime and the static preview build. No production deployment was made.
