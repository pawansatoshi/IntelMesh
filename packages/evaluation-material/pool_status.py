"""Follow every evaluation row we uploaded, by Telegraph's own status. Free, keyless reads; no question text.

    python pool_status.py WALLET [--labels labels.json] [--dashboard material.json] [--rows rows.jsonl]

labels.json maps a row hash to our own label for the row, such as its error type. It stays private. The dashboard file follows
the project's dashboard format. Prints counts only.
"""
import argparse
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import pool

INTENTS = ['ACADEMIC_SEARCH_GENERAL', 'FACT_CHECK_GENERAL', 'GAME_RESULT_GENERAL', 'VULNERABILITY_TRIAGE_GENERAL', 'MACRO_ECONOMIC_INDICATOR_GENERAL',
           'CVE_LOOKUP_CVSS', 'FX_NOW_EUR', 'FX_NOW_CAD', 'FX_NOW_SEK', 'CURRENCY_EXCHANGE_CONVERT']
FIXES = {'off_intent': 'The question belongs to another intent. Ask it there, in that intent\'s own form.',
         'needs_review': 'Waits for a person at Telegraph. No documented fix on our side.',
         'near_duplicate': 'Drop it. Too close to a question already in the pool.',
         'duplicate_case': 'Superseded by a newer copy of the same case. Drop it.',
         'source_unparseable': 'Our source file does not parse at Telegraph. Compare it with an accepted one.',
         'source_url_rejected': 'Telegraph refuses the source address. Replace the source.',
         'source_no_endpoint': 'The source file names no endpoint for this intent.'}


def state(row):
    """accepted, waiting, review, rejected or superseded, from Telegraph's status and reason."""
    status, reason = row['status'], row.get('reason_code')
    if status == 'quarantine':
        return 'review' if reason == 'needs_review' else 'waiting'
    return 'accepted' if status in ('admitted', 'eligible') else status


def dashboard(rows, at):
    counts, reasons = Counter(state(r) for r in rows), Counter(r['reason_code'] for r in rows if state(r) in ('review', 'rejected', 'superseded') and r.get('reason_code'))
    official = dict(kind='official', at=at, url='https://anjoman.ai/docs/scoring/contribute-evaluation-data')
    names = {'accepted': 'Accepted', 'waiting': 'Waiting for Telegraph\'s check', 'review': 'Held for a person at Telegraph', 'rejected': 'Rejected', 'superseded': 'Superseded'}
    figures = [dict(id='submitted', label='Rows uploaded', value=len(rows), note='Question pairs and price source files together.', **official)]
    figures += [dict(id=k, label=v, value=counts[k], **official) for k, v in names.items()]
    figures.append(dict(id='eligible', label='Eligible for Telegraph (not necessarily in active snapshot)', value=sum(r['status'] == 'eligible' for r in rows), **official))
    table = [dict(intent=i, submitted=sum(r['intent_id'] == i for r in rows), **{k: sum(r['intent_id'] == i and state(r) == k for r in rows) for k in names}) for i in sorted({r['intent_id'] for r in rows})]
    columns = [dict(key='intent', label='Question type'), dict(key='submitted', label='Uploaded')] + [dict(key=k, label=v) for k, v in names.items()]
    fixes = [dict(reason=k, count=n, fix=FIXES.get(k)) for k, n in reasons.most_common()]
    return {'from': 'evaluators', 'updated': at, 'figures': figures, 'tables': [
        dict(id='by_intent', title='Evaluation rows by question type', columns=columns, rows=table, **official),
        dict(id='rejections', title='Held and rejected rows', rows=fixes, **official,
             columns=[dict(key='reason', label='Telegraph\'s reason'), dict(key='count', label='Rows'), dict(key='fix', label='What to do', kind='estimate')])]}


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('wallet')
    p.add_argument('--labels', type=Path)
    p.add_argument('--dashboard', type=Path)
    p.add_argument('--rows', type=Path)
    o = p.parse_args()
    at = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    rows = pool.mine(o.wallet)       # all intents, raises rather than report part of the list
    print(at, len(rows), 'rows', dict(Counter(map(state, rows)).most_common()))
    for (intent, status, reason), n in sorted(Counter((r['intent_id'], r['status'], r.get('reason_code') or '') for r in rows).items()):
        print(f'{intent:34}{status:12}{reason:26}{n}')
    if o.labels:
        labels, kinds = json.loads(o.labels.read_text()), {}
        for r in rows:
            if state(r) != 'waiting' and r['row_hash'] in labels:
                kinds.setdefault(f"{r['intent_id']} {labels[r['row_hash']]}", Counter())[state(r)] += 1
        for k, c in sorted(kinds.items()):
            print(f'{k:60}', dict(c))
    if o.dashboard:
        o.dashboard.write_text(json.dumps(dashboard(rows, at), indent=1) + '\n')
    if o.rows:
        import os
        keep = ('intent_id', 'row_hash', 'case_id', 'status', 'reason_code', 'provenance_class', 'created_at', 'updated_at')
        payload = ''.join(json.dumps({k: r.get(k) for k in keep}) + '\n' for r in rows).encode()
        fd = os.open(o.rows, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, 'wb') as f:
            f.write(payload)
