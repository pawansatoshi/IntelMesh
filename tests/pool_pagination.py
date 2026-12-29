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
# Verify limit= query param reaches URL instead of colliding with read()'s byte cap
import io, json
seen_urls = []
class _Resp(io.BytesIO):
    def __enter__(self): return self
    def __exit__(self, *a): return False
def _open(req, timeout=90):
    seen_urls.append(req.full_url)
    body = json.dumps({'rows': [row('h'*140 + str(i)) for i in range(45)], 'count': 45}).encode()
    assert len(body) > 5000
    return _Resp(body)
with patch.object(pool.urllib.request, 'urlopen', side_effect=_open):
    got = pool.mine('0x0000000000000000000000000000000000000000')
    assert len(got) == 45
    assert 'limit=5000' in seen_urls[0], seen_urls[0]
# Also verify truncated count is rejected
with patch.object(pool, 'read', return_value={'rows': [row(1)], 'count': 2}):
    try:
        pool.mine('fixture')
    except ValueError:
        pass
    else:
        raise AssertionError('truncated snapshot accepted')
print('Pool all-intent pagination, dashboard and failure controls passed')
