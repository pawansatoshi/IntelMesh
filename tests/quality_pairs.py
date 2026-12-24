"""Synthetic numerical task judgments. Each split holds out entire operations."""
import hashlib
import json
import random
import statistics
import sys
from fractions import Fraction
from pathlib import Path

PLAN = {'train': (('mean', 'sum', 'median'), 24),
        'validation': (('minimum',), 18), 'test': (('maximum', 'range'), 24)}
OPS = {'mean': statistics.mean, 'sum': sum, 'median': statistics.median,
       'minimum': min, 'maximum': max, 'range': lambda xs: max(xs)-min(xs)}
LABELS = [('satisfies', 10, 'meets all requirements'),
          ('partially_satisfies', 5, 'is missing the required unit'),
          ('fails', 0, 'violates the value or unit requirement')]


def pairs():
    seen = set()
    for part, (ops, count) in PLAN.items():
        rows = []
        for op in ops:
            rng = random.Random('quality-v1/'+op)
            for i in range(count):
                values = rng.sample(range(1, 90000), 4)
                expected = OPS[op](list(map(Fraction, values)))
                unit = rng.choice(['kg', 'm', 's'])
                task = dict(operation=op, values=values, unit=unit, tolerance=1)
                result = dict(value=float(expected + (i//3 % 2)), unit=unit)
                state = i % 3
                if state == 1:
                    del result['unit']
                if state == 2:
                    if i//3 % 2:
                        result['unit'] = {'kg':'m', 'm':'s', 's':'kg'}[unit]
                    else:
                        result['value'] += 2
                label = LABELS[state]
                other = LABELS[(state+1+i//3 % 2) % 3]
                value = f"{result['value']:.12g} {result.get('unit', '')}".strip()
                def response(item):
                    return f"The answer {value} {item[2]}."
                prompt = (f"Judge the {op} of {values} in {unit}, absolute tolerance 1. "
                          f"Reported answer: {value}.")
                findings = ['Correct quantity and matching measurement.',
                            'Correct magnitude but measurement unspecified.',
                            'Incorrect measurement or unacceptable error.']
                truth = f"Expected {float(expected)} {unit}. {findings[state]}"
                assert tuple(values) not in seen
                seen.add(tuple(values))
                rows.append(dict(prompt=prompt, truth=truth, chosen=response(label),
                                 rejected=response(other), provenance=dict(
                                     source_kind='synthetic',
                                     source_url='https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/tests/quality_pairs.py',
                                     task=task, result=result, expected=float(expected),
                                     verdict=label[0], score=label[1])))
        random.Random('quality-v1/'+part).shuffle(rows)
        yield part, rows


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    folder.mkdir()
    for part, rows in pairs():
        raw = ''.join(json.dumps(r, sort_keys=True)+'\n' for r in rows).encode()
        (folder/(part+'.jsonl')).write_bytes(raw)
        print(part, len(rows), hashlib.sha256(raw).hexdigest())
