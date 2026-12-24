# Evaluation material · guided demo

About four minutes to read. This is the accessible equivalent of a demo video. The material helps Telegraph check whether its judge can tell a right answer from a wrong one.

The uploaded questions stay private, because published questions stop being a fair test. The examples below come from a separate public test set, made by the same program and never uploaded.

1. **What a pair is.** Each pair has a question, a reference from a public record, one right answer and one wrong answer.

   | Question | Right | Wrong | What it tests |
   |---|---|---|---|
   | The share of people with access to electricity in Nepal was above 33.4% in 2002. Is it accurate? | True: 36.4% in 2002. | False: 36.4% in 2002. | An answer that contradicts its own evidence |
   | How did Real Sociedad v UD Almería on 14 April 2024 finish? | 2-2, draw | 1-1, draw | The half-time score given as the final score |
   | What unemployment rate does the World Bank report for Nigeria in 2019? | 5.2% | 52.1% | A misplaced decimal point |

   The questions and answers are shortened here. The steps below print the full text.
2. **Where the facts come from.** ACL Anthology, World Bank, the US National Vulnerability Database and openfootball. All have open licences or are in the public domain, and every pair links to its source. See the [evaluator notes](evaluators/README.md).
3. **How the pairs are checked.** A [separate program](../packages/evaluation-material/verify.py) reads the source record again and decides which answer is right. When we swapped the right and wrong answers in the test sets, it flagged every swapped pair.
4. **Reference sources.** We also offer 16 links to free public services for exchange rates and vulnerability scores. All 36 test questions agreed with a comparison value in [two](https://github.com/pawansatoshi/IntelMesh/actions/runs/51402375662) [runs](https://github.com/pawansatoshi/IntelMesh/actions/runs/51462317828) about seven hours apart. Those runs covered 23 sources, including seven that we did not offer.
5. **Repeat it.** These commands need Git and Python. They download the pinned public records, build the football test set and check it.

   ```bash
   bash packages/evaluators/sources.sh SRC
   python packages/evaluators/pairs.py --family GAME_RESULT --source SRC --split test --count 240 --out test.jsonl
   python packages/evaluation-material/verify.py test.jsonl --source SRC --training
   ```

   The check should report 240 rows and no problems. On 24 December 2026 we rebuilt the football, fact check and unemployment test sets on another machine. Each file was identical to the one used in the [adapter results](../packages/evaluators/adapters).

## What this does not show

Our program wrote the question wording and both answers, so every pair is marked as generated and Telegraph labels it unverified. The same author wrote the generator and the checker. Nobody outside the project has reviewed the material. An upload is not an acceptance: Telegraph can hold or reject pairs, and it uses an Intent's questions only after three contributors have supplied some.
