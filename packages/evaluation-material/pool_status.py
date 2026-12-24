"""Read what Telegraph reports about our uploaded evaluation material. Free, keyless GETs; no row content.

    python packages/evaluation-material/pool_status.py [WALLET_ADDRESS ...]
"""
import json
import sys
import urllib.parse
import urllib.request
from collections import Counter

NODE = 'https://devnode.telegraphprotocol.com/api/evalpool/'
INTENTS = ['ACADEMIC_SEARCH_GENERAL', 'FACT_CHECK_GENERAL', 'GAME_RESULT_GENERAL', 'VULNERABILITY_TRIAGE_GENERAL', 'MACRO_ECONOMIC_INDICATOR_GENERAL',
           'FX_NOW_EUR', 'FX_NOW_CAD', 'FX_NOW_SEK', 'CURRENCY_EXCHANGE_CONVERT', 'CVE_LOOKUP_CVSS']


def get(path, **query):
    try:
        with urllib.request.urlopen(f'{NODE}{path}?{urllib.parse.urlencode(query)}', timeout=60) as r:
            return json.load(r)
    except Exception as e:
        return {'error': f'{type(e).__name__}: {e}', 'body': e.read()[:300].decode(errors='replace') if hasattr(e, 'read') else ''}


for intent in INTENTS:
    print('POOL', intent, json.dumps(get('status', intent_id=intent))[:3000], flush=True)
for wallet in sys.argv[1:]:
    for intent in INTENTS:
        answer = get('submissions/mine', submitter=wallet, intent_id=intent, limit=5000)
        rows = answer.get('rows') or []
        tally = Counter((r.get('status'), r.get('reason_code'), r.get('provenance_class')) for r in rows)
        print('MINE', wallet[:10], intent, answer.get('count', answer), [[*k, n] for k, n in tally.most_common()], min((r['created_at'] for r in rows), default=''), flush=True)
        for r in rows:
            if r.get('reason_code') not in ('material_check_pending', 'material_completion_pending'):
                print('ROW', intent, r['status'], r.get('reason_code'), r['row_hash'], r.get('case_id'), flush=True)
        held = next((r for r in rows if r.get('reason_code') == 'needs_review'), None)
        if held:
            print('EXAMPLE', json.dumps(held), flush=True)
