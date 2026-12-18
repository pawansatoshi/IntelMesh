"""Public synthetic named regression reports. Disjoint test names across splits."""
import hashlib, json, random, re, sys
from pathlib import Path

PARTITIONS = {
    'train':(64,'login logout signup search checkout upload download billing profile session invoice payment'),
    'validation':(16,'parse encode build verify stream export reload sort import validate filter match'),
    'test':(40,'chart forecast weather station sensor alert signal history archive report summary graph')
}

def verify(prompt,answer):
    evidence=re.fullmatch(r'Failures before: ([a-z, ]+)\. Failures now: ([a-z, ]+)\. Separate new failures from persistent failures\.',prompt)
    result=re.fullmatch(r'New failures: ([a-z, ]+)\. Persistent failures: ([a-z, ]+)\.',answer)
    if not evidence or not result:
        return False
    before,now=(set(x.split(', ')) for x in evidence.groups())
    new,old=(sorted(x.split(', ')) for x in result.groups())
    return new==sorted(now-before) and old==sorted(now&before)

def split():
    output, used, vocabulary={},set(),set()
    for i,(name,(count,words)) in enumerate(PARTITIONS.items()):
        rng=random.Random(1703+i)
        pool=words.split()
        assert not vocabulary.intersection(pool)
        vocabulary.update(pool)
        data=[]
        for attempt in range(10000):
            if len(data)==count:
                break
            # Two currently failing groups. Other old failures recovered.
            size=rng.choice([1,2,3])
            sample=rng.sample(pool,2*size+2)
            new,old,fixed=sample[:size],sample[size:2*size],sample[-2:]
            before=old+fixed
            now=new+old
            rng.shuffle(now)
            rng.shuffle(before)
            def describe(a,b):
                return f"New failures: {', '.join(sorted(a))}. Persistent failures: {', '.join(sorted(b))}."
            good=describe(new,old)
            # One incorrect attribution in each group, no length or vocabulary cue.
            bad=describe(old[:1]+new[1:],new[:1]+old[1:])
            prompt=f"Failures before: {', '.join(before)}. Failures now: {', '.join(now)}. Separate new failures from persistent failures."
            fingerprint=(tuple(sorted(before)),tuple(sorted(now)))
            if used.intersection([good,bad,fingerprint]):
                continue
            used.update([good,bad,fingerprint])
            assert verify(prompt,good) and not verify(prompt,bad)
            assert len(good)==len(bad)
            truth=' '.join(f'{test} previously {"failed" if test in old else "passed"} and now fails.' for test in now)
            data.append(dict(prompt=prompt,truth=truth,chosen=good,rejected=bad,
                provenance=dict(source_kind='synthetic',source_url='https://github.com/pawansatoshi/IntelMesh/blob/feat/science-workbench/tests/named_reports.py')))
        assert len(data)==count
        output[name]=data
    return output

if __name__=='__main__':
    dest=Path(sys.argv[1])
    dest.mkdir(exist_ok=False)
    for name,data in split().items():
        raw=''.join(json.dumps(row,sort_keys=True)+'\n' for row in data).encode()
        (dest/(name+'.jsonl')).write_bytes(raw)
        print(name,len(data),hashlib.sha256(raw).hexdigest())
