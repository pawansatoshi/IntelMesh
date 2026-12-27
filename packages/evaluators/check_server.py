"""Ask a running adapter server what a Telegraph validator asks: 15 pairs, 30 texts, one batch.

    PYTHONPATH=kit python check_server.py URL PACKAGE FOUNDATION_DIR PAIRS.jsonl [--margins report.json]

Checks the identity echo, that every text got a score, that at least 70% of pairs are in the right order, the time and the
reply size. With --margins, compares each score gap with the one PyTorch measured. The pairs are ours or HALLMARK's.
Telegraph's own 15 are not published to us.
"""
import argparse
import json
import math
import struct
import time
import urllib.request
from pathlib import Path

def validate_reply(reply, ask, seconds, size, expected=30):
    """Check validator-sized replies: matching artifact identity, finite scores, order and bounds."""
    if expected < 2 or expected % 2 != 0 or not 0 <= seconds < 1800 or not 0 < size < 64 << 10:
        raise ValueError('invalid batch size, runtime or reply size')
    if not isinstance(reply, dict):
        raise ValueError('reply must be an object')
    for k, value in ask.items():
        actual = reply.get(k)
        if not isinstance(actual, str) or actual.removeprefix('0x').lower() != value.removeprefix('0x').lower():
            raise ValueError('identity differs: ' + k)
    results = reply.get('results')
    if not isinstance(results, list) or len(results) != expected:
        raise ValueError('wrong number of scores')
    scores = []
    for r in results:
        bits = r.get('score') if isinstance(r, dict) else None
        if type(bits) is not int or not 0 <= bits <= 0xffffffff:
            raise ValueError('invalid score bits')
        value = struct.unpack('<f', struct.pack('<I', bits))[0]
        if not math.isfinite(value):
            raise ValueError('non-finite score')
        scores.append(value)
    gaps = [a - b for a, b in zip(scores[::2], scores[1::2])]
    if sum(g > 0 for g in gaps) < math.ceil(0.7 * len(gaps)):
        raise ValueError('fewer than 70% pairs correctly ordered')
    return gaps


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('url')
    p.add_argument('package')
    p.add_argument('foundation')
    p.add_argument('pairs')
    p.add_argument('--margins')
    o = p.parse_args()
    from float_runtime import train_adapter as kit
    from safetensors import safe_open
    from Crypto.Hash import keccak
    adapter = keccak.new(digest_bits=256, data=Path(o.package).read_bytes()).hexdigest()
    with safe_open(o.package, 'pt') as f:
        meta = f.metadata()
    rows = [json.loads(x) for x in Path(o.pairs).read_text().splitlines() if x.strip()][:15]
    if len(rows) != 15:
        raise ValueError('need at least 15 held-out pairs')
    tok = kit.load_foundation_tokenizer(str(Path(o.foundation) / 'training-base'))
    texts = [kit.render_with_ref(r['prompt'], r['truth'], r[s]) for r in rows for s in ('chosen', 'rejected')]
    ask = {'foundation_hash': meta['foundation_hash'], 'adapter_hash': adapter, 'tokenizer_hash': meta['tokenizer_hash']}
    body = json.dumps({'batch': [{'tokens': tok(t, truncation=True, max_length=512)['input_ids']} for t in texts], **ask, 'input_root': 'x'}).encode()
    start = time.time()
    req = urllib.request.Request(o.url, data=body, headers={'Content-Type': 'application/json', 'User-Agent': 'intelmesh-adapter-check/1.0'})
    with urllib.request.urlopen(req, timeout=1800) as r:
        raw = r.read((64 << 10) + 1)
    seconds, reply = time.time() - start, json.loads(raw) if len(raw) < (64 << 10) else {}
    gaps = validate_reply(reply, ask, seconds, len(raw), len(texts))
    right = sum(g > 0 for g in gaps)
    print(f'{right} of {len(gaps)} pairs in the right order, {seconds:.0f} seconds, {len(raw)} bytes, adapter keccak256 0x{adapter}')
    if o.margins:
        data = json.loads(Path(o.margins).read_text())
        torch = (data.get('test') or next(iter(data.values())))['margins'][:len(gaps)]
        print('largest difference from PyTorch', max(abs(a - b) for a, b in zip(gaps, torch)))

