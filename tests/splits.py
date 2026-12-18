"""Deterministic, public synthetic experiment. Never use as private pool data."""
import hashlib, json, sys
from pathlib import Path
from regression_pairs import rows
from score_regression import verify

def split():
    answers, prompts, kept = set(), set(), []
    for row in rows():
        assert verify(row['prompt'], row['chosen'])
        assert not verify(row['prompt'], row['rejected'])
        choices = {row['chosen'], row['rejected']}
        if answers & choices or row['prompt'] in prompts:
            continue
        prompts.add(row['prompt'])
        answers.update(choices)
        kept.append(row)
    assert len(kept) >= 112
    return {'train':kept[:64], 'validation':kept[64:80], 'test':kept[80:]}

if __name__ == '__main__':
    dest = Path(sys.argv[1])
    dest.mkdir(exist_ok=False)
    for name, data in split().items():
        raw = ''.join(json.dumps(row, sort_keys=True)+'\n' for row in data).encode()
        (dest/(name+'.jsonl')).write_bytes(raw)
        print(name, len(data), hashlib.sha256(raw).hexdigest())
