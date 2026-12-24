"""Upload evaluation pairs with nothing manual except the wallet signature.

    python upload.py prepare --rows new.jsonl --earlier earlier/*.jsonl --wallet 0x… --out batch-3 --page https://…/sign.html
    python upload.py send --batch batch-3 --signatures signatures.txt

prepare refuses rows that were sent before or are too close to one that was, writes one file per intent and prints a link. The
owner opens the link in a wallet browser and signs. The link holds hashes only, never a question. send checks every signature
against the exact file, uploads, and keeps Telegraph's receipt. Running send again skips what already arrived.

No private key is read, asked for or stored. Batches hold unpublished questions, so keep them out of the public repository.
"""
import argparse
import base64
import difflib
import json
import re
import secrets
import sys
from collections import Counter
from pathlib import Path

import pool

FIELDS = ('intent_id', 'label_kind', 'prompt', 'truth', 'chosen', 'rejected', 'provenance')
CLOSE = .80             # Telegraph calls 0.85 a near duplicate


def close(a, b):
    m = difflib.SequenceMatcher(None, a, b, autojunk=False)
    return m.real_quick_ratio() >= CLOSE and m.quick_ratio() >= CLOSE and m.ratio() >= CLOSE


def select(rows, earlier, held):
    """Rows that are new for their intent. held is the set of hashes Telegraph already has."""
    kept, dropped, prompts = [], Counter(), {}
    for r in earlier:
        prompts.setdefault(r['intent_id'], []).append(r['prompt'])
    for r in rows:
        if any(not r.get(k) for k in FIELDS) or r['label_kind'] != 'preference_pair':
            dropped['incomplete'] += 1
        elif (r['intent_id'], pool.row_hash(r)) in held:
            dropped['already at Telegraph'] += 1
        elif any(close(p, r['prompt']) for p in prompts.setdefault(r['intent_id'], [])):
            dropped['too close to another question'] += 1
        else:
            prompts[r['intent_id']].append(r['prompt'])
            kept.append(r)
    return kept, dropped


def write_batch(rows, wallet, out):
    out.mkdir(parents=True)          # an existing batch may be signed already, so it is never overwritten
    items = []
    for intent in sorted({r['intent_id'] for r in rows}):
        body = ''.join(json.dumps({k: r[k] for k in FIELDS}, ensure_ascii=False) + '\n' for r in rows if r['intent_id'] == intent).encode()
        (out / f'{intent}.jsonl').write_bytes(body)
        items.append(dict(intent=intent, rows=body.count(b'\n'), sha256=pool.sha256(body), nonce=secrets.token_hex(16)))
    manifest = dict(batch=out.name, wallet=wallet, items=items)
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=1) + '\n')
    return manifest


def link(page, manifest):
    data = json.dumps(dict(b=manifest['batch'], w=manifest['wallet'], i=[[x['intent'], x['sha256'], x['nonce'], x['rows']] for x in manifest['items']]), separators=(',', ':'))
    return f"{page}#{base64.urlsafe_b64encode(data.encode()).decode().rstrip('=')}"


def match(manifest, folder, text):
    """Pair each signature with the file it signs. Raises on one that signs nothing here."""
    found = {}
    for signature in re.findall(r'0x[0-9a-fA-F]{130}\b', text):
        for item in manifest['items']:
            if pool.sha256((folder / f"{item['intent']}.jsonl").read_bytes()) != item['sha256']:
                raise SystemExit(f"{item['intent']}: the file changed after it was prepared")
            try:
                who = pool.signer(pool.message(item['intent'], item['sha256'], item['nonce']), signature)
            except Exception:
                who = ''
            if who.lower() == manifest['wallet'].lower():
                found[item['intent']] = signature
                break
        else:
            raise SystemExit('A signature does not match this batch and wallet. Nothing was sent.')
    return found


def send(folder, text, node=pool.NODE):
    manifest = json.loads((folder / 'manifest.json').read_text())
    signatures, receipts = match(manifest, folder, text), folder / 'receipts.json'
    done = json.loads(receipts.read_text()) if receipts.exists() else {}
    for item in manifest['items']:
        intent = item['intent']
        if intent in done or intent not in signatures:
            print(intent, 'already sent' if intent in done else 'not signed yet')
            continue
        body = (folder / f'{intent}.jsonl').read_bytes()
        hashes = {pool.row_hash(json.loads(x)) for x in body.decode().splitlines()}
        try:
            status, answer = pool.call('submissions', dict(intent_id=intent, submitter=manifest['wallet']), body, {
                'Content-Type': 'application/x-ndjson', 'X-Evalpool-Signature': signatures[intent], 'X-Evalpool-Nonce': item['nonce']}, node)
        except OSError as e:
            status, answer = 0, {'code': type(e).__name__}
        arrived = len(hashes & {r['row_hash'] for r in pool.mine(manifest['wallet'], intent, node)})
        report = {k: answer.get(k) for k in ('received', 'accepted', 'duplicate', 'rejected', 'code') if answer.get(k) is not None}
        print(intent, 'reply', status, json.dumps(report), f'and {arrived} of {len(hashes)} rows are listed')
        if status == 200 or arrived:
            done[intent] = dict(status=status, listed=arrived, rows=len(hashes), sha256=item['sha256'], **report)
            receipts.write_text(json.dumps(done, indent=1) + '\n')
    return done, [i['intent'] for i in manifest['items'] if i['intent'] not in done]


def read(files):
    return [json.loads(x) for f in files for x in Path(f).read_text().splitlines()]


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest='do', required=True)
    a = sub.add_parser('prepare')
    a.add_argument('--rows', nargs='+', required=True)
    a.add_argument('--earlier', nargs='*', default=[])
    a.add_argument('--wallet', required=True)
    a.add_argument('--out', type=Path, required=True)
    a.add_argument('--page', required=True)
    b = sub.add_parser('send')
    b.add_argument('--batch', type=Path, required=True)
    b.add_argument('--signatures', type=Path, required=True)
    o = p.parse_args()
    if o.do == 'send':
        missing = send(o.batch, o.signatures.read_text())[1]
        sys.exit(f"Not sent: {', '.join(missing)}" if missing else 0)
    rows = read(o.rows)
    held = {(i, r['row_hash']) for i in {r['intent_id'] for r in rows} for r in pool.mine(o.wallet, i)}
    kept, dropped = select(rows, read(o.earlier), held)
    print(len(kept), 'new rows,', dict(dropped) or 'none dropped')
    if kept:
        print(link(o.page, write_batch(kept, o.wallet, o.out)))
