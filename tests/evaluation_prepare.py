"""Nothing Telegraph already has, or keeps holding, may reach a new upload file."""
import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1] / 'packages/evaluation-material'))
import pool
import pool_status
import prepare


def row(intent, prompt, **more):
    return dict(intent_id=intent, label_kind='preference_pair', prompt=prompt, truth='T <1> & 2', chosen=f'yes {prompt}', rejected='no', provenance={'source_kind': 'generated'}, _kind='x') | more


def listed(intent, status, reason=None, n=1, hash_='0'):
    return [dict(intent_id=intent, status=status, reason_code=reason, row_hash=hash_)] * n


assert pool.row_hash(row('X', 'a  b')) == pool.row_hash(row('X', ' a b ')) != pool.row_hash(row('X', 'a c'))
new = [row('GAME', 'Who won the cup final in Lisbon?'), row('GAME', 'Name the scorer of the first goal in Oslo.'), row('FACT', 'Is the Danube longer than the Rhine?')]
sent, stuck = row('FACT', 'Does Peru border Chile?'), row('ACADEMIC', 'Which paper introduced dropout?')
state = {'GAME': listed('GAME', 'eligible', n=15) + listed('GAME', 'quarantine', 'needs_review', 5),
         'FACT': listed('FACT', 'admitted', hash_=pool.row_hash(sent)) + listed('FACT', 'quarantine', 'material_check_pending', 300),
         'ACADEMIC': listed('ACADEMIC', 'quarantine', 'needs_review', 18) + listed('ACADEMIC', 'rejected', 'off_intent', 2)}
kept, dropped = prepare.select(new + [row('FACT', 'Is the Danube longer than the Rhine ?'), sent, stuck, row('GAME', 'No reference here', truth='')],
                               [row('FACT', new[0]['prompt'])], state)
assert kept == new, kept
assert dropped == {'too close to another question': 1, 'already at Telegraph': 1, 'intent mostly held or rejected': 1, 'incomplete': 1}, dropped
with tempfile.TemporaryDirectory() as tmp:
    out = Path(tmp) / 'batch'
    assert [(x['file'], x['rows']) for x in prepare.write(kept, out)] == [('FACT.jsonl', 1), ('GAME.jsonl', 2)]
    assert '"_kind"' not in (out / 'GAME.jsonl').read_text()
    try:
        prepare.write(kept, out)
        raise SystemExit('an existing batch was overwritten')
    except FileExistsError:
        pass
with tempfile.TemporaryDirectory() as tmp:
    parts = prepare.write([row('GAME', f'q{n}') for n in range(5)], Path(tmp) / 'b', 2)
    assert [x['rows'] for x in parts] == [2, 2, 1] and len({x['sha256'] for x in parts}) == 3
board = pool_status.dashboard([r for v in state.values() for r in v], '2026-12-24T00:00:00Z')
figures = {f['id']: f['value'] for f in board['figures']}
assert figures['submitted'] == 341 == sum(figures[k] for k in ('accepted', 'waiting', 'review', 'rejected', 'superseded')), figures
json.dumps(board)
print('Upload preparation checks passed')
