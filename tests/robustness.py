"""Counterfactual and malformed-input controls on held-out synthetic pairs."""
import re
from splits import split
from score_regression import verify

test=split()['test']
tp=tn=fp=fn=0
for row in test:
    p,chosen,rejected=(row[k] for k in ('prompt','chosen','rejected'))
    def reverse(match):
        return ': '+', '.join(reversed(match[1].split(', ')))+'.'
    reordered=re.sub(r': ([a-z, ]+)\.', reverse, chosen)
    for text in (chosen,reordered):
        if verify(p,text):
            tp+=1
        else:
            fn+=1
    for text in (rejected,'',None,chosen+' Extra claim',re.sub('^[0-9]+','999',chosen)):
        if verify(p,text):
            fp+=1
        else:
            tn+=1
    for bad in (None,p.replace('parse, index','parse, parse'),p.replace('Baseline [','Baseline [9, '),p[:-1]):
        assert not verify(bad,chosen)
print('Structured oracle controls',dict(n=len(test),tp=tp,fp=fp,tn=tn,fn=fn))
assert not fp and not fn
