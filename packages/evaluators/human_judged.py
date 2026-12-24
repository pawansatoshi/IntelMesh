"""Pairs whose right and wrong answers were written by other systems and judged by people, to test an adapter on answers we did not write.

    git clone https://github.com/google-research-datasets/answer-equivalence-dataset ae    # Apache 2.0, pinned in the workflow
    python packages/evaluators/human_judged.py ae test out.jsonl    # or: ae train out.jsonl

The Answer Equivalence dataset (Bulian et al., arXiv 2202.07654) holds answers to SQuAD questions with human ratings of whether each
means the same as the reference. We take questions with one answer that every rater accepted and one that every rater refused. The
topic is general reading, not market settlement, so this shows whether general judging got better or worse. We only paired the rows. Half the questions are
for training and half for the test. The dataset's own train file has only one answer per question, so it makes no pairs.
"""
import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path


def build(root, split):
    seen = defaultdict(lambda: defaultdict(set))
    for name in ('ae_dev', 'ae_test'):
        for line in (Path(root) / f'v1/{name}.jsonl').read_text().splitlines():
            r = json.loads(line)
            seen[r['question'], r['reference']][r['candidate']].add(r['label'])
    rows, used = [], set()
    for (q, truth), answers in sorted(seen.items()):
        # no answer text is used twice
        right = sorted(a for a, s in answers.items() if s == {'equivalent'} and a.lower() != truth.lower() and a not in used)
        wrong = sorted(a for a, s in answers.items() if s == {'not equivalent'} and a not in used)
        half = 'train' if int(hashlib.sha256(q.encode()).hexdigest(), 16) % 2 else 'test'
        if right and wrong and len(q) >= 16 and half == split:
            used |= {right[0], wrong[0]}
            rows.append(dict(intent_id='EVENT_OUTCOME_RESOLUTION_GENERAL', prompt=q, truth=truth, chosen=right[0], rejected=wrong[0], _kind='human_judged', _key=q))
    return rows


if __name__ == '__main__':
    rows = build(sys.argv[1], sys.argv[2])
    Path(sys.argv[3]).write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in rows))
    print(len(rows), 'pairs')
