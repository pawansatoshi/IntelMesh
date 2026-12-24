"""Build narrow regression references from frozen, explicitly selected workflow steps."""
import argparse
import json
from pathlib import Path

DOCS=Path(__file__).resolve().parents[2]/'docs'
RESULTS={'success','failure'}

def assess(before,after,checks):
    if not checks or len(set(checks))!=len(checks) or any(not isinstance(x,str) or not x.strip() for x in checks):
        raise ValueError('Supply distinct, nonempty step names')
    missing=[]
    failures=[]
    for name in checks:
        states=[[v for k,v in run['steps'] if k==name] for run in (before,after)]
        if any(len(s)!=1 or s[0] not in RESULTS for s in states):
            missing.append(name)
        elif states==[['success'],['failure']]:
            failures.append(name)
    record={'runs':[before['id'],after['id']],'selected':checks,'unresolved':missing}
    if missing:
        # The scored boolean is unknown. Do not fabricate a negative label.
        return dict(record,status='inconclusive',known_regressions=failures,answer=None)
    answer=dict(regression_found=bool(failures),verdict='fail' if failures else 'pass',
                failing_tests=failures,summary=f'{len(failures)} of {len(checks)} selected steps changed from success to failure.')
    return dict(record,status='comparable',answer=answer)

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('before',type=int)
    cli.add_argument('after',type=int)
    cli.add_argument('checks',nargs='+')
    args=cli.parse_args()
    runs={r['id']:r for r in json.loads((DOCS/'ci-history.json').read_text())}
    if args.before not in runs or args.after not in runs:
        cli.error('Use recorded workflow run IDs only')
    a,b=runs[args.before],runs[args.after]
    if a['finished']>=b['finished']:
        cli.error('Supply an earlier reference run')
    print(json.dumps(assess(a,b,args.checks),indent=2))
