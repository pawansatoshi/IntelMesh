# Offline CI report verification

IntelMesh now checks a narrow, structured claim from two CI snapshots. A regression is a named check that passed before and fails now. An existing failure, a recovery and an unchanged pass are not regressions. The checker abstains on inconclusive evidence or when both or neither of two reports match.

## Run locally

Use Python 3.12 from the branch root. Standard input accepts up to 24 KiB. Check names must start with a letter and use at most 60 ASCII letters, digits, hyphens, dots or underscores. Supply exactly the same checks on both sides. Use the zero-based result only when status is selected.

```sh
python packages/evaluators/trace.py <<'JSON'
{
  "reference": {
    "before": {"build":"pass","save":"fail"},
    "after": {"build":"fail","save":"fail"}
  },
  "options": [
    {"regression_found":true,"verdict":"fail","failing_tests":["build","save"]},
    {"regression_found":true,"verdict":"fail","failing_tests":["build"]}
  ]
}
JSON
```

Expected index 1. Both reports agree on the Boolean. Only the second identifies exactly which check regressed. The checker handles only the three structured fields shown. It cannot judge narrative summaries or infer that two different test names refer to the same behavior. It never executes a repository, checks a signature or authenticates the supplied evidence.

## Benchmark design

The [frozen run](https://github.com/pawansatoshi/IntelMesh/actions/runs/50355601320) uses the unadapted official PyTorch weights, configuration, tokenizer and scoring code from [participant kit 702b82c](https://github.com/telegraphprotocol/telegraph-wasm-baseline/tree/702b82c89e62d7811e9764179a8ab7d2333a083a). It loads the foundation only for inference. The model sees the task plus the same reference and candidate strings. The deterministic checker receives the reference and candidates with the task rule coded explicitly. Candidate order alternates and local tests also reverse every pair. A positive chosen-minus-rejected reward margin wins for the model. A tie gets zero credit. The local comparator must select the unique correct report. A separate set-difference implementation generates expected labels.

- The synthetic grid enumerates all 64 transitions of three binary checks. 37 contain at least one new failure. Some wrong answers report the right verdict but name the wrong check. This is an exhaustive test of a small structured problem.
- The [historical snapshot](verify-runs.json) covers 34 consecutive captured IntelMesh verification runs ending at run 50349209099. Each entry links to GitHub via https://github.com/pawansatoshi/IntelMesh/actions/runs/ followed by its run ID. Workflow conclusions are real. The 33 adjacent comparisons and alternative answers are constructed. The label concerns a change in the overall workflow result, which may reflect infrastructure, an optional check or a change in test coverage. Only three comparisons contain a new failure. Adjacent comparisons share evidence, and there are only four distinct transition patterns. A constant negative verdict would achieve 30/33 Boolean accuracy.
- Both samples are public and share their task definition with the checker. Neither is an independent human evaluation or a private model test. No new adapter was trained. Do not generalize this comparison to arbitrary code, changes or free-text reviews.

## Reproduce

```sh
python tests/trace_cases.py
python tests/trace_replay.py docs/trace-evidence.json
```

Routine CI replays the recorded reward margins against regenerated cases. Recomputing rewards requires the opt-in [CPU workflow](../.github/workflows/trace.yml) and the hash-verified foundation. The replay checks corpus hashes, margin counts, full answer scores and directional errors.

## Results on 18 December 2026 UTC

The [foundation comparison job](https://github.com/pawansatoshi/IntelMesh/actions/runs/50355601320/job/155344002585) verified 3,040 tokenizer vectors. None of the 194 inputs were truncated. [Evidence](trace-evidence.json) includes the corpus fingerprints and reward margins.

| Cases | Foundation exact choice | Local exact choice | Foundation false alarms | Foundation missed regressions | Wrong list with correct Boolean |
| --- | ---: | ---: | ---: | ---: | ---: |
| Three-check grid | 25/64 | 64/64 | 27 | 0 | 12 |
| Workflow transitions | 23/33 | 33/33 | 10 | 0 | 0 |

The local checker had zero false alarms and zero missed regressions on these well-formed cases. It corrected 39 and 10 choices respectively with no losses. The 33 historical comparisons are not 33 independent examples. The checker implements the precise rule, and a direct set-difference oracle also solves these examples. This is a useful local validation improvement, with no evidence of a better trained model.

## Catalog status

The [fresh metadata check](https://github.com/pawansatoshi/IntelMesh/actions/runs/50355601155/job/155344002095) at 18:01 UTC still returned judgment for REGRESSION_VERIFY_GENERAL and named REGRESSION_VERIFY for adapter registration. The latest official kit commit remained 702b82c, the same revision as the [stock resolver test](https://github.com/pawansatoshi/IntelMesh/actions/runs/50348737779/job/155320098856) that rejected both names. Keep the training guard enabled until an official compatible revision is verified. The offline checker does not satisfy that requirement.
