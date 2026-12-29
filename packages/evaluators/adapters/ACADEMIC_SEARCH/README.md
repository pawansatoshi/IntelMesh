# ACADEMIC_SEARCH judge adapter

A small adapter (`lora-v2`, about 3 MB) for Telegraph's judge model. It helps the judge choose the right scholarly answer over a wrong one, including wrong DOIs, authors and titles. It was registered on Ethereum Sepolia as 2156. Telegraph rejected that registration on 29 December 2026 without scoring it, because our scoring server was off.

| File | What it holds |
|---|---|
| [ACADEMIC_SEARCH.safetensors](ACADEMIC_SEARCH.safetensors) | The adapter |
| [adapter.json](adapter.json) | The adapter's results on our own held-out pairs |
| [foundation.json](foundation.json) | The unmodified judge on the same pairs |
| [hallmark.json](hallmark.json) | Both on HALLMARK, a public set of citation errors by other authors |
| [package.json](package.json) | File hashes, and how Telegraph's builder packaged the file |
| [training.json](training.json) | The training run: base model, data and settings |

Results, limits and steps to reproduce: [docs/evaluators](../../../../docs/evaluators/README.md). Guided demo: [DEMO-ADAPTER.md](../../../../docs/DEMO-ADAPTER.md).
