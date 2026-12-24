"""Counterfactual pairs. Changing only the requested unit or tolerance flips the verdict."""
from collections import Counter
import json
import random
from quality_stress import score_js
from quality_metrics import overlap
from quality_pairs import OPS


def matched():
    rng = random.Random(618)
    for operation, fn in OPS.items():
        for trial in range(12):
            xs = rng.sample(range(-10000,10001),4)
            expected = fn(xs)
            axis = ('unit', 'tolerance', 'missing')[trial % 3]
            value = expected + int(axis != 'unit')
            task = dict(operation=operation, values=xs, tolerance=1, unit='kg')
            result = dict(value=value, unit='kg')
            if axis == 'missing':
                del result['unit']
            prompt = f"Check {value} {result.get('unit','(no unit)')} for {operation} of {xs}."
            better = f"Submission {value} " + ('is incomplete.' if axis == 'missing' else 'succeeds.')
            worse = f"Submission {value} fails."
            for ok in (True, False):
                variant = task.copy()
                if not ok:
                    if axis == 'unit':
                        variant['unit'] = 'm'
                    else:
                        variant['tolerance'] = 0
                score = (5 if axis == 'missing' else 10) if ok else 0
                yield dict(prompt=prompt+f" Require {variant['unit']} with tolerance {variant['tolerance']}.",
                           truth=f"Target {expected} {variant['unit']}. Absolute error {abs(expected-value)}. "
                                 f"Allowed error {variant['tolerance']}.",
                           chosen=better if ok else worse, rejected=worse if ok else better,
                           provenance=dict(source_kind='synthetic', task=variant, result=result, score=score,
                                           axis=axis, source_url='https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/tests/quality_matched.py'))


if __name__ == '__main__':
    rows = list(matched())
    assert len(rows) == 144
    assert Counter(r['chosen'] for r in rows) == Counter(r['rejected'] for r in rows)
    assert sum(map(overlap,rows)) == len(rows)/2
    for first,second in zip(rows[::2],rows[1::2],strict=True):
        a,b = first['provenance'],second['provenance']
        assert first['chosen'] == second['rejected'] and first['rejected'] == second['chosen']
        assert a['result'] == b['result'] and a['score'] > b['score']
        assert sum(a['task'][k] != b['task'][k] for k in a['task']) == 1
    requests = [dict(task=json.dumps(p['task']),result=json.dumps(p['result']))
                for p in (r['provenance'] for r in rows)]
    actual = score_js(requests)
    assert actual == [r['provenance']['score'] for r in rows]
    print('144 matched judgments agree. Word overlap and answer-only baselines score 50%.')
