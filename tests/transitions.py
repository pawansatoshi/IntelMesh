"""Controlled test transitions for regression judgments. Public synthetic QA only."""
import hashlib
import itertools
import json
import math
from pathlib import Path
import random
import statistics
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]
GROUPS={'train':('spread','trend'),'validation':('budget',),'test':('area','poly')}
COUNTS={'train':48,'validation':24,'test':24}
PROVENANCE='https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/tests/transitions.py'

def sample(tool,rng):
    x=rng.sample(range(-50,51),8)
    y=rng.sample(range(1,60),8)
    return {'trend':dict(x=x,y=y),'spread':dict(values=x),
            'budget':dict(cost=y,value=x,capacity=70),
            'poly':dict(coefficients=x,x=rng.randint(2,9)),
            'area':dict(time=sorted(x),value=y)}[tool]

def oracle(tool,d):
    if tool=='trend':
        return dict(slope=statistics.linear_regression(d['x'],d['y']).slope)
    if tool=='spread':
        return dict(mean=statistics.mean(d['values']))
    if tool=='area':
        return dict(area=sum((b-a)*(u+v)/2 for (a,b),(u,v) in zip(
            itertools.pairwise(d['time']),itertools.pairwise(d['value']))))
    if tool=='poly':
        return dict(value=sum(a*d['x']**k for k,a in enumerate(reversed(d['coefficients']))))
    if tool=='budget':
        items=list(zip(d['cost'],d['value']))
        return dict(maximum=max(sum(v for c,v in group) for n in range(len(items)+1)
            for group in itertools.combinations(items,n) if sum(c for c,v in group)<=d['capacity']))
    raise ValueError(tool)

def execute():
    cases={}
    for tool in itertools.chain.from_iterable(GROUPS.values()):
        rng=random.Random('intelmesh-v8/'+tool)
        for i in range(180 if tool=='budget' else 60):
            d=sample(tool,rng)
            key=tool+'-'+hashlib.sha256(json.dumps(d,sort_keys=True).encode()).hexdigest()[:12]
            assert key not in cases
            cases[key]=dict(id=key,tool=tool,input=d,expected=oracle(tool,d))
    raw=''.join(json.dumps(x)+'\n' for x in cases.values())
    data=subprocess.run(['node',str(ROOT/'tests/transitions.mjs')],input=raw,text=True,
                        capture_output=True,check=True,timeout=30).stdout.splitlines()
    assert len(data)==len(cases)
    for line in data:
        r=json.loads(line)
        original=cases.pop(r['id'])
        shortened={k:v[:-1] if isinstance(v,list) else v for k,v in original['input'].items()}
        for k,expected in [('clean',original['expected']),('altered',oracle(r['tool'],shortened))]:
            assert math.isclose(expected[r['field']],r[k],rel_tol=1e-9,abs_tol=1e-9)
        yield r,original
    assert not cases

def split():
    trials={tool:[] for tool in itertools.chain.from_iterable(GROUPS.values())}
    for r,original in execute():
        if r['changed']:
            trials[r['tool']].append((r,original))
    result={}
    identities=set()
    answers=set()
    for name,tools in GROUPS.items():
        result[name]=[]
        for tool in tools:
            rng=random.Random('assignment-v8/'+tool)
            count=COUNTS[name]
            assert len(trials[tool])>=count,(tool,len(trials[tool]))
            # Balance the binary verdict. Include recovery, stable and persistent cases.
            states=[(True,False)]*(count//2)+[(True,True),(False,True),(False,False)]*(count//6)
            rng.shuffle(states)
            for (old,new),(r,original) in zip(states,trials[tool][:count],strict=True):
                key=r['id']
                assert key not in identities
                identities.add(key)
                first,last=[r['clean' if passed else 'altered'] for passed in (old,new)]
                status=lambda passed:'passed' if passed else 'failed'
                label=old and not new
                prompt=(f"Check {key} ({r['field']}). Expected {r['reference']:.10g}, "
                        f"before {first:.10g}, now {last:.10g}. Did a passing check start failing?")
                truth=f"The baseline {status(old)}. The current run {status(new)}."
                def report(flag):
                    return f"{key} regression_found: {str(flag).lower()}."
                chosen,rejected=report(label),report(not label)
                assert not answers.intersection([chosen,rejected])
                answers.update([chosen,rejected])
                result[name].append(dict(prompt=prompt,truth=truth,chosen=chosen,rejected=rejected,
                    provenance=dict(source_kind='synthetic',source_url=PROVENANCE,case=original,
                        previous=first,current=last,field=r['field'],mutation='drop last array entry')))
        random.Random('order-v8/'+name).shuffle(result[name])
    return result

if __name__=='__main__':
    dest=Path(sys.argv[1])
    dest.mkdir(exist_ok=False)
    for name,data in split().items():
        raw=''.join(json.dumps(row,sort_keys=True)+'\n' for row in data).encode()
        (dest/(name+'.jsonl')).write_bytes(raw)
        print(name,len(data),hashlib.sha256(raw).hexdigest())
