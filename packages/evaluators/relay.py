"""Public front for Telegraph's adapterexec, which scores a batch for minutes before it says anything.

    adapterexec --package X.safetensors --listen 127.0.0.1:8081 &
    python relay.py [--listen 8080] [--to 8081]

Public tunnels drop a connection that stays silent. After 20 seconds the relay answers 200 and sends a space every 10 seconds,
which JSON ignores, then adapterexec's reply unchanged. It never creates or alters a score. GET /health tells whether the
adapter is loaded.
"""
import argparse
import http.client
import json
import socket
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

LIMIT = 1 << 20          # the largest request adapterexec accepts


class Relay(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    to, quiet, beat = 8081, 20, 10
    timeout = 60
    busy = threading.Semaphore(3)      # scoring is serial, so more waiting callers would only pile up

    def log_message(self, form, *args):
        print(time.strftime('%H:%M:%SZ', time.gmtime()), form % args, flush=True)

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
        try:
            socket.create_connection(('127.0.0.1', self.to), 2).close()
            self.reply(200, b'{"ready": true}')
        except OSError:
            self.reply(503, b'{"ready": false}')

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
        result = {}

        def score():
            try:
                c = http.client.HTTPConnection('127.0.0.1', self.to, timeout=900)
                c.request('POST', '/', body, {'Content-Type': 'application/json'})
                r = c.getresponse()
                result.update(status=r.status, body=r.read())
            except Exception as e:
                result.update(status=503, body=json.dumps({'error': f'not ready: {type(e).__name__}'}).encode())
            finally:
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
    o = p.parse_args()
    Relay.to = o.to
    print('relay on', o.listen, flush=True)
    ThreadingHTTPServer(('0.0.0.0', o.listen), Relay).serve_forever()
