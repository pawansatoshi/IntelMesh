# Offline numerical review

This page collects independent judgments about numerical answers. The built-in 36 examples are synthetic practice. They cannot count as independent evidence. The page contains the task and proposed answer only. The local audit step recomputes reference scores after all decisions are present.

## Practice from the repository root

Use Node 24 and a fresh private directory. The builder refuses to overwrite an existing packet. Archive the original HTML and matching exports together before building another packet. Keep them outside version control.

```sh
mkdir -p private
node scripts/numerical-review.mjs build
```

Open `private/Numerical.html` in a browser. Compute the requested statistic, then compare the proposed answer using the inclusive absolute tolerance. Record 10 for an in-range value with the requested unit, 5 for an in-range value without a unit and 0 for a wrong unit or an out-of-range value. Choose Unsure when the evidence is insufficient. Each decision requires a separate confirmation.

Save a draft before closing. To resume, open the original page and import the downloaded JSON. The importer checks the packet digest, ordered item IDs, allowed scores and agreement with all decisions already recorded in the current session. Unrelated, duplicate, shorter and conflicting drafts are rejected. Browser memory clears when the page closes. Downloads stay on the device.

After the last decision, export the completed JSON. Store it as private/complete.json and run the following locally in a private terminal.

```sh
node scripts/numerical-review.mjs audit private/complete.json
```

The audit lists each decision and the local rule score. Unsure remains unresolved. A matching digest identifies the packet. It cannot authenticate a reviewer, prevent deliberate edits to a draft or establish independence. Never put real responses in Actions, public issues or commits.

## Private input

Use `node scripts/numerical-review.mjs build private/cases.json` for a new private batch of 1–144 distinct rows. Use plain JSON with unique keys, following the [numerical contract](../README.md#numerical-task-quality). Example format for one synthetic row follows.

```json
[{"task":{"operation":"median","values":[1,2,6],"unit":"s","tolerance":0.5},"result":{"value":2.5}}]
```

Do not add names, source metadata, expected answers or notes. The builder validates the inputs, rejects duplicate tasks with the same result even when values are reordered, assigns random IDs and shuffles the presentation. Keep source and template assignments separately in a private manifest.

## Independent evaluation plan

Before collecting responses, freeze the input manifest and model versions. Keep every source and template group in only one split, with paired variants together. Exclude practice data and all previously published challenge cases from the blind test. Reserve fresh groups for the final test and record a private digest before training.

Obtain owner approval for the recipient and channel before sharing anything. Record consent, anonymous reviewer ID, provenance, conflicts of interest and packet digest privately. Collect judgments independently before opening any reference scores. Match separately shuffled packets by their original task and result. Preserve disagreements, abstentions and adjudication reasons. Escalate unresolved cases to a separate reviewer and report their count.

Evaluate the frozen foundation, word overlap, candidate and deterministic rubric on the same adjudicated examples. Report coverage, exact scores, complete pairs and results by condition, including unit changes, omissions and tolerance boundaries. Keep the candidate experimental if it misses the prior 65% accuracy gate, fails to improve complete pairs over the foundation, or regresses on any condition. Do not tune on the blind set. These local criteria confer no official status.

## Reproduce checks

Run `python tests/numerical_ui.py` with Playwright and Chrome or Chromium installed. The standard review CI also invokes it. Only synthetic test pages may be captured as CI screenshots. To roll back, revert the review implementation commit and accompanying documentation. The server, model weights and earlier review packets are independent of this flow.
