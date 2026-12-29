# Entry for adapter #2156

This entry is already saved, and it stays. Telegraph rejected the registration on 29 December 2026 because our scoring server was off, so the saved text has to say so. Open [My submissions](https://anjoman.ai/dashboard/submit), press **Edit** on the adapter entry, compare each box and replace what differs. Then press **Save changes**.

## Project name

```text
IntelMesh ACADEMIC_SEARCH judge adapter
```

## GitHub repository

```text
https://github.com/pawansatoshi/IntelMesh/tree/main/packages/evaluators/adapters/ACADEMIC_SEARCH
```

## Working links and reviewer access

```text
https://github.com/pawansatoshi/IntelMesh/blob/6e19cb32ebe782e140ef2ef4e42263c1fed47916/packages/evaluators/adapters/ACADEMIC_SEARCH/ACADEMIC_SEARCH.safetensors
```

## Demo (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/DEMO-ADAPTER.md
```

## Missions

Tick: Science & Engineering.

## Intent

```text
ACADEMIC_SEARCH (family). It judges answers to ACADEMIC_SEARCH_GENERAL.
```

## Adapter version

```text
Registration 2156 on Ethereum Sepolia, registered 26 December 2026, 15:04 UTC, rejected 29 December 2026, 19:16 UTC (see Status in the test evidence). File at commit 6e19cb32ebe782e140ef2ef4e42263c1fed47916.
keccak256 0x6a2be4dadba8e0afd271e4eb695bba5e4d3e266cb52eb50db980f29102583b07
SHA-256 e4d752dfbbdc73518d33f491dc9ebb45f60e41432036b825e8d45e743041bd64
Format lora-v2, about 3 MB, for minicheck-deberta-v3-large.
One evaluation capability: choosing the right scholarly answer over a wrong one, including wrong DOIs, authors and titles.
```

## Tests and baseline

```text
Outside data: HALLMARK, a public set of citation errors by other authors. On 889 pairs the unmodified judge got 744 right and the adapter 859. It fixed 115 and broke none. Counting words shared with the reference got 835.5, so a simple rule also does well there. We chose the layout and ran the test: https://github.com/pawansatoshi/IntelMesh/actions/runs/51551119839
Our own held-out pairs: unmodified judge 151 of 240, adapter 240. Choosing the shorter answer gets 148.5, and shared words 155. Our program wrote these pairs.
Server check: one batch of 30 texts was scored through the public address on 26 December, with 15 of 15 made-up pairs in the right order: https://github.com/pawansatoshi/IntelMesh/blob/main/docs/evaluators/LIVE-ACADEMIC-SMOKE-2026-12-26.md
Not compared with the adapter now live for this family.
```

## MCP usage evidence

```text
On 23 December 2026 we asked Telegraph an ACADEMIC_SEARCH_GENERAL question through the official MCP server 2.4.4 on the testnet (Ethereum Sepolia). A PubMed Miner returned five papers. Our check marked the answer wrong, because it gave PubMed links where DOIs belong. Wrong identifiers are one of the error types in the adapter's test. Receipt 0xb7ec0d135788533d9c896a9c020a70a37056ee615a06c778deae351b04fde07c. The answer came from another provider's Miner, and the network sent no completion status. Record: https://github.com/pawansatoshi/IntelMesh/blob/main/docs/telegraph/PAID-RUN.md
```

## How to run it

```text
Follow https://github.com/pawansatoshi/IntelMesh/blob/main/docs/evaluators/README.md. Every source and tool version is pinned in https://github.com/pawansatoshi/IntelMesh/blob/main/.github/workflows/adapters.yml
The official builder packaged the file and the official engine scored it twice with identical results. The builder's built-in catalogue does not know ACADEMIC_SEARCH, so we load Telegraph's published Intent classes through the kit's own hook. An unmodified builder rejects this family.
Cost: the file is free to use, and we did not pay for training. The scoring server is a free GitHub codespace. It is not always on, and answers 503 while it is off. That is why the registration was rejected.
```

## Reproduction and test evidence

```text
Input and result: each pair has a question about a real paper, a reference, one right and one wrong answer. The judge must score the right one higher. Test papers, conference editions and question wording do not appear in training. The ACL conference series appears in both.
Integrity: the test includes wrong answers that copy the reference, long wrong answers against short right ones, and changed DOIs, authors and titles. A separate checker reads the source records again. File hashes are published.
Status: rejected by Telegraph on 29 December 2026, 19:16 UTC, before any scoring. Its record says "gave up after 3 failed evaluation attempts: remote executor unreachable" (status 503). Our scoring server was off at all three calls. That was our mistake. The adapter is not live, has no network score, and we claim no result on the network. The file, the tests and the steps to repeat them are unchanged.
Engine: the full tests ran in PyTorch. On Telegraph's scoring engine of 28 December 2026 we ran one 30-text batch for this adapter, with 14 of 15 pairs in the right order: https://github.com/pawansatoshi/IntelMesh/actions/runs/52461204122
Failures and limits: it misses 16 of 76 invented DOIs in HALLMARK. Papers cover computational linguistics only. None of this shows accuracy on real Miner answers. Nobody outside the project has reviewed it.
Licences: Telegraph's adapter kit (MIT) and its MiniCheck foundation model. Paper records from ACL Anthology (CC BY 4.0).
```

## Short public summary

```text
A small adapter for Telegraph's judge model. The unmodified judge often prefers a wrong answer that is long or copies the reference, even when the DOI is wrong. On a public set of citation errors by other authors, the adapter chose the right answer in 859 of 889 pairs and the unmodified judge in 744.
```
