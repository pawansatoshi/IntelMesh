"""Check evidence and paired model outputs, without requiring PyTorch."""
import json, math, re, sys
from collections import Counter
from pathlib import Path
from transitions import split

def inspect():
    sets=split()
    seen=set()
    for part,rows in sets.items():
        types={r['provenance']['case']['tool'] for r in rows}
        assert not types & seen
        seen.update(types)
        labels=Counter()
        for row in rows:
            p=row['provenance']
            case=p['case']
            expected=case['expected'][p['field']]
            tol=1e-9*max(1,abs(expected))
            flags=[abs(p[k]-expected)<=tol for k in ['previous','current']]
            # Recheck what a reviewer sees, including rendered numeric rounding.
            a,b,c=map(float,re.search(r'Expected (.*?), before (.*?), now (.*?)\. Did',row['prompt']).groups())
            assert flags==[abs(x-a)<=1e-9*max(1,abs(a)) for x in (b,c)]
            state={(True,True):'stable',(True,False):'regression',
                   (False,True):'recovery',(False,False):'persistent'}[tuple(flags)]
            labels[state]+=1
            for key,correct in [('chosen',True),('rejected',False)]:
                verdict=(state=='regression')==correct
                assert row[key]==case['id']+' regression_found: '+str(verdict).lower()+'.'
            status=['passed' if flag else 'failed' for flag in flags]
            assert row['truth']==f'The baseline {status[0]}. The current run {status[1]}.'
            row['_state']=state
        assert labels['regression']==len(rows)//2
        assert len(labels)==4
        print(part,dict(labels))
    return sets['test']

def metrics(rows,margins):
    assert len(rows)==len(margins) and all(type(x) in (float,int) and math.isfinite(x) for x in margins)
    groups={}
    errors=Counter()
    loss=0
    for row,m in zip(rows,margins,strict=True):
        name=row['_state']
        for k in [name,row['provenance']['case']['tool']]:
            g=groups.setdefault(k,dict(n=0,wins=0))
            g['n']+=1
            g['wins']+=int(m>0)
        positive=name=='regression'
        errors['tie' if m==0 else ('tp' if m>0 else 'fn') if positive else ('tn' if m>0 else 'fp')]+=1
        # Probability of choosing the correct option under the model's pairwise logit.
        loss+=(0.5-0.5*math.tanh(m/2))**2
    n=len(rows)
    win=sum(x>0 for x in margins)
    rate=win/n
    z=1.95996398454
    center=(rate+z*z/(2*n))/(1+z*z/n)
    half=z*math.sqrt(rate*(1-rate)/n+z*z/(4*n*n))/(1+z*z/n)
    return dict(n=n,wins=win,accuracy=round(rate,4),wilson95=[round(center-half,4),round(center+half,4)],
                brier=round(loss/n,6),groups=groups,counts=dict(errors))

def compare(rows,first,second):
    old=metrics(rows,first)
    new=metrics(rows,second)
    gains=sum(a<=0<b for a,b in zip(first,second,strict=True))
    losses=sum(b<=0<a for a,b in zip(first,second,strict=True))
    total=gains+losses
    p=min(1,2*sum(math.comb(total,i) for i in range(min(gains,losses)+1))/2**total)
    return dict(foundation=old,candidate=new,gains=gains,losses=losses,exact_p=round(p,6))

if __name__=='__main__':
    rows=inspect()
    if len(sys.argv)>1:
        report=json.loads(Path(sys.argv[1]).read_text())
        result=compare(rows,report['base_margins'],report['new_margins'])
        for k,model in [('baseline','foundation'),('candidate','candidate')]:
            assert report[k]['pairwise_accuracy']==result[model]['accuracy']
        print(json.dumps(result,sort_keys=True))
    else:
        zero=[0]*len(rows)
        assert metrics(rows,zero)['brier']==0.25
        check=compare(rows,zero,[1]*len(rows))
        assert check['gains']==48 and check['losses']==0
        assert check['candidate']['counts']=={'tp':24,'tn':24}
        assert compare(rows,zero,zero)['exact_p']==1
        print('PASS rendered evidence, transitions and paired statistics')
