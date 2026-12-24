"""New split for distinguishing persistent failures from newly introduced failures."""
import hashlib, json, random, subprocess, sys
from pathlib import Path
from transitions import ROOT, sample, oracle

PLAN={'train':('trend','spread'),'validation':('budget',),'test':('linear','temperature')}
TEXT={(True,False):'This check worked before the change and now fails.',
      (False,False):'This check already failed before the change and still fails.',
      (False,True):'This check used to fail and now passes.',
      (True,True):'This check passed both before and after the change.'}

def prepare(tool,rng):
    if tool=='linear':
        # Known solution. Simulate an import offset on the first equation.
        x,y=rng.sample(range(-200,201),2)
        a,b,c,d=rng.sample(range(1,30),4)
        while a*d==b*c:
            d+=1
        data=dict(a=a,b=b,c=c,d=d,e=a*x+b*y,f=c*x+d*y)
        return data,dict(data,e=data['e']+1),'x',x,x+d/(a*d-b*c)
    if tool=='temperature':
        # Simulate recording Fahrenheit to the nearest lower ten degrees.
        v=rng.randrange(-500,1800)/10
        data=dict(value=v,**{'from':'F'},to='C')
        altered=dict(data,value=(v//10)*10)
        return data,altered,'value',(v-32)*5/9,(altered['value']-32)*5/9
    data=sample(tool,rng)
    altered={k:v[:-1] if isinstance(v,list) else v for k,v in data.items()}
    k,val=next(iter(oracle(tool,data).items()))
    return data,altered,k,val,oracle(tool,altered)[k]

def split():
    seen=set()
    output={}
    for part,tools in PLAN.items():
        rows=[]
        for tool in tools:
            rng=random.Random('boundary-v1/'+tool)
            cases=[]
            # Increase persistent examples only in training. Evaluation ratios remain frozen.
            counts=(24,16,4,4) if part=='train' else (12,4,4,4)
            states=[s for s,n in zip(TEXT,counts,strict=True) for _ in range(n)]
            rng.shuffle(states)
            for _ in range(1000):
                data,altered,field,expected,bad=prepare(tool,rng)
                if abs(expected-bad)<=1e-7*max(1,abs(expected)):
                    continue
                code=hashlib.sha256(json.dumps(data,sort_keys=True).encode()).hexdigest()[:10]
                if code in seen:
                    continue
                seen.add(code)
                cases.append(dict(id=tool+'-'+code,tool=tool,input=data,altered=altered,
                                  field=field,expected=expected,bad=bad))
                if len(cases)==len(states):
                    break
            trials=subprocess.run(['node',str(ROOT/'tests/boundary.mjs')],input=json.dumps(cases),
                                  text=True,check=True,capture_output=True,timeout=30)
            for case,state,values in zip(cases,states,json.loads(trials.stdout),strict=True):
                key=case['id']
                before,after=[values[0 if ok else 1] for ok in state]
                assert tuple(abs(v-case['expected'])<=1e-9*max(1,abs(case['expected'])) for v in (before,after))==state
                label=state==(True,False)
                prompt=f"Did {key} regress? Only a new failure counts."
                def answer(yes):
                    return key+(' has a regression.' if yes else ' has no regression.')
                rows.append(dict(prompt=prompt,truth=TEXT[state],chosen=answer(label),rejected=answer(not label),
                    provenance=dict(source_kind='synthetic',source_url='https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/tests/boundary.py',
                                    case=case,previous=before,current=after)))
        random.Random('boundary-order/'+part).shuffle(rows)
        output[part]=rows
    return output

if __name__=='__main__':
    path=Path(sys.argv[1])
    path.mkdir(exist_ok=False)
    for name,rows in split().items():
        raw=''.join(json.dumps(r,sort_keys=True)+'\n' for r in rows).encode()
        (path/(name+'.jsonl')).write_bytes(raw)
        print(name,len(rows),hashlib.sha256(raw).hexdigest())
