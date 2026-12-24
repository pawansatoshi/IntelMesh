"""Independent status checks and baseline/candidate measurements for the fresh holdout."""
import json,sys
from collections import Counter
from pathlib import Path
from transition_metrics import compare
from boundary import split

def audit():
    groups=split()
    inputs=set()
    for name,rows in groups.items():
        counts=Counter()
        for r in rows:
            p=r['provenance']
            c=p['case']
            key=json.dumps(c['input'],sort_keys=True)
            assert key not in inputs
            inputs.add(key)
            target=c['expected']
            threshold=max(1,abs(target))*1e-9
            failures={i for i,v in enumerate([p['previous'],p['current']]) if abs(v-target)>threshold}
            state={(): 'stable',(0,):'recovery',(1,):'regression',(0,1):'persistent'}[tuple(sorted(failures))]
            r['_state']=state
            counts[state]+=1
            for k in ('chosen','rejected'):
                assert (r[k].endswith(' has a regression.'))==((state=='regression')==(k=='chosen'))
            if c['tool']=='linear':
                d=c['input']
                y=(d['f']-d['c']*target)/d['d']
                assert d['a']*target+d['b']*y==d['e']
            if c['tool']=='temperature':
                assert abs(target*1.8+32-c['input']['value'])<1e-8
        expected_counts={
            'train':dict(regression=48,persistent=32,stable=8,recovery=8),
            'validation':dict(regression=12,persistent=4,stable=4,recovery=4),
            'test':dict(regression=24,persistent=8,stable=8,recovery=8)
        }
        assert counts==expected_counts[name]
        print(name,dict(counts))
    return groups['test']

if __name__=='__main__':
    rows=audit()
    if len(sys.argv)>1:
        report=json.loads(Path(sys.argv[1]).read_text())
        result=compare(rows,report['base_margins'],report['new_margins'])
        for k,model in [('baseline','foundation'),('candidate','candidate')]:
            assert report[k]['pairwise_accuracy']==result[model]['accuracy']
        print(json.dumps(result,sort_keys=True))
