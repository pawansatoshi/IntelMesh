"""Verify comparison summaries from frozen foundation reward margins."""
import json
import math
import subprocess
import sys
from pathlib import Path
from trace_cases import groups, fingerprint, rank, ROOT

def classify(rows,margins):
    counts={'tp':0,'tn':0,'fp':0,'fn':0,'tie':0}
    for row,m in zip(rows,margins,strict=True):
        label=json.loads(row['chosen'])['regression_found']
        alt=json.loads(row['rejected'])['regression_found']
        if m==0:
            counts['tie']+=1
            continue
        selected=label if m>0 else alt
        counts[{(True,True):'tp',(False,False):'tn',(False,True):'fp',(True,False):'fn'}[label,selected]]+=1
    return counts

def replay(data):
    cases=groups()
    assert set(data)==set(cases)
    for name,rows in cases.items():
        result=data[name]
        assert result['digest']==fingerprint(rows) and result['n']==len(rows)
        margins=result['margins']
        assert len(rows)==len(margins) and all(type(m) in (float,int) and math.isfinite(m) for m in margins)
        assert result['foundation_wins']==sum(m>0 for m in margins)
        wins=[]
        for i,r in enumerate(rows):
            choices=[r['chosen'],r['rejected']]
            if i%2:
                choices.reverse()
            wins.append(rank(r['truth'],choices)==i%2)
        assert result['local_wins']==sum(wins)
        # Report full-report wins separately from Boolean correctness.
        print(name,'full reports',sum(wins),'vs',sum(m>0 for m in margins),'of',len(rows))
        print('foundation Boolean',classify(rows,margins))
        print('foundation wrong list with correct verdict',sum(m<0 and json.loads(r['chosen'])['regression_found']==json.loads(r['rejected'])['regression_found'] for r,m in zip(rows,margins)))
        print('local gains',sum(a and m<=0 for a,m in zip(wins,margins)),
              'losses',sum(not a and m>0 for a,m in zip(wins,margins)))

def cli(record):
    p=subprocess.run([sys.executable,str(ROOT/'packages/evaluators/trace.py')],
                     input=record,text=True,check=True,capture_output=True,timeout=5)
    return json.loads(p.stdout)['index']

if __name__=='__main__':
    first=groups()['grid'][0]
    demo=dict(reference=json.loads(first['truth']),options=[json.loads(first['rejected']),json.loads(first['chosen'])])
    assert cli(json.dumps(demo))==1
    assert cli(json.dumps(dict(demo,chosen=1))) is None
    assert cli('{"reference":{},"reference":{},"options":[]}') is None
    assert cli('x'*25000) is None
    if len(sys.argv)>1:
        replay(json.loads(Path(sys.argv[1]).read_text())['results'])
