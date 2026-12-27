"""Prepare eligible EVAL rows for owner-run signed submissions.

Default operation is read-only planning. No secrets are read or stored by this
module. Execution is opt-in and requires an independently confirmed Part 2
signing format, an approved plan digest, and a trusted local signer.
"""
import argparse
import collections
from datetime import datetime, timezone
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import stat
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


def load_hashes_file(path):
    """Read row hashes from a newline-delimited file or a JSON list/checkpoint."""
    raw = read_private(Path(path)).decode()
    stripped = raw.strip()
    if not stripped:
        return []
    if stripped[0] in ('{', '['):
        parsed = json.loads(stripped)
        if isinstance(parsed, dict) and isinstance(parsed.get('submitted'), dict):
            return sorted({row_hash(h) for h in parsed['submitted']})
        if isinstance(parsed, list):
            return sorted({row_hash(h) for h in parsed})
        raise ValueError('unsupported hash exclusion JSON format')
    items = []
    for line in raw.splitlines():
        token = line.strip()
        if not token or token.startswith('#'):
            continue
        items.append(row_hash(token))
    return sorted(set(items))


def plan(rows, contributor, account, intents=(), hashes=(), exclude_intents=(), exclude_hashes=()):
    contributor, account = address(contributor), address(account)
    intents = sorted(set(intents))
    hashes = sorted({row_hash(h) for h in hashes})
    exclude_intents = sorted(set(exclude_intents))
    exclude_hashes = sorted({row_hash(h) for h in exclude_hashes})
    if any(not isinstance(i, str) or not INTENT.fullmatch(i) for i in (*intents, *exclude_intents)):
        raise ValueError('invalid intent filter')
    excluded_intent_set, excluded_hash_set = set(exclude_intents), set(exclude_hashes)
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
    non_ambiguous = [r for r in candidates if by_hash[r['row_hash']] == 1]
    selected = [r for r in non_ambiguous if
                (not intents or r['intent_id'] in intents) and
                (not hashes or r['row_hash'] in hashes) and
                r['intent_id'] not in excluded_intent_set and
                r['row_hash'] not in excluded_hash_set]
    if hashes and {r['row_hash'] for r in selected} != set(hashes):
        raise ValueError('requested row is not eligible or not in scope')
    scope = {'intents': intents, 'row_hashes': hashes}
    if exclude_intents or exclude_hashes:
        scope['excluded_intents'] = exclude_intents
        scope['excluded_row_hashes'] = exclude_hashes
    return {'version': VERSION, 'contributor': contributor, 'account': account,
            'status_counts': dict(sorted(counts.items())), 'ambiguous_eligible_rows': ambiguous,
            'scope': scope,
            'rows': sorted(selected, key=lambda r: (r['intent_id'], r['row_hash']))}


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
    flags = os.O_RDONLY | getattr(os, 'O_NOFOLLOW', 0)
    fd = os.open(path, flags)
    with os.fdopen(fd, 'rb') as file:
        st = os.fstat(file.fileno())
        if not stat.S_ISREG(st.st_mode):
            raise ValueError('plan/checkpoint must be a regular file')
        if st.st_mode & 0o077:
            raise ValueError('plan/checkpoint must have owner-only permissions (chmod 600)')
        return file.read()


def validate_plan(document):
    if document.get('version') != VERSION or not isinstance(document.get('rows'), list):
        raise ValueError('unsupported plan')
    counts = document.get('status_counts')
    if not isinstance(counts, dict) or any(type(v) is not int or v < 0 for v in counts.values()):
        raise ValueError('bad plan counts')
    scope = document.get('scope')
    if not isinstance(scope, dict) or not isinstance(scope.get('intents'), list) or not isinstance(scope.get('row_hashes'), list):
        raise ValueError('invalid scope')
    ex_intents = scope.get('excluded_intents', [])
    ex_hashes = scope.get('excluded_row_hashes', [])
    if not isinstance(ex_intents, list) or not isinstance(ex_hashes, list):
        raise ValueError('invalid exclusion scope')
    rebuilt = plan([dict(r, status='eligible') for r in document['rows']],
                   document['contributor'], document['account'],
                   scope['intents'], scope['row_hashes'], ex_intents, ex_hashes)
    n = len(rebuilt['rows'])
    ambiguous = document.get('ambiguous_eligible_rows')
    if type(ambiguous) is not int or ambiguous < 0:
        raise ValueError('invalid ambiguous row count')
    has_filter = bool(scope['intents'] or scope['row_hashes'] or ex_intents or ex_hashes)
    if (rebuilt['rows'] != document['rows'] or rebuilt['scope'] != scope or counts.get('eligible', 0) < n + ambiguous
            or (not has_filter and counts.get('eligible', 0) != n + ambiguous)):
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
    try:
        result = subprocess.run(command, input=message, text=True, capture_output=True,
                                check=False, timeout=90)
    except subprocess.TimeoutExpired:
        raise ValueError('local signer timed out; no submission sent') from None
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


def _validate_checkpoint_state(state, fingerprint):
    if state.get('version') != VERSION or state.get('plan_sha256') != fingerprint or not isinstance(state.get('submitted'), dict):
        raise ValueError('checkpoint belongs to a different plan')
    for k, v in state['submitted'].items():
        if row_hash(k) != k:
            raise ValueError('checkpoint submitted keys must be canonical lowercase 0x hashes')
        if not isinstance(v, (str, int)) or isinstance(v, bool) or not str(v):
            raise ValueError('invalid saved entry id in checkpoint')
    pending = state.get('pending')
    if pending is not None:
        if not isinstance(pending, dict):
            raise ValueError('invalid pending entry in checkpoint')
        ph = row_hash(pending.get('row_hash'))
        if ph != pending.get('row_hash'):
            raise ValueError('checkpoint pending row_hash must be canonical lowercase 0x hash')
        if ph in state['submitted']:
            raise ValueError('checkpoint pending row_hash is already recorded in submitted')
        if not isinstance(pending.get('intent_id'), str) or not INTENT.fullmatch(pending['intent_id']):
            raise ValueError('invalid pending intent in checkpoint')
    return state


def checkpoint(path, fingerprint):
    if not path.exists():
        private_new(path, encode({'version': VERSION, 'plan_sha256': fingerprint, 'submitted': {}}))
    state = json.loads(read_private(path))
    return _validate_checkpoint_state(state, fingerprint)


def save_checkpoint(path, state):
    tmp = path.with_name(f'.{path.name}.{os.getpid()}.{time.time_ns()}.tmp')
    try:
        private_new(tmp, encode(state))
        os.replace(tmp, path)
    except Exception:
        if tmp.exists():
            try:
                tmp.unlink()
            except OSError:
                pass
        raise
    try:
        dir_fd = os.open(path.parent, os.O_RDONLY)
        try:
            os.fsync(dir_fd)
        finally:
            os.close(dir_fd)
    except OSError:
        pass


def execute(document, fingerprint, state, limit, form, env, sign, send, sleep, persist, progress=None):
    """Send sequentially; never retry an ambiguous outcome. Injectable for offline tests."""
    validate_plan(document)
    allowed = {r['row_hash'] for r in document['rows']}
    _validate_checkpoint_state(state, fingerprint)
    if state.get('pending'):
        p = state['pending']
        raise RuntimeError(f"unresolved pending row {p['row_hash']} ({p['intent_id']}); reconcile My submissions before resuming")
    if not allowed:
        raise ValueError('no eligible candidates')
    if not set(state['submitted']).issubset(allowed):
        raise ValueError('checkpoint contains an unknown row')
    if limit > 1 and not state['submitted']:
        raise ValueError('a successful one-row pilot is required before a batch')
    if not all(isinstance(env.get(k), str) and env[k].strip() for k in ('CONTACT_NAME', 'CONTACT_EMAIL', 'DISCORD_USERNAME')):
        raise ValueError('contact fields must be set locally')
    if entry.problems('EVAL', entry.answers('EVAL', form)):
        raise ValueError('submission documentation is incomplete')
    remaining = [r for r in document['rows'] if r['row_hash'] not in state['submitted']]
    if remaining:
        longest = max(remaining, key=lambda r: len(r['intent_id']))
        probe_msg = entry.message('EVAL', longest['row_hash'], document['account'])
        body_for(longest, document, probe_msg, '0x' + '00' * 65, env, form)
    total = len(remaining)
    result = 0
    for row in remaining:
        h = row['row_hash']
        intent_id = row['intent_id']
        if result >= limit:
            break
        if progress:
            progress(result + 1, min(limit, total), h, intent_id)
        message = entry.message('EVAL', h, document['account'])
        # The signature is immediately sent, never stored or printed.
        signature = sign(message, document['contributor'])
        data = body_for(row, document, message, signature, env, form)
        state['pending'] = {'row_hash': h, 'intent_id': intent_id,
                            'started_at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}
        persist(state)
        try:
            status, response = send('eval-submissions', data)
        except (OSError, TimeoutError, http.client.HTTPException):
            raise RuntimeError(f'ambiguous network outcome for {h} ({intent_id}); check My submissions before resuming') from None
        finally:
            sleep(INTERVAL)
        if status == 429:
            state.pop('pending', None)
            persist(state)
            raise RuntimeError(f'rate limited on {h} ({intent_id}); wait and review before resuming')
        if status == 409:
            raise RuntimeError(f'row conflict/already submitted for {h} ({intent_id}); reconcile My submissions before resuming')
        if not 200 <= status < 300:
            raise RuntimeError(f'submission stopped at HTTP {status} for {h} ({intent_id}); review without printing response')
        try:
            saved = json.loads(response)['id']
        except (ValueError, KeyError, TypeError):
            raise RuntimeError(f'ambiguous success response for {h} ({intent_id}); check My submissions before resuming') from None
        if not isinstance(saved, (str, int)) or isinstance(saved, bool) or not str(saved):
            raise RuntimeError(f'invalid saved entry id for {h} ({intent_id}); reconcile My submissions')
        state['submitted'][h] = saved
        state.pop('pending', None)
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
    prepare.add_argument('--exclude-intent', action='append', default=[], help='exclude intents (e.g., already saved via portal)')
    prepare.add_argument('--exclude-hashes-file', type=Path, help='private file (0600) of hashes or checkpoint JSON to exclude')
    run = commands.add_parser('apply', help='owner-run only after pilot and signing confirmation')
    run.add_argument('--plan', type=Path, required=True)
    run.add_argument('--checkpoint', type=Path, required=True)
    run.add_argument('--approved-plan-sha256', required=True)
    run.add_argument('--owner-approved', action='store_true')
    run.add_argument('--confirmed-part2-signing', action='store_true')
    run.add_argument('--confirm-different-account', action='store_true')
    run.add_argument('--dry-run', action='store_true', help='validate plan, checkpoint, fields and live eligibility without signing or sending')
    run.add_argument('--limit', type=int, default=1)
    run.add_argument('--signer', nargs='+', help='trusted local signer executable and arguments')
    args = parser.parse_args()
    if args.command == 'plan':
        ex_hashes = load_hashes_file(args.exclude_hashes_file) if args.exclude_hashes_file else []
        contributor, account = address(args.contributor), address(args.account)
        if contributor != account:
            print('Warning: target account differs from contributor wallet; verify ownership before applying.', file=sys.stderr)
        document = plan(pool.mine(contributor), contributor, account,
                        args.intent, args.row_hash, args.exclude_intent, ex_hashes)
        raw = encode(document)
        private_new(args.out, raw)
        print('Selected eligible:', len(document['rows']), 'ambiguous eligible withheld:', document['ambiguous_eligible_rows'],
              'excluded:', len(args.exclude_intent) and f'intents={len(args.exclude_intent)}' or 0,
              'excluded_hashes:', len(ex_hashes), 'pool status:', document['status_counts'])
        print('Plan SHA-256:', digest(raw))
        return
    if not 1 <= args.limit <= 5000:
        raise ValueError('invalid request limit')
    raw = read_private(args.plan)
    fingerprint = digest(raw)
    if fingerprint != args.approved_plan_sha256.strip().lower():
        raise ValueError('plan digest does not match approval')
    document = json.loads(raw)
    validate_plan(document)
    if document['account'] != document['contributor'] and not args.confirm_different_account:
        raise ValueError('account differs from contributor; pass --confirm-different-account after verifying ownership')
    form = entry.FORM.read_text()
    # Recheck all approved candidates against current public status to prevent
    # a stale manifest from submitting a row that has since become ineligible.
    live = plan(pool.mine(document['contributor']), document['contributor'], document['account'])
    live_rows = {(r['row_hash'], r['intent_id']) for r in live['rows']}
    if any((r['row_hash'], r['intent_id']) not in live_rows for r in document['rows']):
        raise ValueError('eligibility changed; create and review a fresh plan')
    if args.dry_run:
        state = _validate_checkpoint_state(json.loads(read_private(args.checkpoint)), fingerprint) if args.checkpoint.exists() else {'version': VERSION, 'plan_sha256': fingerprint, 'submitted': {}}
        if state.get('pending'):
            p = state['pending']
            raise RuntimeError(f"unresolved pending row {p['row_hash']} ({p['intent_id']}); reconcile My submissions before resuming")
        if not all(isinstance(os.environ.get(k), str) and os.environ[k].strip() for k in ('CONTACT_NAME', 'CONTACT_EMAIL', 'DISCORD_USERNAME')):
            raise ValueError('contact fields must be set locally')
        remaining = [r for r in document['rows'] if r['row_hash'] not in state['submitted']]
        if remaining:
            longest = max(remaining, key=lambda r: len(r['intent_id']))
            body_for(longest, document, entry.message('EVAL', longest['row_hash'], document['account']), '0x' + '00' * 65, os.environ, form)
        eta_min = round(min(args.limit, len(remaining)) * INTERVAL / 60, 1)
        print(f'DRY RUN OK: remaining={len(remaining)} submitted={len(state["submitted"])} batch={min(args.limit, len(remaining))} min_eta={eta_min}m')
        return
    if not args.owner_approved or not args.confirmed_part2_signing:
        raise ValueError('explicit owner approval and confirmed Part 2 signing format required')
    if not args.signer:
        raise ValueError('--signer is required unless --dry-run is set')
    lock = args.checkpoint.with_name(args.checkpoint.name + '.lock')
    lock_meta = encode({'pid': os.getpid(), 'plan_sha256': fingerprint,
                        'started_at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')})
    try:
        private_new(lock, lock_meta)
    except FileExistsError:
        raise RuntimeError(f'lock file exists ({lock}); inspect it and reconcile My submissions before manual cleanup') from None
    clean_exit = False
    try:
        state = checkpoint(args.checkpoint, fingerprint)
        result = execute(document, fingerprint, state, args.limit, form, os.environ,
                         lambda m, w: signer(args.signer, m, w), entry.post, time.sleep,
                         lambda s: save_checkpoint(args.checkpoint, s),
                         progress=lambda i, n, h, intent: print(f'[{i}/{n}] {intent} {h[:12]}...', file=sys.stderr, flush=True))
        print('Newly submitted:', result, 'checkpoint total:', len(state['submitted']))
        clean_exit = True
    finally:
        # Preserve the lockfile after an error so ambiguous/interrupted runs are reconciled manually.
        if clean_exit and lock.exists():
            lock.unlink()


if __name__ == '__main__':
    try:
        main()
    except FileNotFoundError as exc:
        print(f'Missing file: {exc.filename}', file=sys.stderr)
        sys.exit(1)
    except FileExistsError as exc:
        print(f'Refusing to overwrite existing file: {exc.filename}', file=sys.stderr)
        sys.exit(1)
    except (ValueError, RuntimeError, OSError, KeyError) as exc:
        # Never display signer output, HTTP responses or secrets.
        print(str(exc) if isinstance(exc, (ValueError, RuntimeError)) else 'Operation failed; inspect locally.', file=sys.stderr)
        sys.exit(1)
