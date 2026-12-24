"""The gate must let the record through and stop everything else. Usage: python tests/low_risk_test.py"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / 'scripts'))
from low_risk import FOLDER, judge
from service_record import QUESTIONS, report

HISTORY, PAGE = FOLDER + 'history.jsonl', FOLDER + 'README.md'


def row(hour, intent='FX_NOW_EUR', **more):
    return {'at': f'2026-12-20T{hour:02}:00:00+00:00', 'run': '1', 'commit': 'abc', 'intent': intent, 'question': QUESTIONS[intent][0], 'status': 200, 'answered': True,
            'ms': 500, 'service_ms': 400, 'stored': 0, 'sources': 2, 'verification': 'corroborated', 'error': None, **more}


def reasons(old, new, changes=(('M', HISTORY), ('M', PAGE)), page=None):
    text = lambda rows: ''.join(json.dumps(r) + '\n' for r in rows)
    files = {HISTORY: text(new), PAGE: page or report(new) + '\n'}
    return judge(changes, {HISTORY: text(old), PAGE: ''}.get, lambda path: files.get(path, ''))


one, two = row(1), row(5)
assert reasons([one], [one, two]) == []
assert reasons([], [one], (('A', HISTORY), ('A', PAGE))) == []
# Results kept from a cycle that could not merge may arrive together with the next ones.
assert reasons([one], [one, two, row(9), row(13)]) == []
stops = {
    'a rewritten result': reasons([one], [{**one, 'ms': 1}, two]),
    'a removed result': reasons([one, two], [one]),
    'two lines for one slot': reasons([one], [one, two, two]),
    'an unknown question': reasons([one], [one, {**two, 'question': {'currency': 'XXX'}}]),
    'a failed call marked as answered': reasons([one], [one, {**two, 'status': 503}]),
    'lines out of order': reasons([two], [two, one]),
    'a time in the future': reasons([one], [one, {**two, 'at': '2099-01-01T00:00:00+00:00'}]),
    'an extra field': reasons([one], [one, {**two, 'note': 'x'}]),
    'a flattering page': reasons([one], [one, two], page='# All good\n'),
    'a deleted page': reasons([one], [one, two], (('M', HISTORY), ('D', PAGE))),
    'nothing at all': reasons([one], [one], ()),
}
for path in ('web/miner-v1.yaml', 'docs/registration/intelmesh-first.yaml', 'miners/kernel.mjs', '.github/workflows/cycle.yml', 'scripts/low_risk.py',
             'scripts/service_record.py', 'package.json', 'packages/submission/entry.py', 'web/index.html', 'docs/live-record/other.md', 'docs/PROGRESS.md'):
    stops['a change to ' + path] = reasons([one], [one, two], (('M', HISTORY), ('M', PAGE), ('M', path)))
missed = [name for name, found in stops.items() if not found]
assert not missed, missed
print('PASS low-risk gate stops', len(stops), 'kinds of change')
