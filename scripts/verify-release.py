"""Offline reproduction of the public release checks. No network providers."""
import json
from pathlib import Path
import os
import subprocess
import sys
import tempfile
import hashlib

root = Path(__file__).resolve().parents[1]
env = {k:v for k,v in os.environ.items() if not k.startswith('PUBLIC_')}


def run(*args):
    subprocess.run(args, cwd=root, env=env, check=True)


def require(value):
    if not value:
        raise ValueError('Release evidence mismatch')


data = json.loads((root/'docs/phase13.json').read_text())
require(len(data['results']) == len(data['loopback']) == 6)
require({x['params']['arguments']['intent'] for x in data['results']} ==
        {x['name'] for x in data['loopback']})
require(all(x['n']==30 and 0<=x['p50_ms']<=x['p95_ms'] for x in data['loopback']))
require(len(data['pairs'])==9 and {x['key'] for x in data['pairs']} ==
        set('BTC SOL ETH BNB XRP EUR GBP JPY INR'.split()))
for row in data['pairs']:
    price = row['key'] in ('BTC','SOL','ETH','BNB','XRP')
    require(row['within'] is True and 0<=row['bps']<=row['limit']==(100 if price else 50))
    if price:
        require(0<=row['delta_ms']<=120000)
require(len(set(data['ethereum']['sources']))==2)
run('node','--input-type=module','-e',"""
import {ethereumIntent} from './ethereum.mjs'
import evidence from './docs/phase13.json' with {type:'json'}
import assert from 'node:assert/strict'
const {address,block}=evidence.ethereum
await assert.rejects(ethereumIntent({address,block},async()=>evidence.ethereum),{status:409})
""")
for name in ('check','http','quality','weather','markets','ethereum','research','upstream'):
    run('node','tests/'+name+'.mjs')
run('node','tests/preflight.mjs','docs/phase13.json')
for test in ('quality_stress','panel_test'):
    run(sys.executable,'tests/'+test+'.py')
with tempfile.TemporaryDirectory() as tmp:
    demo=Path(tmp)/'demo.html'
    run(sys.executable,'scripts/offline.py',demo)
    print('Demo SHA256',hashlib.sha256(demo.read_bytes()).hexdigest())
print('PASS local release rehearsal. Historical measurements were checked for consistency only.')
