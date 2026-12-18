"""Independent set-based oracle for the synthetic software regression benchmark."""
import re
from regression_pairs import rows

def verify(prompt,answer):
    names=prompt.split(': ',1)[1].split('.')[0].split(', ')
    flags=re.findall(r'\[([01, ]+)\]',prompt)
    assert len(flags)==2
    baseline,current=[{name for name,v in zip(names,x.split(', '),strict=True) if v=='0'} for x in flags]
    new=current-baseline
    def unpack(s):
        return [] if s=='none' else s.split(', ')
    parsed=re.fullmatch(r'(\d+) new failures\. Current failures: ([a-z, ]+)\. Regressions: ([a-z, ]+)\.',answer)
    if not parsed:
        return False
    n,failures,changed=parsed.groups()
    return (int(n)==len(new) and sorted(unpack(failures))==sorted(current)
            and sorted(unpack(changed))==sorted(new))

if __name__=="__main__":
    seen=set()
    baseline=0
    for row in rows():
        p=row['prompt']
        assert p not in seen
        seen.add(p)
        assert verify(p,row['chosen'])
        assert not verify(p,row['rejected'])
        baseline+=1 if len(row['chosen'])>len(row['rejected']) else 0.5 if len(row['chosen'])==len(row['rejected']) else 0
    print('Synthetic regression pairs',len(seen),'correct, longer-answer baseline',baseline,'with half-credit ties')
