# Academic search adapter · guided demo

About four minutes to read. This is the accessible equivalent of a demo video. The adapter helps Telegraph judge answers to academic search questions. It is not running on a server and is not registered with Telegraph.

1. **The problem.** Telegraph's unmodified judge often prefers a wrong answer that is long or copies the reference. In our test it got 0 of 40 pairs right where the correct answer was short, and 0 of 45 where the wrong answer copied the reference but changed the DOI.
2. **The test.** Each of the 240 pairs has a question about a real paper, a reference, one right answer and one wrong answer. The judge must score the right one higher. The papers, conference editions and question wording do not appear in training. Training uses ACL 2023, EMNLP 2023 and EMNLP 2024, and the test uses ACL 2024 and ACL 2025, so the ACL series is in both. The [generator](../packages/evaluators/pairs.py) and the [checker](../packages/evaluation-material/verify.py), which reads the source records again, are public.
3. **The result.** Both models scored the same file of pairs. The unmodified judge got 151 of 240, and the adapter got 240 of 240. See the raw scores for the [judge](../packages/evaluators/adapters/ACADEMIC_SEARCH/foundation.json) and the [adapter](../packages/evaluators/adapters/ACADEMIC_SEARCH/adapter.json).

   | Type of wrong answer | Unmodified judge | Adapter |
   |---|---:|---:|
   | Copies the reference, wrong DOI | 0/45 | 45/45 |
   | Long and wrong, against a short right answer | 0/40 | 40/40 |
   | Wrong DOI | 32/35 | 35/35 |
   | Wrong author | 24/25 | 25/25 |
   | Different paper | 32/32 | 32/32 |
   | Short and wrong | 38/38 | 38/38 |
   | Wrong title | 25/25 | 25/25 |

4. **It is more than a length rule.** Always choosing the shorter answer gets 148.5 of 240. Choosing the answer that shares most words with the reference gets 155.
5. **It loads in Telegraph's engine.** The official builder packaged the [adapter file](../packages/evaluators/adapters/ACADEMIC_SEARCH/ACADEMIC_SEARCH.safetensors), and the official engine scored it twice with identical results. The [package record](../packages/evaluators/adapters/ACADEMIC_SEARCH/package.json) has the hashes. **One change is needed to repeat this step.** The builder's built-in catalogue does not know ACADEMIC_SEARCH, so an unmodified builder rejects it. We load Telegraph's published Intent classes through the kit's own hook, in [network_classes.go](../packages/evaluators/network_classes.go). The rest of the builder and the engine are unchanged.
6. **Repeat it.** Run `python packages/evaluators/adapters/summary.py` to rebuild the results table from the raw scores. The [workflow](../.github/workflows/adapters.yml) shows every training and test step with pinned versions. The [original run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51461839532) is marked failed because its last step, saving files to the repository, failed. The training and test job for this adapter passed.

## What this does not show

The same program wrote the training and test answers. A perfect score shows that the adapter learned these types of error, not that it is equally accurate on real Miner answers. We have no real academic search answers in the test. The papers cover computational linguistics only. Nobody outside the project has reviewed it.
