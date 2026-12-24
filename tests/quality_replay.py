"""Recompute both individual and paired scores from frozen model margins."""
from collections import defaultdict
import hashlib
import json
import math
from pathlib import Path
import sys
from quality_matched import matched


def replay(evidence):
    rows = list(matched())
    raw = ''.join(json.dumps(row,sort_keys=True)+'\n' for row in rows).encode()
    assert hashlib.sha256(raw).hexdigest() == evidence['sha256']
    assert 0 <= evidence['restore_max_error'] < 0.001
    for model, field in [('baseline','base_margins'),('candidate','new_margins')]:
        margins = evidence[field]
        assert len(margins) == len(rows) == 144 and all(map(math.isfinite,margins))
        groups = defaultdict(list)
        for index in range(0,len(rows),2):
            wins = sum(m > 0 for m in margins[index:index+2])
            groups[rows[index]['provenance']['axis']].append(wins)
            groups['total'].append(wins)
        for axis, wins in groups.items():
            print(model, axis, sum(wins), '/', len(wins)*2, 'both correct', wins.count(2), '/', len(wins))
        assert round(sum(groups['total'])/len(rows),4) == evidence[model]['pairwise_accuracy']
    signs = [(a>0,b>0) for a,b in zip(evidence['base_margins'],evidence['new_margins'],strict=True)]
    print('gains',signs.count((False,True)),'losses',signs.count((True,False)))


if __name__ == '__main__':
    replay(json.loads(Path(sys.argv[1]).read_text()))
