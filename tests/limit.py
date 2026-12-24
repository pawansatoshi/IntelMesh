"""Go past the public caller limit once and check that it refuses, explains and recovers. Usage: python tests/limit.py https://host/

Asks only /v1/health, so no public source is contacted. The limit is approximate, so the exact count is printed and not judged.
"""
import json
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor

URL = sys.argv[1].rstrip('/') + '/v1/health'
CALLS = 700


def ask(_=0):
    request = urllib.request.Request(URL, headers={'User-Agent': 'intelmesh-limit-test'})
    try:
        with urllib.request.urlopen(request, timeout=30) as r:
            return r.status, r.headers, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers, e.read()


status, _, body = ask()
assert status == 200, status
print('commit', json.loads(body).get('commit'))
start = time.time()
with ThreadPoolExecutor(20) as pool:
    replies = list(pool.map(ask, range(CALLS)))
print('LIMIT', CALLS, 'calls in', round(time.time() - start, 1), 's', dict(Counter(r[0] for r in replies)))
assert {r[0] for r in replies} == {200, 429}
_, headers, body = next(r for r in replies if r[0] == 429)
assert headers['Retry-After'] == '60' and json.loads(body)['error']['code'] == 'rate_limited'
time.sleep(75)
assert ask()[0] == 200, 'Still refused after the wait'
print('Recovered after the wait')
