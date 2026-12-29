"""Print the adapter results table from the saved measurements: python packages/evaluators/adapters/summary.py

"Chance" is how often a random 30-pair draw from our test set shows the two extra correct pairs
that registration asks for. It says nothing about Telegraph's hidden pairs, which we have not seen.
"""
import json
import random
from math import comb
from pathlib import Path

print('| Family | Pairs | Unmodified | Adapter | Fixed | Broken | p | Best trivial rule | Chance |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|')
for folder in sorted(p for p in Path(__file__).parent.iterdir() if p.is_dir()):
    base, tuned = (next(iter(json.loads((folder / f'{x}.json').read_text()).values())) for x in ('foundation', 'adapter'))
    assert base['sha256'] == tuned['sha256']
    pairs = [(a > 0, b > 0) for a, b in zip(base['margins'], tuned['margins'], strict=True)]
    fixed, broken = pairs.count((False, True)), pairs.count((True, False))
    n = fixed + broken
    p = min(1, 2 * sum(comb(n, k) for k in range(min(fixed, broken) + 1)) / 2 ** n) if n else 1
    rng = random.Random(0)
    gate = sum(sum(b - a for a, b in rng.sample(pairs, 30)) >= 2 for _ in range(20000)) / 20000
    print(f"| {folder.name} | {len(pairs)} | {base['correct']} | {tuned['correct']} | {fixed} | {broken} | {p:.2g} | {max(base['baselines'].values()):g} | {gate:.0%} |")
