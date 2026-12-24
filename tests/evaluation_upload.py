"""Prepare, sign and send against a local stand-in for Telegraph's pool. The test wallet is made in memory and thrown away."""
import json
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from eth_account import Account
from eth_account.messages import encode_defunct

sys.path.insert(0, str(Path(__file__).parents[1] / 'packages/evaluation-material'))
import pool
import upload

store, nonces, posts = {}, set(), []


class Pool(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def reply(self, code, data):
        self.send_response(code)
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def do_GET(self):
        q = {k: v[0] for k, v in parse_qs(urlsplit(self.path).query).items()}
        rows = store.get((q['submitter'].lower(), q['intent_id']), [])
        self.reply(200, {'rows': [{'row_hash': h} for h in rows[int(q['offset']):][:int(q['limit'])]]})

    def do_POST(self):
        q = {k: v[0] for k, v in parse_qs(urlsplit(self.path).query).items()}
        body, nonce = self.rfile.read(int(self.headers['Content-Length'])), self.headers['X-Evalpool-Nonce']
        posts.append(q['intent_id'])
        text = pool.message(q['intent_id'], pool.sha256(body), nonce)
        if Account.recover_message(encode_defunct(text=text), signature=self.headers['X-Evalpool-Signature']) != q['submitter']:
            return self.reply(401, {'code': 'signer_mismatch'})
        if nonce in nonces:
            return self.reply(409, {'code': 'nonce_reused'})
        nonces.add(nonce)
        rows = [json.loads(x) for x in body.decode().splitlines()]
        store.setdefault((q['submitter'].lower(), q['intent_id']), []).extend(map(pool.row_hash, rows))
        self.reply(200, {'received': len(rows), 'accepted': len(rows)})


def row(intent, prompt):
    return dict(intent_id=intent, label_kind='preference_pair', prompt=prompt, truth='T <1> & 2', chosen=f'yes {prompt}', rejected='no', provenance={'source_kind': 'generated'}, _kind='x')


def refuses(f):
    try:
        f()
    except SystemExit:
        return True


server = HTTPServer(('127.0.0.1', 0), Pool)
threading.Thread(target=server.serve_forever, daemon=True).start()
node, wallet = f'http://127.0.0.1:{server.server_port}', Account.create()
sign = lambda who, x: '0x' + who.sign_message(encode_defunct(text=pool.message(x['intent'], x['sha256'], x['nonce']))).signature.hex().removeprefix('0x')

new = [row('GAME_RESULT_GENERAL', 'Who won the cup final in Lisbon?'), row('GAME_RESULT_GENERAL', 'Name the scorer of the first goal in Oslo.'),
       row('FACT_CHECK_GENERAL', 'Is the Danube longer than the Rhine?')]
again = row('FACT_CHECK_GENERAL', 'Is the Danube longer than the Rhine ?')
sent = row('FACT_CHECK_GENERAL', 'Does Peru border Chile?')
kept, dropped = upload.select(new + [again, sent, {**new[0], 'truth': ''}], [row('ACADEMIC_SEARCH_GENERAL', new[0]['prompt'])], {('FACT_CHECK_GENERAL', pool.row_hash(sent))})
assert kept == new and dropped == {'too close to another question': 1, 'already at Telegraph': 1, 'incomplete': 1}, dropped

with tempfile.TemporaryDirectory() as tmp:
    folder = Path(tmp) / 'batch-t'
    manifest = upload.write_batch(new, wallet.address, folder)
    assert '"_kind"' not in (folder / 'GAME_RESULT_GENERAL.jsonl').read_text()
    address = upload.link('https://example.org/sign.html', manifest)
    assert not any(w in address for w in ('cup', 'Danube'))
    fact, game = manifest['items']
    assert refuses(lambda: upload.send(folder, sign(Account.create(), fact), node)) and not posts      # another wallet: nothing is sent
    done, missing = upload.send(folder, 'batch-t\n' + sign(wallet, game), node)                          # signed one of two
    assert missing == ['FACT_CHECK_GENERAL'] and done['GAME_RESULT_GENERAL']['listed'] == 2
    both = sign(wallet, game) + '\n' + sign(wallet, fact)
    assert upload.send(folder, both, node)[1] == [] and posts == ['GAME_RESULT_GENERAL', 'FACT_CHECK_GENERAL']
    (folder / 'receipts.json').unlink()                                                                    # a lost receipt is rebuilt from the pool
    assert upload.send(folder, both, node)[1] == [] and sum(map(len, store.values())) == 3
    (folder / 'FACT_CHECK_GENERAL.jsonl').write_text('changed\n')
    assert refuses(lambda: upload.send(folder, both, node))
print('Upload, duplicate and signature checks passed')
