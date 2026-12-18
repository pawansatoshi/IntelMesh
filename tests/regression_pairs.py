"""Generate public synthetic software-test exercises, unsuitable for submission."""
import json, random
from itertools import product

def rows():
    rng = random.Random(698)
    states = list(product([0,1], repeat=10))
    tests = ['parse', 'index', 'filter', 'export', 'reload','cache','merge','sort','validate','save']
    seen = set()
    while len(seen)<120:
        before = rng.choice(states)
        after = rng.choice(states)
        while not any(before):
            before = rng.choice(states)
        if (before,after) in seen:
            continue
        seen.add((before,after))
        changed = [j for j in range(10) if before[j] and not after[j]]
        # A plausible mistake is reading one passing baseline check's new status backwards.
        j = rng.choice([k for k in range(10) if before[k]])
        wrong = list(after)
        wrong[j] = 1 - wrong[j]
        def describe(flags):
            return ', '.join(name for name, flag in zip(tests, flags) if not flag) or 'none'
        def answer(flags):
            failed = [name for name, old, new in zip(tests,before,flags) if old and not new]
            return f"{len(failed)} new failures. Current failures: {describe(flags)}. Regressions: {', '.join(failed) or 'none'}."
        yield dict(prompt=f"Tests in order: {', '.join(tests)}. Pass=1. Baseline {list(before)}, current {list(after)}. Which failures are new? List all current failures too.",
                   truth=f"Newly failing indices (zero-based): {changed}. Current failing indices: {[k for k,v in enumerate(after) if not v]}.",
                   chosen=answer(after), rejected=answer(wrong),
                   provenance=dict(source_kind='synthetic',source_url='https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/tests/regression_pairs.py'))

if __name__=='__main__':
    for row in rows():
        print(json.dumps(row))
