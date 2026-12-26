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


def mine(wallet, intent=None):
    """Read all rows (all intents when omitted). Refuse repeated or malformed pages."""
    rows, size, seen = [], 5000, set()
    while True:
        query = dict(submitter=wallet, limit=size, offset=len(rows))
        if intent is not None:
            query['intent_id'] = intent
        response = read('submissions/mine', **query)
        page = response.get('rows')
        if not isinstance(page, list) or len(page) > size:
            raise ValueError('invalid evaluation pool page')
        for row in page:
            key = (row['intent_id'], row['row_hash'])
            if not all(isinstance(k, str) and k for k in key) or key in seen:
                raise ValueError('duplicate or invalid evaluation row; retry the snapshot')
            if intent is not None and key[0] != intent:
                raise ValueError('unexpected intent in evaluation pool page')
            seen.add(key)
        rows.extend(page)
        if len(page) < size:
            return rows
