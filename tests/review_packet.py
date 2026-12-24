from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from review_queue import build,compare
packet,key=build()
assert len(key)==len(packet)==39
assert all(set(row)=={'id','prompt','A','B','preference','reason'} for row in packet)
def invalid(rows):
    try:
        compare(rows,key)
    except ValueError:
        return
    raise AssertionError('Accepted malformed review')
invalid(packet)
mock=[dict(r,preference='abstain',reason='synthetic control') for r in packet]
assert compare(mock,key)['abstain']==39
invalid(mock[:-1])
invalid(mock+[mock[0]])
invalid([dict(mock[0],A='changed')]+mock[1:])
invalid([dict(mock[0],reason='')]+mock[1:])
print('PASS review packet isolation, incomplete, altered and duplicate controls')
named,named_key=build('named')
assert len(named)==len(named_key)==40
assert not set(key).intersection(named_key)
print('PASS named corpus review packet')
