"""Prepare a Season II Part 2 entry for Telegraph's signed submission API.

    python3 packages/submission/entry.py check                         # what each track still lacks
    python3 packages/submission/entry.py message TRACK ITEM ACCOUNT    # the text the wallet signs, valid 10 minutes
    python3 packages/submission/entry.py body TRACK MESSAGE_FILE SIGNATURE_FILE > body.json
    python3 packages/submission/entry.py send TRACK MESSAGE_FILE SIGNATURE_FILE --owner-approved
    python3 packages/submission/entry.py probe                         # reach the API without a valid signature

TRACK is MINER, WASM or EVAL. ITEM is a registration ID (MINER, WASM) or a row hash (EVAL).
The answers come from docs/FORM-TEXT.md. The contact details come only from the environment
(CONTACT_NAME, CONTACT_EMAIL, DISCORD_USERNAME) and must never be committed.
Reference: https://anjoman.ai/docs/using/hackathon-submission-api
"""
import json
import os
import pathlib
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

API = 'https://backend.telegraphprotocol.com/hackathon/signed/'
REPO = 'https://github.com/pawansatoshi/IntelMesh'
FORM = pathlib.Path(__file__).resolve().parents[2] / 'docs/FORM-TEXT.md'
CLOSES = datetime(2027, 1, 1, 23, 59, tzinfo=timezone.utc)
HEADINGS = {'WASM': 'Evaluator adapters', 'MINER': 'Miners', 'EVAL': 'Evaluation material'}
SLUGS = {'Resources & Agriculture': 'resources-and-agriculture', 'Mining & Power': 'mining-and-power',
         'Web3 Native & DeFi': 'web3-defi'}
MISSIONS = {'exchange', 'stablecoin', 'institutional-markets', 'legal', 'conflict-intelligence',
            'resources-and-agriculture', 'consumer-platform', 'commodities', 'personal-agent', 'model-economy',
            'autonomous-systems', 'mining-and-power', 'asset-management', 'web3-defi', 'consumer-automation',
            'business-commerce', 'healthcare-life-sciences', 'science-engineering'}


def labels(track, text=None):
    """Read the bold-label paragraphs of one track."""
    text = text or FORM.read_text()
    section = re.search(rf'^## {HEADINGS[track]}\n(.*?)(?=^## |\Z)', text, re.S | re.M)[1].replace('\n---\n', '\n')
    parts = re.split(r'^\*\*([^*\n]+):\*\*', section, flags=re.M)
    return {k: v.strip() for k, v in zip(parts[1::2], parts[2::2])}


def url(text):
    return re.search(r'https://[^\s)]+', text)[0].rstrip('.')


def join(found, *names):
    return '\n\n'.join(f'{n}: {found[n]}' for n in names)


def answers(track, text=None):
    f = labels(track, text)
    if track == 'EVAL':
        return {'projectName': f['Title'], 'evidence': join(f, 'Checks', 'Review evidence', 'Limits'),
                'demoUrl': url(f['How to repeat it, and demo']),
                'details': {'inventory': join(f, 'Batch IDs', 'Counts', 'Intents', 'Summary', 'Provenance'),
                            'mcp': f['Telegraph MCP request']}}
    names = f['Mission' if track == 'WASM' else 'Missions'].split(', ')
    out = {'projectName': f['Title'], 'githubUrl': REPO, 'demoUrl': url(f['Demo']), 'publicSummary': f['Summary'],
           'missions': [SLUGS.get(n, n.lower().replace(' & ', '-').replace(' ', '-')) for n in names]}
    if track == 'WASM':
        return out | {'accessUrl': url(f['Artifact']), 'howToRun': join(f, 'How to repeat it', 'Compatibility'),
                      'evidence': join(f, 'Evaluation method', 'Integrity safeguards', 'Limits', 'Licences and reused parts', 'Costs'),
                      'details': {'intent': f['Intent family'], 'version': join(f, 'Version', 'Artifact'),
                                  'baseline': f['Baselines'], 'mcp': f['Telegraph MCP request']}}
    return out | {'accessUrl': url(f['Address']), 'liveUrl': url(f['Address']), 'howToRun': f['Address'],
                  'evidence': join(f, 'Tests', 'Version', 'Registration ID', 'Limits', 'Costs'),
                  'details': {'pairs': f['Services and Intents'], 'mcp': f['Telegraph MCP request']}}


def problems(track, a):
    """Everything that would make this entry incomplete or refused."""
    bad = []
    flat = {**{k: v for k, v in a.items() if isinstance(v, str)}, **{f'details.{k}': v for k, v in a['details'].items()}}
    for k, v in flat.items():
        bad += [f'{k}: missing {m}' for m in re.findall(r'\[\[.*?\]\]', v)]
        limit = 500 if k.endswith('Url') else 4000
        if not v or len(v) > limit:
            bad.append(f'{k}: {len(v)} characters, allowed 1 to {limit}')
    if sum(len(v) for v in a['details'].values()) > 20000:
        bad.append('details: over 20000 characters')
    if track != 'EVAL':
        bad += [f'missions: {m} is not a Part 2 mission' for m in a['missions'] if m not in MISSIONS]
    return bad


def message(track, item, account, now=None, action='submit'):
    now = now or datetime.now(timezone.utc)
    if track not in HEADINGS:
        raise ValueError('track must be MINER, WASM or EVAL')
    if not re.fullmatch(r'0x[0-9a-fA-F]{40}', account):
        raise ValueError('account must be a wallet address')
    if not re.fullmatch(r'(0x)?[0-9a-fA-F]{64}' if track == 'EVAL' else r'\d+', item):
        raise ValueError('item must be a row hash for EVAL, or a registration ID')
    if now > CLOSES:
        raise ValueError('submissions are closed')
    return '\n'.join(['Telegraph Hackathon S2P2', f'Action: {action}', f'Track: {track}', f'Item: {item}',
                      f'Account: {account}', f'Issued: {now:%Y-%m-%dT%H:%M:%SZ}'])


def body(track, signed, signature, env=os.environ, now=None, text=None):
    now = now or datetime.now(timezone.utc)
    if f'\nTrack: {track}\n' not in signed:
        raise ValueError('the signed message is for another track')
    if not signed.startswith('Telegraph Hackathon S2P2\n') or '\nAction: submit\n' not in signed:
        raise ValueError('the signed message must be a Telegraph Hackathon S2P2 submit message')
    match = re.search(r'^Issued: (.+)$', signed, re.M)
    if not match:
        raise ValueError('the signed message is missing its Issued timestamp')
    issued = datetime.strptime(match[1], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
    if not timedelta(minutes=-1) <= now - issued <= timedelta(minutes=10):
        raise ValueError('the signed message has expired; make and sign a new one')
    if not re.fullmatch(r'0x[0-9a-fA-F]+', signature):
        raise ValueError('the signature must be 0x followed by hex')
    contact = {'contactName': env.get('CONTACT_NAME'), 'contactEmail': env.get('CONTACT_EMAIL'),
               'discordUsername': env.get('DISCORD_USERNAME')}
    if not all(isinstance(v, str) and v.strip() for v in contact.values()):
        raise ValueError('CONTACT_NAME, CONTACT_EMAIL and DISCORD_USERNAME must be set')
    a = answers(track, text)
    if problems(track, a):
        raise ValueError('incomplete entry: ' + '; '.join(problems(track, a)))
    return {'message': signed, 'signature': signature, **contact, **a}


def post(path, data):
    request = urllib.request.Request(API + path, json.dumps(data).encode(), {'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(request, timeout=60) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors='replace')


def main(args):
    command = args[0] if args else 'check'
    if command == 'check':
        for track in HEADINGS:
            found = problems(track, answers(track))
            print(track, 'text complete' if not found else f'{len(found)} open')
            for line in found:
                print('  -', line)
        print('Text only. The API also refuses an item that the signing wallet has not registered or uploaded.')
    elif command == 'message':
        print(message(*args[1:4]), end='')
    elif command in ('body', 'send'):
        read = [pathlib.Path(p).read_text() for p in args[2:4]]
        data = body(args[1], read[0], read[1].strip())
        if command == 'body':
            print(json.dumps(data, indent=1))
        elif '--owner-approved' not in args:
            sys.exit('Not sent. The owner must approve this entry first.')
        else:
            status, reply = post('eval-submissions' if args[1] == 'EVAL' else 'submissions', data)
            saved = json.loads(reply) if status < 300 else {}
            # The saved entry holds contact details, so print only its ID.
            print(status, saved.get('id') if saved else reply[:500])
            sys.exit(status >= 300)
    elif command == 'probe':
        # "list" changes nothing, and this signature belongs to nobody.
        now = datetime.now(timezone.utc)
        text = f'Telegraph Hackathon S2P2\nAction: list\nIssued: {now:%Y-%m-%dT%H:%M:%SZ}'
        for name, sent in (('unreadable signature', '0x00'), ('no fields', None)):
            print(name, *post('submissions/list', {'message': text, 'signature': sent} if sent else {}))
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
