"""No-network fixtures for the account-wide pool inventory."""
import sys
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'packages/evaluation-material'))
import pool
import pool_status

def row(i, intent='NEW_INTENT', status='eligible'):
    return {'intent_id': intent, 'row_hash': str(i), 'status': status, 'reason_code': None}

pages = [{'rows': [row(i) for i in range(5000)]}, {'rows': [row(5000, 'OTHER_INTENT', 'admitted')]}]
with patch.object(pool, 'read', side_effect=pages) as read:
    rows = pool.mine('fixture')
    assert len(rows) == 5001
    assert read.call_args_list[1].kwargs['offset'] == 5000
    assert 'intent_id' not in read.call_args_list[0].kwargs
    board = pool_status.dashboard(rows, 'fixture')
    assert {x['intent'] for x in board['tables'][0]['rows']} == {'NEW_INTENT', 'OTHER_INTENT'}
    labels = {x['id']: x for x in board['figures']}
    assert labels['accepted']['value'] == 5001
    assert labels['eligible']['value'] == 5000
    assert 'not necessarily' in labels['eligible']['label']
with patch.object(pool, 'read', return_value={'rows': [row(1), row(1)]}):
    try:
        pool.mine('fixture')
    except ValueError:
        pass
    else:
        raise AssertionError('duplicate accepted')
with patch.object(pool, 'read', return_value={}):
    try:
        pool.mine('fixture')
    except ValueError:
        pass
    else:
        raise AssertionError('malformed page accepted')
print('Pool all-intent pagination, dashboard and failure controls passed')
