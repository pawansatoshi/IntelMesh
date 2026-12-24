"""Ask a running adapter server what a Telegraph validator asks: 15 pairs, 30 texts, one batch.

    PYTHONPATH=kit python check_server.py URL PACKAGE FOUNDATION_DIR PAIRS.jsonl [--margins report.json]

Checks the identity echo, that every text got a score, that at least 70% of pairs are in the right order, the time and the
reply size. With --margins, compares each score gap with the one PyTorch measured. The pairs are ours or HALLMARK's.
Telegraph's own 15 are not published to us.
"""
import argparse
import json
import struct
import time
import urllib.request
from pathlib import Path

from float_runtime import train_adapter as kit
from safetensors import safe_open

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('url')
    p.add_argument('package')
    p.add_argument('foundation')
    p.add_argument('pairs')
    p.add_argument('--margins')
    o = p.parse_args()
    from Crypto.Hash import keccak
    adapter = keccak.new(digest_bits=256, data=Path(o.package).read_bytes()).hexdigest()
    with safe_open(o.package, 'pt') as f:
        meta = f.metadata()
    rows = [json.loads(x) for x in Path(o.pairs).read_text().splitlines()][:15]
    tok = kit.load_foundation_tokenizer(str(Path(o.foundation) / 'training-base'))
    texts = [kit.render_with_ref(r['prompt'], r['truth'], r[s]) for r in rows for s in ('chosen', 'rejected')]
    ask = {'foundation_hash': meta['foundation_hash'], 'adapter_hash': adapter, 'tokenizer_hash': meta['tokenizer_hash']}
    body = json.dumps({'batch': [{'tokens': tok(t, truncation=True, max_length=512)['input_ids']} for t in texts], **ask, 'input_root': 'x'}).encode()
    start = time.time()
    with urllib.request.urlopen(urllib.request.Request(o.url, data=body, headers={'Content-Type': 'application/json'}), timeout=1800) as r:
        raw = r.read()
    seconds, reply = time.time() - start, json.loads(raw)
    echo = {k: reply.get(k) for k in ask}
    assert len(raw) < 64 << 10, 'reply too large'
    assert {k: (v or '').removeprefix('0x') for k, v in echo.items()} == ask, ('identity differs', echo, ask)
    assert len(reply['results']) == len(texts) and all('score' in x for x in reply['results']), 'a text has no score'
    score = [struct.unpack('<f', struct.pack('<I', x['score']))[0] for x in reply['results']]
    gaps = [a - b for a, b in zip(score[::2], score[1::2])]
    right = sum(g > 0 for g in gaps)
    print(f'{right} of {len(gaps)} pairs in the right order, {seconds:.0f} seconds, {len(raw)} bytes, adapter keccak256 0x{adapter}')
    if o.margins:
        torch = next(iter(json.loads(Path(o.margins).read_text()).values()))['margins'][:len(gaps)]
        print('largest difference from PyTorch', max(abs(a - b) for a, b in zip(gaps, torch)))
    assert right >= .7 * len(gaps) and seconds < 1800
