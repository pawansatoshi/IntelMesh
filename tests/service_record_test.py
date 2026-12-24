"""The report must count misses and never hide them. Usage: python tests/service_record_test.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / 'scripts'))
from service_record import high, report

base = {'at': '2026-12-24T06:00:00+00:00', 'run': '1', 'commit': 'abcdef0123', 'intent': 'A', 'question': {}, 'status': 200, 'answered': True, 'ms': 1000, 'verification': 'corroborated', 'error': None}
rows = [base, {**base, 'ms': 3000, 'verification': 'single_source'}, {**base, 'run': '2', 'status': 503, 'answered': False, 'ms': 9000, 'verification': None, 'error': 'no_source'}, {**base, 'intent': 'B', 'status': 0, 'answered': False, 'commit': None}]
text = report(rows)
assert '| A | 2 of 3 | 2.0 | 3.0 | 1 of 2 |' in text, text
assert '| B | 0 of 1 | none | none | 0 of 0 |' in text, text
assert '| **All** | 2 of 4 |' in text and '4 of our own test calls in 2 runs' in text
assert text.count('\n- ') == 2 and 'HTTP 503 no_source' in text and 'Commits: abcdef0, unknown.' in text
assert high(list(range(1, 101))) == 95 and high([7]) == 7
print('PASS service record report')
