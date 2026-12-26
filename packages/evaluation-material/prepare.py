"""Turn new pairs into upload files, without anything Telegraph already has.

    python prepare.py --rows new.jsonl --earlier earlier/*.jsonl --wallet 0x… --out batch-3

Refuses a row that was uploaded before, is too close to an earlier question, or is incomplete. Skips an intent where Telegraph
has checked at least 20 of our rows and accepted fewer than half, because more of the same would only wait. Writes one file per
intent, or several with --size, and a list of the hashes. Telegraph has checked only the first 16 to 20 rows of each file at upload,
so files of 16 get a verdict in seconds while the rest of a long file waits. The owner uploads the files in Anjoman. Keep batches private until then.
"""
import argparse
import difflib
import hashlib
import json
from collections import Counter
from pathlib import Path

import pool
from pool_status import state

FIELDS = ('intent_id', 'label_kind', 'prompt', 'truth', 'chosen', 'rejected', 'provenance')
CLOSE = .80             # Telegraph calls 0.85 a near duplicate


def close(a, b):
    m = difflib.SequenceMatcher(None, a, b, autojunk=False)
    return m.real_quick_ratio() >= CLOSE and m.quick_ratio() >= CLOSE and m.ratio() >= CLOSE


def struggling(listed):
    """True when Telegraph has judged enough of our rows for this intent and accepted fewer than half."""
    judged = [state(r) for r in listed if state(r) != 'waiting']
    return len(judged) >= 20 and judged.count('accepted') * 2 < len(judged)


def select(rows, earlier, listed):
    """listed maps an intent to the rows Telegraph has from us."""
    kept, dropped, prompts = [], Counter(), {}
    held_all = {r['row_hash'] for v in listed.values() for r in v}
    stop = {i for i, v in listed.items() if struggling(v)}
    for r in earlier:
        if r.get('prompt'):
            prompts.setdefault(r['intent_id'], []).append(r['prompt'])
    for r in rows:
        if any(not r.get(k) for k in FIELDS) or r['label_kind'] != 'preference_pair':
            dropped['incomplete'] += 1
        elif r['intent_id'] in stop:
            dropped['intent mostly held or rejected'] += 1
        elif pool.row_hash(r) in held_all:
            dropped['already at Telegraph'] += 1
        elif any(close(p, r['prompt']) for p in prompts.setdefault(r['intent_id'], [])):
            dropped['too close to another question'] += 1
        else:
            prompts[r['intent_id']].append(r['prompt'])
            held_all.add(pool.row_hash(r))
            kept.append(r)
    return kept, dropped


def write(rows, out, size=0):
    import os
    out.mkdir(parents=True)          # never overwrites a batch that may be uploaded already
    report = []
    for intent in sorted({r['intent_id'] for r in rows}):
        lines = [json.dumps({k: r[k] for k in FIELDS}, ensure_ascii=False) + '\n' for r in rows if r['intent_id'] == intent]
        for start in range(0, len(lines), size or len(lines)):
            part = lines[start:start + (size or len(lines))]
            name, body = f'{intent}{f"-{start // size + 1}" if size else ""}.jsonl', ''.join(part).encode()
            fd = os.open(out / name, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            with os.fdopen(fd, 'wb') as f:
                f.write(body)
            report.append(dict(file=name, rows=len(part), sha256=hashlib.sha256(body).hexdigest()))
    (out / 'files.json').write_text(json.dumps(report, indent=1) + '\n')
    return report


def load(files):
    return [json.loads(x) for f in files for x in Path(f).read_text().splitlines()]


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--rows', nargs='+', required=True)
    p.add_argument('--earlier', nargs='*', default=[])
    p.add_argument('--wallet', required=True)
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--size', type=int, default=0, help='rows in each file')
    o = p.parse_args()
    new = load(o.rows)
    kept, dropped = select(new, load(o.earlier), {i: pool.mine(o.wallet, i) for i in {r['intent_id'] for r in new}})
    print(len(kept), 'new rows,', dict(dropped) or 'none dropped')
    for x in write(kept, o.out, o.size) if kept else []:
        print(x['file'], x['rows'], 'rows', x['sha256'])
