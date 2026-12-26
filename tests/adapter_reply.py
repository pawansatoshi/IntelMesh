"""Offline validator-sized adapter response controls, no model/download needed."""
import copy
import struct
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'packages/evaluators'))
from check_server import validate_reply

ask = {'adapter_hash': 'a', 'foundation_hash': 'b', 'tokenizer_hash': 'c'}
bits = lambda x: struct.unpack('<I', struct.pack('<f', x))[0]
reply = dict(ask, results=[{'score': bits(v)} for v in [1, 0] * 15])
assert len(validate_reply(reply, ask, 144, 1000)) == 15
for mode in ('short', 'identity', 'nan', 'infinity', 'boolean', 'ties', 'late', 'oversize'):
    changed = copy.deepcopy(reply)
    seconds, size = 144, 1000
    if mode == 'short': changed['results'].pop()
    if mode == 'identity': changed['adapter_hash'] = 'wrong'
    if mode == 'nan': changed['results'][0]['score'] = bits(float('nan'))
    if mode == 'infinity': changed['results'][0]['score'] = bits(float('inf'))
    if mode == 'boolean': changed['results'][0]['score'] = True
    if mode == 'ties': changed['results'] = [{'score': bits(0)}] * 30
    if mode == 'late': seconds = 1800
    if mode == 'oversize': size = 65536
    try:
        validate_reply(changed, ask, seconds, size)
    except ValueError:
        pass
    else:
        raise AssertionError(mode)
print('Adapter reply and eight negative controls passed')
