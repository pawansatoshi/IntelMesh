"""The relay loads the adapter each request names. Offline: a small stand-in plays adapterexec."""
import hashlib
import http.client
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STAND_IN = f'''#!{sys.executable}
import json, sys
from http.server import BaseHTTPRequestHandler, HTTPServer
name = open(sys.argv[2]).read()
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        ask = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        body = json.dumps({{'adapter_hash': name}}).encode()
        self.send_response(200 if 'batch' in ask else 400); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)
HTTPServer(('127.0.0.1', int(sys.argv[4].split(':')[1])), H).serve_forever()
'''


def free():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


with tempfile.TemporaryDirectory() as folder:
    program, packages, front, back = Path(folder, 'adapterexec'), [], free(), free()
    program.write_text(STAND_IN)
    program.chmod(0o755)
    for name in ('aa', 'bb'):
        d = Path(folder, name)
        d.mkdir()
        (d / 'x.safetensors').write_text(name)
        (d / 'package.json').write_text(json.dumps({'sha256': hashlib.sha256(name.encode()).hexdigest(), 'keccak256': '0x' + name.upper()}))
        packages.append(str(d / 'x.safetensors'))
    command = [sys.executable, str(ROOT / 'packages/evaluators/relay.py'), '--listen', str(front), '--to', str(back), '--exec', str(program)]

    def call(method, body=None):
        c = http.client.HTTPConnection('127.0.0.1', front, timeout=30)
        c.request(method, '/runnable' if method == 'POST' else '/health', None if body is None else json.dumps(body), {'Content-Type': 'application/json'})
        r = c.getresponse()
        return r.status, json.loads(r.read())

    relay = subprocess.Popen(command + packages, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    try:
        for _ in range(100):
            try:
                if call('GET')[0] == 200:
                    break
            except OSError:
                pass
            time.sleep(.1)
        for ask, answer in (('aa', 'aa'), ('0xBB', 'bb'), ('bb', 'bb'), ('0xaa', 'aa')):
            assert call('POST', {'batch': [], 'adapter_hash': ask}) == (200, {'adapter_hash': answer}), ask
        assert call('POST', {'batch': [], 'adapter_hash': 'cc'})[0] == 503, 'an adapter we do not hold'
        assert call('POST', {'batch': []})[0] == 503, 'a batch that names no adapter'
        assert call('POST', {})[0] == 400, 'the readiness probe of serve.sh'
    finally:
        os.killpg(relay.pid, 15)
    Path(packages[1]).write_text('changed')
    assert subprocess.run(command + packages, capture_output=True, timeout=30).returncode, 'a changed package must not be served'
print('Relay adapter switching passed')
