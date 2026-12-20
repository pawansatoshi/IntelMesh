"""Check non-template inputs with exact rational arithmetic at tolerance boundaries."""
import json
import random
import subprocess
from fractions import Fraction
from quality_pairs import OPS


def trials():
    rng = random.Random(20261220)
    for name, fn in OPS.items():
        for size in [1, 2, 3, 7, 16, 37, 128, 511, 512]:
            values = rng.choices(range(-1000000, 1000001), k=size)
            target = fn(list(map(Fraction, values)))
            for radius in (0, 1, 250000):
                task = dict(operation=name, values=values, unit='kg', tolerance=radius/10**6)
                for sign in (-1, 1):
                    for shift in (-1, 0, 1):
                        scaled = round(target*10**6) + sign*(radius+shift)
                        ok = abs(target*10**6-scaled) <= radius
                        yield dict(task=json.dumps(task),
                                   result=json.dumps(dict(unit='kg', value=scaled/10**6))), 10 if ok else 0


def score_js(cases):
    code = """
      import {readFileSync} from 'node:fs'
      import {quality} from './quality.mjs'
      const cases = JSON.parse(readFileSync(0,'utf8'))
      console.log(JSON.stringify(cases.map(c=>quality(c).score)))
    """
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',code],
                                               input=json.dumps(cases), text=True, timeout=30))


if __name__ == '__main__':
    cases, expected = zip(*trials())
    actual = score_js(cases)
    for i, (a, b) in enumerate(zip(actual, expected, strict=True)):
        if a != b:
            raise AssertionError((i, a, b))
    print(len(actual), 'boundary trials agree with Fraction')
