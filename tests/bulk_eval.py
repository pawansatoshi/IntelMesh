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

# Keep fixture timestamp deterministic without patching the production function permanently.
import http.client
original_message, original_body = entry.message, entry.body
try:
    entry.message = lambda *args, **kw: original_message(*args, now=NOW, **kw)
    entry.body = lambda *args, **kw: original_body(*args, now=NOW, **kw)
    sent, pauses, saved = [], [], []
    def sign(message, contributor):
        assert contributor == C and 'Account: ' + A in message
        return '0x' + '11' * 65

    def send(endpoint, body):
        assert endpoint == 'eval-submissions'
        assert 'exactly one eligible row' in body['details']['inventory']
        assert 'signature' in body and 'MCP' not in body.get('publicSummary', '')
        sent.append(body['message'])
        return 201, '{"id":"fixture-' + str(len(sent)) + '"}'

    # Exclusion filters
    excl_i = b.plan(rows + [dict(row(7), intent_id='FACT_CHECK_GENERAL')], C, A, exclude_intents=['ACADEMIC_SEARCH_GENERAL'])
    assert [r['intent_id'] for r in excl_i['rows']] == ['FACT_CHECK_GENERAL']
    b.validate_plan(excl_i)
    excl_h = b.plan(rows, C, A, exclude_hashes=[row(1)['row_hash']])
    assert [r['row_hash'] for r in excl_h['rows']] == [b.row_hash(row(2)['row_hash'])]
    b.validate_plan(excl_h)

    fp = b.digest(b.encode(p))
    state = {'version': 1, 'plan_sha256': fp, 'submitted': {}}
    def execute(limit=1, sender=send, env=ENV, signer_fn=sign):
        return b.execute(p, fp, state, limit, FORM, env, signer_fn, sender, pauses.append, lambda s: saved.append(copy.deepcopy(s)))

    refuses('pilot', lambda: execute(2))
    refuses('contact fields', lambda: execute(env={}))
    refuses('contact fields', lambda: execute(env={'CONTACT_NAME': ' ', 'CONTACT_EMAIL': 'a@b.c', 'DISCORD_USERNAME': 'd'}))
    assert not sent
    assert execute() == 1 and len(saved) == 2 and not state.get('pending')
    assert execute(2) == 1 and len(sent) == 2 and not state.get('pending')
    assert execute() == 0 and pauses == [2.5, 2.5]

    # 429 clears pending cleanly; ambiguous outcomes retain pending and block resume
    state['submitted'].clear()
    refuses('rate limited', lambda: execute(sender=lambda *_: (429, '{}')))
    assert not state['submitted'] and not state.get('pending')

    for status, label in [(409, 'conflict'), (403, 'HTTP 403'), (502, 'HTTP 502'), (201, 'ambiguous success'), (201, 'invalid saved entry id')]:
        state = {'version': 1, 'plan_sha256': fp, 'submitted': {}}
        reply_body = '{"id": true}' if label == 'invalid saved entry id' else '{}'
        refuses(label, lambda: execute(sender=lambda *_: (status, reply_body)))
        assert not state['submitted'] and state.get('pending', {}).get('row_hash') == b.row_hash(row(1)['row_hash'])
        refuses('unresolved pending row', lambda: execute())

    for exc_cls in (OSError, TimeoutError, http.client.IncompleteRead):
        state = {'version': 1, 'plan_sha256': fp, 'submitted': {}}
        def fail_send(*_, _exc=exc_cls):
            raise _exc(b'x') if _exc is http.client.IncompleteRead else _exc('boom')
        refuses('ambiguous network outcome', lambda: execute(sender=fail_send))
        assert state.get('pending', {}).get('row_hash') == b.row_hash(row(1)['row_hash'])

    # Oversized inventory rejected by body_for() BEFORE invoking signer
    sign_calls = []
    pad = 3900 - len(entry.answers('EVAL', FORM)['details']['inventory'])
    huge_form = FORM.replace('**Summary:** Each pair', '**Summary:** ' + ('x' * pad) + ' Each pair', 1)
    assert not entry.problems('EVAL', entry.answers('EVAL', huge_form))
    state = {'version': 1, 'plan_sha256': fp, 'submitted': {}}
    refuses('exceeds documented limits', lambda: b.execute(p, fp, state, 1, huge_form, ENV, lambda *_: sign_calls.append(1) or '0x' + '11' * 65, send, pauses.append, lambda *_: None))
    assert not sign_calls

    with tempfile.TemporaryDirectory() as d:
        path = Path(d) / 'plan.json'
        b.private_new(path, b.encode(p))
        assert b.digest(b.read_private(path)) == fp
        refuses('File exists', lambda: b.private_new(path, b'bad'))
        # Refuse symlink and world-readable file
        link = Path(d) / 'link.json'
        link.symlink_to(path)
        try:
            b.read_private(link)
        except OSError:
            pass
        else:
            raise AssertionError('symlink was not rejected')
        open_file = Path(d) / 'open.json'
        open_file.write_text('{}')
        open_file.chmod(0o644)
        refuses('chmod 600', lambda: b.read_private(open_file))
        # Hash exclusion file parsing (newline + comments + checkpoint JSON)
        hf = Path(d) / 'hashes.txt'
        b.private_new(hf, (f"# comment\n{row(1)['row_hash']}\n\n").encode())
        assert b.load_hashes_file(hf) == [b.row_hash(row(1)['row_hash'])]
        cp = Path(d) / 'checkpoint.json'
        s = b.checkpoint(cp, fp)
        s['submitted'][p['rows'][0]['row_hash']] = 'fixture-id'
        # Pre-existing stale .tmp must not block checkpoint save
        (Path(d) / 'checkpoint.json.tmp').write_text('stale')
        b.save_checkpoint(cp, s)
        assert b.checkpoint(cp, fp) == s
        assert b.load_hashes_file(cp) == [p['rows'][0]['row_hash']]
        refuses('different plan', lambda: b.checkpoint(cp, '0' * 64))
finally:
    entry.message, entry.body = original_message, original_body
print('bulk EVAL: plan, exclusion, privacy, symlink, pilot, pending, resume, duplicate, rate-limit and failure controls passed')
