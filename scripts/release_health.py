"""Decide whether a release may stay online.

    python scripts/release_health.py SITE COMMIT

Fails if the site does not report COMMIT, if a registration file changed by one byte, or if more than one in ten
question types gives no answer. Public sources fail now and then, so each miss is asked once more before it counts.
"""
import hashlib
import sys
import time
import urllib.request
from pathlib import Path

import yaml

from service_record import QUESTIONS, get, line


def main(site, commit):
    spec = yaml.safe_load(Path('web/miner-v2.yaml').read_text())
    assert spec['base_url'] == site, 'The registration file names another address'
    # For some seconds after a release, parts of the network still give the old version or a 404.
    seen = 0
    for _ in range(40):
        status, reply, _, _ = get(site + '/v1/health')
        seen = seen + 1 if status == 200 and reply.get('commit') == commit else 0
        if seen == 5:
            break
        time.sleep(3)
    problems = [] if seen == 5 else [f"the site reports commit {reply.get('commit')} (HTTP {status})"]
    for name in ('miner-v1.yaml', 'miner-v2.yaml'):
        try:
            with urllib.request.urlopen(urllib.request.Request(f'{site}/{name}', headers={'User-Agent': 'intelmesh-release-health'}), timeout=30) as reply:
                same = hashlib.sha256(reply.read()).digest() == hashlib.sha256((Path('web') / name).read_bytes()).digest()
        except OSError as error:
            same = print(name, error)
        if not same:
            problems.append(name + ' is missing or changed')
    missed = [i for i in QUESTIONS if not (line(spec, i, 0)['answered'] or line(spec, i, 1)['answered'])]
    print(f'{len(QUESTIONS) - len(missed)} of {len(QUESTIONS)} question types answered', missed or '')
    if len(missed) * 10 > len(QUESTIONS):
        problems.append('too many question types without an answer')
    print('\n'.join('UNHEALTHY ' + p for p in problems) or 'HEALTHY ' + commit)
    return bool(problems)


if __name__ == '__main__':
    sys.exit(main(sys.argv[1].rstrip('/'), sys.argv[2]))
