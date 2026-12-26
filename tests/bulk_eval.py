"""Offline tests: no wallet, network, actual signatures or submission."""
import copy
from datetime import datetime, timezone
from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'packages/submission'))
import bulk_eval as b
import entry

C = '0x' + 'ab' * 20
A = '0x' + 'cd' * 20
ENV = {'CONTACT_NAME': 'Fixture', 'CONTACT_EMAIL': 'fixture@example.com', 'DISCORD_USERNAME': 'fixture'}
FORM = entry.FORM.read_text()
NOW = datetime(2026, 12, 26, 10, tzinfo=timezone.utc)


def row(n, status='eligible', **extra):
    return {'row_hash': f'{n:064x}', 'intent_id': 'ACADEMIC_SEARCH_GENERAL', 'status': status, **extra}


def refuses(message, f):
    try:
        f()
    except (ValueError, RuntimeError, OSError) as e:
        assert message in str(e), (message, str(e))
    else:
        raise AssertionError('missing refusal: ' + message)


rows = [row(1), row(2), row(3, 'admitted'), row(4, 'quarantine'), row(5, 'rejected'), row(6, 'superseded')]
p = b.plan(rows, C, A)
assert len(p['rows']) == 2 and p['status_counts']['quarantine'] == 1
assert b.plan(reversed(rows), C, A) == p
b.validate_plan(p)
scoped = b.plan(rows, C, A, hashes=[row(2)['row_hash']])
assert len(scoped['rows']) == 1 and scoped['status_counts']['eligible'] == 2
b.validate_plan(scoped)
refuses('not eligible', lambda: b.plan(rows, C, A, hashes=[row(3)['row_hash']]))
refuses('duplicate', lambda: b.plan([row(1), row(1)], C, A))
ambiguous = b.plan([row(1), dict(row(1, 'rejected'), intent_id='FACT_CHECK_GENERAL'), row(2)], C, A)
assert ambiguous['ambiguous_eligible_rows'] == 1 and len(ambiguous['rows']) == 1
b.validate_plan(ambiguous)
refuses('not eligible', lambda: b.plan([row(1), dict(row(1), intent_id='FACT_CHECK_GENERAL')], C, A, hashes=[row(1)['row_hash']]))
refuses('another wallet', lambda: b.plan([row(1, submitter=A)], C, A))
refuses('invalid row hash', lambda: b.plan([dict(row(1), row_hash='bad')], C, A))
refuses('invalid wallet', lambda: b.plan(rows, 'bad', A))
modified = copy.deepcopy(p)
modified['rows'].pop()
refuses('inventory', lambda: b.validate_plan(modified))

# Keep fixture timestamp deterministic without patching the production function.
original_message, original_body = entry.message, entry.body
entry.message = lambda *args, **kw: original_message(*args, now=NOW, **kw)
entry.body = lambda *args, **kw: original_body(*args, now=NOW, **kw)
sent, pauses, saved = [], [], []
def sign(message, contributor):
    assert contributor == C and 'Account: ' + A in message
    return '0x' + '11' * 65

def send(endpoint, body):
    assert endpoint == 'eval-submissions'
    assert 'exactly one eligible row' in body['details']['inventory']
    assert 'signature' in body and 'MCP' not in body.get('publicSummary','')
    sent.append(body['message'])
    return 201, '{"id":"fixture-' + str(len(sent)) + '"}'

fp = b.digest(b.encode(p))
state = {'version': 1, 'plan_sha256': fp, 'submitted': {}}
def execute(limit=1, sender=send, env=ENV):
    return b.execute(p, fp, state, limit, FORM, env, sign, sender, pauses.append, lambda s: saved.append(copy.deepcopy(s)))

refuses('pilot', lambda: execute(2))
refuses('contact fields', lambda: execute(env={}))
assert not sent
assert execute() == 1 and len(saved) == 1
assert execute(2) == 1 and len(sent) == 2
assert execute() == 0 and pauses == [2.5, 2.5]
for status, label in [(429, 'rate limited'), (409, 'conflict'), (403, 'HTTP 403'), (201, 'ambiguous success')]:
    state['submitted'].clear()
    refuses(label, lambda: execute(sender=lambda *_: (status, '{}')))
    assert not state['submitted']

with tempfile.TemporaryDirectory() as d:
    path = Path(d) / 'plan.json'
    b.private_new(path, b.encode(p))
    assert b.digest(b.read_private(path)) == fp
    refuses('File exists', lambda: b.private_new(path, b'bad'))
    cp = Path(d) / 'checkpoint.json'
    s = b.checkpoint(cp, fp)
    s['submitted'][p['rows'][0]['row_hash']] = 'fixture-id'
    b.save_checkpoint(cp, s)
    assert b.checkpoint(cp, fp) == s
    refuses('different plan', lambda: b.checkpoint(cp, '0' * 64))
print('bulk EVAL: plan, privacy, pilot, resume, duplicate, rate-limit and failure controls passed')
