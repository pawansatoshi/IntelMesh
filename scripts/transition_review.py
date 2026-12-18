"""Generate an offline randomized report or check exported decisions against source."""
import argparse, json, secrets, sys
from pathlib import Path
from review_queue import compare, digest
from transitions import split
from boundary import split as boundary
from functools import lru_cache

@lru_cache(maxsize=1)
def samples():
    return split()['test']+boundary()['test']

def packet():
    cards=[]
    for row in samples():
        source=row['provenance']
        answers=[row['chosen'],row['rejected']]
        secrets.SystemRandom().shuffle(answers)
        card=dict(prompt=row['prompt'],A=answers[0],B=answers[1])
        field=source.get('field') or source['case']['field']
        expected=source['case']['expected']
        if isinstance(expected,dict):
            expected=expected[field]
        cards.append(dict(**card,id=digest(card),field=field,name=source['case']['id'],
            values=[expected,source['previous'],source['current']],
            preference=None,reason=''))
    secrets.SystemRandom().shuffle(cards)
    return cards

def check(rows):
    original={r['prompt']:r for r in samples()}
    key={}
    if len(rows)!=len(original):
        raise ValueError('Wrong case count')
    seen=set()
    for r in rows:
        item=original[r['prompt']]
        if r['prompt'] in seen or sorted([item['chosen'],item['rejected']])!=sorted([r['A'],r['B']]):
            raise ValueError('Repeated question or changed options')
        seen.add(r['prompt'])
        key[r['id']]={'correct':'A' if r['A']==item['chosen'] else 'B'}
    return compare(rows,key)

def build(path):
    source=Path(__file__).with_name('review.html').read_text()
    with path.open('x') as f:
        f.write(source.replace('__DATA__',json.dumps(packet()).replace('<',r'\u003c')))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('path',type=Path)
    p.add_argument('--check',action='store_true')
    a=p.parse_args()
    if a.check:
        print(json.dumps(check(json.loads(a.path.read_text()))))
    else:
        build(a.path)
