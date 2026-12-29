# EVENT_OUTCOME_RESOLUTION judge adapter

A small adapter (`lora-v2`, about 3 MB) for Telegraph's judge model. It is trained for one thing: choosing the right outcome of a named event over a wrong one, including guesses, facts of another event, false support and events that are still open.

| Test | Pairs | Simple word count right | Unmodified judge right | Adapter right |
|---|---:|---:|---:|---:|
| Settled events | 300 | 274.5 | 280 | 299 |
| Second set of events | 400 | 370 | 373 | 400 |
| Answers by other systems, judged by people | 211 | 205.5 | 170 | 179 |

The simple word count picks the answer that shares more words with the reference. A tie counts as half.

We ran every test ourselves, in PyTorch: [training run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51605631797). On Telegraph's scoring engine of 28 December 2026 we ran one batch of 30 texts, with 15 of 15 pairs in the right order: [run](https://github.com/pawansatoshi/IntelMesh/actions/runs/52461204122).

## Where it is weak

The unmodified judge is already right on 93% of the events our program wrote, so the room for improvement was small. The one test whose answers people judged shows a small gain only, and there a simple count of shared words does better than both (205.5 of 211). None of this shows accuracy on real Miner answers. Nobody outside the project has reviewed it.

## Data

Facts come from international football results (CC0 1.0), NBA games by FiveThirtyEight (CC BY 4.0) and World Bank indicators (CC BY 4.0). Our program wrote the conditions and both answers. An event is in one split only, and test wording does not appear in training. One half of the Answer Equivalence dataset (Apache 2.0) was also used in training, and the test judged by people uses the other half.

## Files

| File | What it holds |
|---|---|
| [EVENT_OUTCOME_RESOLUTION.safetensors](EVENT_OUTCOME_RESOLUTION.safetensors) | The adapter |
| [adapter.json](adapter.json) | The adapter's results, by type of error |
| [foundation.json](foundation.json) | The unmodified judge on the same pairs |
| [package.json](package.json) | File hashes, and how Telegraph's builder packaged the file |
| [training.json](training.json) | The training run: base model, data and settings |

Method, all results and steps to reproduce: [docs/evaluators](../../../../docs/evaluators/README.md).
