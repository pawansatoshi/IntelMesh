"""Prepare eligible EVAL rows for owner-run signed submissions.

Default operation is read-only planning. No secrets are read or stored by this
module. Execution is opt-in and requires an independently confirmed Part 2
signing format, an approved plan digest, and a trusted local signer.
"""
import argparse
import collections
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time

import entry

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'evaluation-material'))
import pool

ADDRESS = re.compile(r'0x[0-9a-fA-F]{40}\Z')
HASH = re.compile(r'(?:0x)?[0-9a-fA-F]{64}\Z')
INTENT = re.compile(r'[A-Z][A-Z0-9_]{1,127}\Z')
VERSION = 1
INTERVAL = 2.5  # at most 24 requests/minute, below documented 30


def address(value):
    if not isinstance(value, str) or not ADDRESS.fullmatch(value):
        raise ValueError('invalid wallet address')
    return value.lower()


def row_hash(value):
    if not isinstance(value, str) or not HASH.fullmatch(value):
        raise ValueError('invalid row hash')
    return '0x' + value.removeprefix('0x').lower()


def plan(rows, contributor, account, intents=(), hashes=()):
    contributor, account = address(contributor), address(account)
    intents = sorted(set(intents))
    hashes = sorted({row_hash(h) for h in hashes})
    if any(not isinstance(i, str) or not INTENT.fullmatch(i) for i in intents):
        raise ValueError('invalid intent filter')
    counts, seen, candidates = collections.Counter(), set(), []
    by_hash = collections.Counter()
    for row in rows:
        h = row_hash(row.get('row_hash'))
        intent, status = row.get('intent_id'), row.get('status')
        if not isinstance(intent, str) or not INTENT.fullmatch(intent):
            raise ValueError('invalid intent')
        if not isinstance(status, str) or not status:
            raise ValueError('invalid row status')
        key = (h, intent)
        if key in seen:
            raise ValueError('duplicate row hash and intent; reconcile before planning')
        seen.add(key)
        by_hash[h] += 1
        if row.get('submitter') and address(row['submitter']) != contributor:
            raise ValueError('row belongs to another wallet')
        counts[status] += 1
        if status == 'eligible':
            candidates.append({'row_hash': h, 'intent_id': intent})
    # The documented API identifies EVAL by hash alone. If a hash occurs under
    # more than one intent, withhold every occurrence rather than guess ownership.
    ambiguous = sum(1 for r in candidates if by_hash[r['row_hash']] > 1)
    candidates = [r for r in candidates if by_hash[r['row_hash']] == 1 and
                  (not intents or r['intent_id'] in intents) and (not hashes or r['row_hash'] in hashes)]
    if hashes and {r['row_hash'] for r in candidates} != set(hashes):
        raise ValueError('requested row is not eligible or not in scope')
    return {'version': VERSION, 'contributor': contributor, 'account': account,
            'status_counts': dict(sorted(counts.items())), 'ambiguous_eligible_rows': ambiguous, 'scope': {'intents': intents, 'row_hashes': hashes},
            'rows': sorted(candidates, key=lambda r: (r['intent_id'], r['row_hash']))}


def encode(document):
    return (json.dumps(document, sort_keys=True, indent=2) + '\n').encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def private_new(path, data):
    # Exclusive creation, no accidental overwrite, private permissions.
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'wb') as file:
        file.write(data)
        file.flush()
        os.fsync(file.fileno())


def read_private(path):
    if path.stat().st_mode & 0o077:
        raise ValueError('plan/checkpoint must have owner-only permissions (chmod 600)')
    return path.read_bytes()


def validate_plan(document):
    if document.get('version') != VERSION or not isinstance(document.get('rows'), list):
        raise ValueError('unsupported plan')
    counts = document.get('status_counts')
    if not isinstance(counts, dict) or any(type(v) is not int or v < 0 for v in counts.values()):
        raise ValueError('bad plan counts')
    scope = document.get('scope')
    if not isinstance(scope, dict) or not isinstance(scope.get('intents'), list) or not isinstance(scope.get('row_hashes'), list):
        raise ValueError('invalid scope')
    rebuilt = plan([dict(r, status='eligible') for r in document['rows']],
                   document['contributor'], document['account'], scope['intents'], scope['row_hashes'])
    n = len(rebuilt['rows'])
    ambiguous = document.get('ambiguous_eligible_rows')
    if type(ambiguous) is not int or ambiguous < 0:
        raise ValueError('invalid ambiguous row count')
    if (rebuilt['rows'] != document['rows'] or rebuilt['scope'] != scope or counts.get('eligible', 0) < n + ambiguous
            or (not any(scope.values()) and counts.get('eligible', 0) != n + ambiguous)):
        raise ValueError('invalid candidate inventory')
    if document['contributor'] != rebuilt['contributor'] or document['account'] != rebuilt['account']:
        raise ValueError('invalid plan wallet')


def signer(command, message, contributor):
    # A local, explicitly configured signer reads the message on stdin and
    # returns only {"signature":"0x..."}. No private key is accepted by this CLI.
    try:
        from eth_account import Account
        from eth_account.messages import encode_defunct
    except ImportError:
        raise ValueError('install the documented local signer verification dependency first') from None
    result = subprocess.run(command, input=message, text=True, capture_output=True,
                            check=False, timeout=90)
    if result.returncode or len(result.stdout) > 4096:
        raise ValueError('local signer failed; no submission sent')
    try:
        sig = json.loads(result.stdout)['signature']
    except (ValueError, KeyError, TypeError):
        raise ValueError('local signer returned invalid output') from None
    if not isinstance(sig, str) or not re.fullmatch(r'0x[0-9a-fA-F]{130}', sig):
        raise ValueError('unsupported signature format')
    try:
        recovered = address(Account.recover_message(encode_defunct(text=message), signature=sig))
    except Exception:
        raise ValueError('signature could not be verified locally') from None
    if recovered != contributor:
        raise ValueError('signature belongs to wrong contributor')
    return sig


def body_for(row, document, message, signature, env, form):
    body = entry.body('EVAL', message, signature, env=env, text=form)
    body['details']['inventory'] = (
        'This entry covers exactly one eligible row: ' + row['row_hash'] +
        ' (' + row['intent_id'] + '). The following portfolio information is context only; '
        'it does not claim other rows are submitted by this entry.\n\n' +
        body['details']['inventory'])
    if entry.problems('EVAL', body):
        raise ValueError('entry exceeds documented limits or is incomplete')
    return body


def checkpoint(path, fingerprint):
    if not path.exists():
        private_new(path, encode({'version': VERSION, 'plan_sha256': fingerprint, 'submitted': {}}))
    state = json.loads(read_private(path))
    if state.get('version') != VERSION or state.get('plan_sha256') != fingerprint or not isinstance(state.get('submitted'), dict):
        raise ValueError('checkpoint belongs to a different plan')
    return state


def save_checkpoint(path, state):
    tmp = path.with_name(path.name + '.tmp')
    private_new(tmp, encode(state))
    os.replace(tmp, path)


def execute(document, fingerprint, state, limit, form, env, sign, send, sleep, persist):
    """Send sequentially; never retry an ambiguous outcome. Injectable for offline tests."""
    validate_plan(document)
    allowed = {r['row_hash'] for r in document['rows']}
    if state.get('plan_sha256') != fingerprint:
        raise ValueError('checkpoint belongs to a different plan')
    if not allowed:
        raise ValueError('no eligible candidates')
    if not set(state['submitted']).issubset(allowed):
        raise ValueError('checkpoint contains an unknown row')
    if limit > 1 and not state['submitted']:
        raise ValueError('a successful one-row pilot is required before a batch')
    if not all(env.get(k) for k in ('CONTACT_NAME', 'CONTACT_EMAIL', 'DISCORD_USERNAME')):
        raise ValueError('contact fields must be set locally')
    if entry.problems('EVAL', entry.answers('EVAL', form)):
        raise ValueError('submission documentation is incomplete')
    result = 0
    for row in document['rows']:
        h = row['row_hash']
        if h in state['submitted']:
            continue
        if result >= limit:
            break
        message = entry.message('EVAL', h, document['account'])
        # The signature is immediately sent, never stored or printed.
        signature = sign(message, document['contributor'])
        data = body_for(row, document, message, signature, env, form)
        try:
            status, response = send('eval-submissions', data)
        except (OSError, TimeoutError):
            raise RuntimeError('ambiguous network outcome; check My submissions before resuming') from None
        finally:
            sleep(INTERVAL)
        if status == 429:
            raise RuntimeError('rate limited; wait and review before resuming')
        if status == 409:
            raise RuntimeError('row conflict/already submitted; reconcile My submissions before resuming')
        if not 200 <= status < 300:
            raise RuntimeError(f'submission stopped at HTTP {status}; review without printing response')
        try:
            saved = json.loads(response)['id']
        except (ValueError, KeyError, TypeError):
            raise RuntimeError('ambiguous success response; check My submissions before resuming') from None
        if not isinstance(saved, (str, int)) or isinstance(saved, bool) or not str(saved):
            raise RuntimeError('invalid saved entry id; reconcile My submissions')
        state['submitted'][h] = saved
        persist(state)
        result += 1
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    prepare = commands.add_parser('plan', help='read pool status; never submit')
    prepare.add_argument('--contributor', required=True)
    prepare.add_argument('--account', required=True)
    prepare.add_argument('--out', type=Path, required=True)
    prepare.add_argument('--intent', action='append', default=[], help='restrict to reviewed canonical intents')
    prepare.add_argument('--row-hash', action='append', default=[], help='restrict to reviewed eligible row hashes')
    run = commands.add_parser('apply', help='owner-run only after pilot and signing confirmation')
    run.add_argument('--plan', type=Path, required=True)
    run.add_argument('--checkpoint', type=Path, required=True)
    run.add_argument('--approved-plan-sha256', required=True)
    run.add_argument('--owner-approved', action='store_true')
    run.add_argument('--confirmed-part2-signing', action='store_true')
    run.add_argument('--limit', type=int, default=1)
    run.add_argument('--signer', nargs='+', required=True, help='trusted local signer executable and arguments')
    args = parser.parse_args()
    if args.command == 'plan':
        document = plan(pool.mine(address(args.contributor)), args.contributor, args.account, args.intent, args.row_hash)
        raw = encode(document)
        private_new(args.out, raw)
        print('Selected eligible:', len(document['rows']), 'ambiguous eligible withheld:', document['ambiguous_eligible_rows'], 'pool status:', document['status_counts'])
        print('Plan SHA-256:', digest(raw))
        return
    if not args.owner_approved or not args.confirmed_part2_signing:
        raise ValueError('explicit owner approval and confirmed Part 2 signing format required')
    if not 1 <= args.limit <= 5000:
        raise ValueError('invalid request limit')
    raw = read_private(args.plan)
    fingerprint = digest(raw)
    if fingerprint != args.approved_plan_sha256:
        raise ValueError('plan digest does not match approval')
    document = json.loads(raw)
    validate_plan(document)
    # Recheck all approved candidates against current public status to prevent
    # a stale manifest from submitting a row that has since become ineligible.
    live = plan(pool.mine(document['contributor']), document['contributor'], document['account'])
    live_rows = {(r['row_hash'], r['intent_id']) for r in live['rows']}
    if any((r['row_hash'], r['intent_id']) not in live_rows for r in document['rows']):
        raise ValueError('eligibility changed; create and review a fresh plan')
    form = entry.FORM.read_text()
    lock = args.checkpoint.with_name(args.checkpoint.name + '.lock')
    private_new(lock, b'owner-run in progress\n')
    try:
        state = checkpoint(args.checkpoint, fingerprint)
        result = execute(document, fingerprint, state, args.limit, form, os.environ,
                         lambda m, w: signer(args.signer, m, w), entry.post, time.sleep,
                         lambda s: save_checkpoint(args.checkpoint, s))
        print('Newly submitted:', result, 'checkpoint total:', len(state['submitted']))
    finally:
        lock.unlink()


if __name__ == '__main__':
    try:
        main()
    except (ValueError, RuntimeError, OSError, KeyError) as exc:
        # Never display signer output, HTTP responses or secrets.
        print(str(exc) if isinstance(exc, (ValueError, RuntimeError)) else 'Operation failed; inspect locally.', file=sys.stderr)
        sys.exit(1)
