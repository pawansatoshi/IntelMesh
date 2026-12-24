"""Shared pieces for Telegraph's evaluation pool: row hashes, the signed message, and the three public endpoints.

Source: https://anjoman.ai/docs/scoring/contribute-evaluation-data. Reads need no key. An upload needs one wallet signature
for each file, and a file holds one intent, so one signature per intent is the least the protocol accepts.
"""
import hashlib
import json
import re
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

NODE = 'https://devnode.telegraphprotocol.com'
CHAIN = 11155111                    # Ethereum Sepolia test network
TEXTS = ('prompt', 'chosen', 'rejected', 'truth')


def row_hash(row):
    """The hash Telegraph lists a preference pair under. Matches its public records for our uploads."""
    from Crypto.Hash import keccak
    text = json.dumps({k: ' '.join(unicodedata.normalize('NFC', row[k]).split()) for k in TEXTS}, ensure_ascii=False, separators=(',', ':'))
    for c in '<>&':
        text = text.replace(c, f'\\u{ord(c):04x}')
    return keccak.new(digest_bits=256, data=text.encode()).hexdigest()


def message(intent, sha256, nonce):
    if not (re.fullmatch(r'[A-Z][A-Z0-9_]+', intent) and re.fullmatch(r'[0-9a-f]{64}', sha256) and re.fullmatch(r'[0-9a-zA-Z]{8,128}', nonce)):
        raise ValueError('Malformed intent, hash or nonce')
    return f'Telegraph eval-pool submission v1\nintent_id: {intent}\nbody_sha256: {sha256}\nnonce: {nonce}\nchain_id: {CHAIN}'


def signer(text, signature):
    from eth_account import Account
    from eth_account.messages import encode_defunct
    return Account.recover_message(encode_defunct(text=text), signature=signature)


def call(path, query, body=None, headers=None, node=NODE):
    """Status and JSON. An upload is never repeated here: a lost reply is settled by reading the pool."""
    request = urllib.request.Request(f'{node}/api/evalpool/{path}?{urllib.parse.urlencode(query)}', data=body, headers=headers or {})
    try:
        with urllib.request.urlopen(request, timeout=90) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        text = e.read()[:2000]
        try:
            return e.code, json.loads(text)
        except ValueError:
            return e.code, {'error': text.decode(errors='replace')[:200]}


def mine(wallet, intent, node=NODE):
    """Every row Telegraph holds from this wallet for one intent. Raises rather than return part of the list."""
    rows, size = [], 5000
    while True:
        status, answer = call('submissions/mine', dict(submitter=wallet, intent_id=intent, limit=size, offset=len(rows)), node=node)
        if status != 200 or not isinstance(answer.get('rows') or [], list):
            raise RuntimeError(f'{intent}: lookup failed with {status} {answer.get("code", "")}')
        page = answer.get('rows') or []
        rows += page
        if len(page) < size:
            return rows


def sha256(data):
    return hashlib.sha256(data).hexdigest()
