import json, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'packages/evaluators'))
from ci_report import assess, DOCS

schema=json.loads((DOCS/'regression-contract.json').read_text())['answer']['fields']
runs={r['id']:r for r in json.loads((DOCS/'ci-history.json').read_text())}
ui='Run node server.mjs &'
market='Independent market observations and discovery'
preview='Synthetic-only preview'
base,delay,broken,fixed,rerun=[runs[i] for i in (50340368902,50340597520,50340915401,50341144848,50342153099)]
for a,b,checks,expected in [
    (base,broken,[ui],[ui]),(broken,fixed,[ui],[]),(delay,broken,[market],[]),
    (fixed,rerun,[preview,ui],[]),(base,delay,[market],None),
    (delay,broken,[ui],None),(base,broken,[ui,preview],None),
    (base,broken,['unrecorded'],None),(base,broken,['Run actions/upload-artifact@v4'],None)
]:
    r=assess(a,b,checks)
    v=r['answer']
    if expected is None:
        assert v is None and r['status']=='inconclusive'
        if len(checks)>1:assert r['known_regressions']==[ui]
    else:
        assert v['failing_tests']==expected
        assert v['regression_found'] is bool(expected)
        assert v['verdict']==('fail' if expected else 'pass')
        assert v['verdict'] in next(f['allowed'] for f in schema if f['name']=='verdict')
        assert set(v)=={f['name'] for f in schema}
print('PASS four CI comparisons and five incomplete/ambiguous controls')
