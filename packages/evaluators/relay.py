"""Public front for Telegraph's adapterexec, which scores a batch for minutes before it says anything.

    python relay.py --exec ./adapterexec A.safetensors [B.safetensors ...]     starts adapterexec itself, one adapter at a time
    python relay.py [--to 8081]                                               uses an adapterexec that already runs

Public tunnels drop a connection that stays silent. After 20 seconds the relay answers 200 and sends a space every 10 seconds,
which JSON ignores, then adapterexec's reply unchanged. It never creates or alters a score. GET /health tells whether the
adapter is loaded.

One server can answer for several registered adapters. Each request names its adapter by hash. If that adapter is not the one
loaded, the relay waits for running work, stops adapterexec and starts it with the right package. Two at once would need 6 GB.
"""
import argparse
import hashlib
import http.client
import json
import socket
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

LIMIT = 1 << 20          # the largest request adapterexec accepts


def listening(port):
    try:
        socket.create_connection(('127.0.0.1', port), 2).close()
        return True
    except OSError:
        return False


class Adapters:
    """The packages this server answers for. `lock` is held while one is loaded or scores, so none is stopped mid-batch."""

    def __init__(self, program, packages, port):
        self.program, self.port, self.lock = program, port, threading.Lock()
        self.known, self.loaded, self.process = {}, None, None
        for package in map(Path, packages):
            meta = json.loads(package.with_name('package.json').read_text())      # written when the official builder checked the file
            if hashlib.sha256(package.read_bytes()).hexdigest() != meta['sha256']:
                raise SystemExit(f'{package} is not the file that package.json describes')
            self.known[meta['keccak256'].removeprefix('0x').lower()] = package
        self.first = next(iter(self.known))

    def load(self, name):
        """Call with the lock held."""
        if self.loaded == name and self.process.poll() is None and listening(self.port):
            return
        if self.process:
            self.process.kill()
            self.process.wait()
        print('loading', self.known[name].name, name, flush=True)
        self.process = subprocess.Popen([self.program, '--package', str(self.known[name]), '--listen', f'127.0.0.1:{self.port}'])
        self.loaded = name
        for _ in range(300):
            if listening(self.port):
                return
            if self.process.poll() is not None:
                break
            time.sleep(1)
        raise RuntimeError('adapterexec did not start')

    def watch(self):
        """Loads the first package at the start, and the last one again if adapterexec stops."""
        while True:
            with self.lock:
                try:
                    self.load(self.loaded or self.first)
                except (OSError, RuntimeError) as e:
                    print(e, flush=True)
            time.sleep(5)


def named(body):
    """The adapter a batch asks for: its hash, '' for a batch without one, None if this is no batch."""
    try:
        ask = json.loads(body)
        return str(ask.get('adapter_hash') or '').removeprefix('0x').lower() if ask.get('batch') is not None else None
    except (ValueError, AttributeError):
        return None


class Relay(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    to, quiet, beat, adapters = 8081, 20, 10, None
    timeout = 60
    busy = threading.Semaphore(3)      # scoring is serial, so more waiting callers would only pile up

    def log_message(self, form, *args):
        print(time.strftime('%H:%M:%SZ', time.gmtime()), form % args, flush=True)

    def handle(self):
        try:
            super().handle()
        except ConnectionError:      # the caller left
            pass

    def reply(self, status, body):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('X-IntelMesh-Adapter', '1')     # miners/adapter.mjs forwards only replies that carry this
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split('?', 1)[0]
        if path not in ('/health', '/'):
            return self.reply(404, b'{"error": "not found"}')
        ready = listening(self.to)
        self.reply(200 if ready else 503, b'{"ready": true}' if ready else b'{"ready": false}')

    def do_POST(self):
        path = self.path.split('?', 1)[0]
        if path not in ('/runnable', '/'):
            return self.reply(404, b'{"error": "not found"}')
        has_te = bool(self.headers.get('Transfer-Encoding'))
        has_cl = self.headers.get('Content-Length') is not None
        if has_te and has_cl:
            self.close_connection = True
            return self.reply(400, b'{"error": "conflicting Transfer-Encoding and Content-Length"}')
        if has_te and 'chunked' in (self.headers.get('Transfer-Encoding') or '').lower():
            self.close_connection = True
            return self.reply(411, b'{"error": "Content-Length required (chunked request bodies unsupported)"}')
        try:
            size = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            size = 0
        if not 0 < size <= LIMIT:
            self.close_connection = True
            return self.reply(413 if size > LIMIT else 400, b'{"error": "send a batch of at most 1 MiB"}')
        if not self.busy.acquire(blocking=False):
            self.close_connection = True
            return self.reply(503, b'{"error": "busy, try again"}')
        try:
            body = self.rfile.read(size)
            if len(body) != size:
                self.close_connection = True
                self.busy.release()
                return self.reply(400, b'{"error": "incomplete request body"}')
        except Exception:
            self.close_connection = True
            self.busy.release()
            return self.reply(400, b'{"error": "could not read request body"}')
        result, name = {}, named(body) if self.adapters else None
        if name is not None and name not in self.adapters.known:      # scores from another adapter would get the entry rejected
            self.busy.release()
            print('refused adapter', repr(name), flush=True)
            return self.reply(503, b'{"error": "this server does not hold that adapter"}')

        def score():
            ours = self.adapters if name is not None else None      # adapterexec itself refuses what is no batch
            if ours:
                ours.lock.acquire()
            try:
                if ours:
                    ours.load(name)
                c = http.client.HTTPConnection('127.0.0.1', self.to, timeout=900)
                c.request('POST', '/', body, {'Content-Type': 'application/json'})
                r = c.getresponse()
                result.update(status=r.status, body=r.read())
            except Exception as e:
                result.update(status=503, body=json.dumps({'error': f'not ready: {type(e).__name__}'}).encode())
            finally:
                if ours:
                    ours.lock.release()
                self.busy.release()

        worker = threading.Thread(target=score, daemon=True)
        worker.start()
        worker.join(self.quiet)
        if result:
            return self.reply(result['status'], result['body'])
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('X-IntelMesh-Adapter', '1')
        self.send_header('Transfer-Encoding', 'chunked')
        self.end_headers()
        chunk = lambda data: (self.wfile.write(b'%x\r\n%s\r\n' % (len(data), data)), self.wfile.flush())
        try:
            while worker.is_alive():
                chunk(b' ')
                worker.join(self.beat)
            if result.get('status') != 200:      # the status is already sent, so break off: a broken reply is retried, a wrong one is final
                self.close_connection = True
                return self.connection.close()
            chunk(result['body'])
            self.wfile.write(b'0\r\n\r\n')
            self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            self.close_connection = True


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--listen', type=int, default=8080)
    p.add_argument('--to', type=int, default=8081)
    p.add_argument('--exec', help='path of adapterexec')
    p.add_argument('packages', nargs='*')
    o = p.parse_args()
    Relay.to = o.to
    if o.exec:
        Relay.adapters = Adapters(o.exec, o.packages, o.to)
        threading.Thread(target=Relay.adapters.watch, daemon=True).start()
    print('relay on', o.listen, flush=True)
    ThreadingHTTPServer(('0.0.0.0', o.listen), Relay).serve_forever()
