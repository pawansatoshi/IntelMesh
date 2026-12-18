"""Offline comparison of paired predictions on the same reference cases."""
import json
import math
import sys
from decimal import Decimal


def score(rows):
    seen = set()
    groups = {}
    for row in rows:
        intent = row['intent']
        if intent not in ('CRYPTO_PRICE_USD', 'CURRENCY_EXCHANGE_CONVERT'):
            raise ValueError('Unsupported intent')
        key = (intent, row['case_id'])
        if not isinstance(key[1], str) or not key[1].strip() or key in seen:
            raise ValueError('Missing or duplicate case ID')
        seen.add(key)
        if not row.get('reference_source') or not row.get('as_of'):
            raise ValueError('Missing reference metadata')
        values = [row[k] for k in ('reference', 'baseline', 'candidate')]
        if not all(type(x) in (float, int) and math.isfinite(x) and x > 0 for x in values):
            raise ValueError('Expected positive finite numbers')
        ref, old, new = map(lambda x: Decimal(str(x)), values)
        errors = groups.setdefault(intent, [])
        errors.append((abs(old-ref)/ref, abs(new-ref)/ref))
    if not seen:
        raise ValueError('Empty batch')
    return {intent: dict(n=len(e), baseline_mape_pct=float(sum(x for x,y in e)*100/len(e)),
                         candidate_mape_pct=float(sum(y for x,y in e)*100/len(e)),
                         improved=sum(y<x for x,y in e), worsened=sum(y>x for x,y in e))
            for intent,e in groups.items()}


if __name__ == '__main__':
    if '--test' in sys.argv:
        case = dict(intent='CRYPTO_PRICE_USD', case_id='fixture', reference_source='synthetic',
                    as_of='2026-12-18', reference=100, baseline=105, candidate=101)
        a = score([case, dict(case,case_id='other',candidate=90)])[case['intent']]
        assert a == dict(n=2,baseline_mape_pct=5,candidate_mape_pct=5.5,improved=1,worsened=1)
        for rows in ([],[case,case],[dict(case,reference=0)],[dict(case,candidate=True)],[dict(case,as_of='')]):
            try:
                score(rows)
            except ValueError:
                continue
            raise AssertionError('Invalid batch accepted')
        print('Paired metric fixtures passed')
    else:
        print(json.dumps(score(json.loads(line) for line in sys.stdin),allow_nan=False))
