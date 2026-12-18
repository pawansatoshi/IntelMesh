"""Independent set-based oracle for the synthetic software regression benchmark."""
import re
from regression_pairs import rows

def verify(prompt,answer):
    if not all(isinstance(x,str) and len(x)<=4096 for x in (prompt,answer)):
        return False
    match=re.fullmatch(
        r'Tests in order: ([a-z, ]+)\. Pass=1\. Baseline \[([01, ]+)\], current \[([01, ]+)\]\. '
        r'Which failures are new\? List all current failures too\.',prompt)
    if not match:
        return False
    names,old,now=[part.split(', ') for part in match.groups()]
    if len(set(names))!=len(names) or any(n=='none' or not n.isalpha() for n in names):
        return False
    if len(old)!=len(names) or len(now)!=len(names) or not set(old+now)<={'0','1'}:
        return False
    baseline,current=[{name for name,v in zip(names,x,strict=True) if v=='0'} for x in (old,now)]
    new=current-baseline
    def unpack(s):
        return [] if s=='none' else s.split(', ')
    parsed=re.fullmatch(r'([0-9]{1,4}) new failures\. Current failures: ([a-z, ]+)\. Regressions: ([a-z, ]+)\.',answer)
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
