"""Replay recorded float margins and compare a simple reference-overlap heuristic."""
import hashlib
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path
from quality_pairs import pairs


def overlap(row):
    def words(key):
        return set(re.findall(r"[a-z0-9']+", row[key].lower()))
    ref = words('truth')
    def similarity(key):
        terms = words(key)
        return len(terms & ref) / len(terms | ref)
    delta = similarity('chosen') - similarity('rejected')
    return 1 if delta > 0 else 0 if delta < 0 else 0.5


def replay(record):
    for part, rows in pairs():
        raw = ''.join(json.dumps(row, sort_keys=True)+'\n' for row in rows).encode()
        if record:
            assert hashlib.sha256(raw).hexdigest() == record['sha256'][part]
        print(part, len(rows), 'overlap accuracy', sum(map(overlap,rows))/len(rows))
        if part == 'test' and record:
            counts = Counter()
            totals = Counter()
            for row, base, tuned in zip(rows, record['base_margins'], record['new_margins'], strict=True):
                assert math.isfinite(base) and math.isfinite(tuned)
                p = row['provenance']
                for group in ('all', p['task']['operation'], p['verdict']):
                    totals[group] += 1
                    counts[group,'base'] += base > 0
                    counts[group,'tuned'] += tuned > 0
                    counts[group,'gains'] += base <= 0 < tuned
                    counts[group,'losses'] += tuned <= 0 < base
            print('group n foundation candidate gains losses')
            for group,n in sorted(totals.items()):
                print(group,n,*(counts[group,k] for k in ('base','tuned','gains','losses')))
            for key,report in [('base','baseline'),('tuned','candidate')]:
                assert record[report]['n_eval'] == len(rows)
                assert round(counts['all',key]/len(rows),4) == record[report]['pairwise_accuracy']


if __name__ == '__main__':
    replay(json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv)>1 else None)
