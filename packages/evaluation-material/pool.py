"""Telegraph's evaluation pool: the hash it lists a row under, and its free, keyless reads.

Source: https://anjoman.ai/docs/scoring/contribute-evaluation-data. Uploading is not here on purpose. The node refuses a file
without the contributor wallet's signature, and an email account signs only inside Anjoman after sign-in.
"""
import json
import unicodedata
import urllib.parse
import urllib.request

NODE = 'https://devnode.telegraphprotocol.com'
TEXTS = ('prompt', 'chosen', 'rejected', 'truth')


def row_hash(row):
    """The hash Telegraph lists a preference pair under. Matches its public records for our uploads."""
    from Crypto.Hash import keccak
    text = json.dumps({k: ' '.join(unicodedata.normalize('NFC', row[k]).split()) for k in TEXTS}, ensure_ascii=False, separators=(',', ':'))
    for c in '<>&':
        text = text.replace(c, f'\\u{ord(c):04x}')
    return keccak.new(digest_bits=256, data=text.encode()).hexdigest()


def read(path, **query):
    with urllib.request.urlopen(f'{NODE}/api/evalpool/{path}?{urllib.parse.urlencode(query)}', timeout=90) as r:
        return json.load(r)


def mine(wallet, intent):
    """Every row Telegraph holds from this wallet for one intent. Raises rather than return part of the list."""
    rows, size = [], 5000
    while True:
        page = read('submissions/mine', submitter=wallet, intent_id=intent, limit=size, offset=len(rows)).get('rows') or []
        rows += page
        if len(page) < size:
            return rows
