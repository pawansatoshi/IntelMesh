"""Frozen complete transition grid and separate real workflow history."""
import hashlib, itertools, json, sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'packages/evaluators'))
from trace import rank

def encode(x):
    return json.dumps(x,separators=(',',':'))

def make(names,states,key):
    # Independent truth by set difference, using failed checks at each time.
    before,after=[{name for name,s in zip(names,states,strict=True) if s[i]=='fail'} for i in (0,1)]
    def flags(errors):
        return {k:'fail' if k in errors else 'pass' for k in names}
    def answer(new):
        return encode(dict(regression_found=bool(new),verdict='fail' if new else 'pass',failing_tests=sorted(new)))
    new=after-before
    # In half the positive multi-check reports swap one attribution, keeping verdict unchanged.
    if new and len(names)>1 and len(new)<len(names) and key%2:
        wrong=(new-{min(new)})|{min(set(names)-new)}
    else:
        wrong=set() if new else {names[key%len(names)]}
    return dict(prompt=f'Which report lists exactly the passing checks that started failing? Only these count as regressions.',
                truth=encode(dict(before=flags(before),after=flags(after))),
                chosen=answer(new),rejected=answer(wrong))

def groups():
    grid=[make(['parse','render','save'],states,i) for i,states in enumerate(
        itertools.product(list(itertools.product(['pass','fail'],repeat=2)),repeat=3))]
    history=json.loads((ROOT/'docs/verify-runs.json').read_text())
    assert len(history)==34 and len(set(r['id'] for r in history))==34
    status={'success':'pass','failure':'fail'}
    real=[]
    for a,b in itertools.pairwise(history):
        assert a['id']<b['id']
        row=make(['verify'],[(status[a['conclusion']],status[b['conclusion']])],b['id'])
        row['prompt']=f"Compare workflow runs {a['id']} and {b['id']}. "+row['prompt']
        real.append(row)
    return {'grid':grid,'history':real}

def fingerprint(rows):
    return hashlib.sha256(encode(rows).encode()).hexdigest()

if __name__=='__main__':
    for name,rows in groups().items():
        assert len({r['truth'] for r in rows})== (64 if name=='grid' else 4)
        for r in rows:
            a,b=r['chosen'],r['rejected']
            assert rank(r['truth'],[a,b])==0 and rank(r['truth'],[b,a])==1
            for pair in ([a,a],[b,b],[a,'{'],[a,b.replace('true','1').replace('false','0')]):
                assert rank(r['truth'],pair) is None
            for record in ('{}',None,'{"before":{},"before":{},"after":{}}',
                '{"before":{"x":"pass"},"after":{"x":"skipped"}}',
                '{"before":{"x":"pass"},"after":{"y":"fail"}}'):
                assert rank(record,[a,b]) is None
        print(name,len(rows),fingerprint(rows))
