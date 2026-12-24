"""Offline checks for the entry builder. Run: python3 tests/submission.py"""
import pathlib
import sys
from datetime import datetime, timedelta, timezone

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'packages/submission'))
import entry

NOW = datetime(2026, 12, 25, 10, tzinfo=timezone.utc)
WALLET = '0x' + 'ab' * 20
ENV = {'CONTACT_NAME': 'Test Person', 'CONTACT_EMAIL': 'test@example.com', 'DISCORD_USERNAME': 'test'}
TEXT = entry.FORM.read_text()
FILLED = entry.re.sub(r'\[\[.*?\]\] ?', 'filled ', TEXT).replace('**Missions:** filled ', '**Missions:** ')


def refuses(why, call):
    try:
        call()
    except ValueError as e:
        assert why in str(e), (why, str(e))
    else:
        raise AssertionError(f'accepted: {why}')


for track, item in (('MINER', '7001'), ('WASM', '400'), ('EVAL', '0x' + '1f' * 32)):
    answers = entry.answers(track, FILLED)
    assert entry.problems(track, answers) == [], entry.problems(track, answers)
    signed = entry.message(track, item, WALLET, NOW)
    made = entry.body(track, signed, '0x12', ENV, NOW, FILLED)
    assert made['details']['mcp'] and made['contactEmail'] == 'test@example.com'
    # the documented required fields
    if track != 'EVAL':
        assert all(made[k] for k in ('projectName', 'githubUrl', 'accessUrl', 'howToRun', 'evidence', 'publicSummary', 'missions'))
    refuses('expired', lambda: entry.body(track, signed, '0x12', ENV, NOW + timedelta(minutes=11), FILLED))
    refuses('must be set', lambda: entry.body(track, signed, '0x12', {}, NOW, FILLED))
    refuses('0x followed', lambda: entry.body(track, signed, 'hello', ENV, NOW, FILLED))
    other = 'WASM' if track == 'MINER' else 'MINER'
    refuses('another track', lambda: entry.body(other, signed, '0x12', ENV, NOW, FILLED))

assert entry.message('MINER', '7001', WALLET, NOW) == (
    'Telegraph Hackathon S2P2\nAction: submit\nTrack: MINER\nItem: 7001\n'
    f'Account: {WALLET}\nIssued: 2026-12-25T10:00:00Z')
gap = FILLED.replace('**Counts:** We', '**Counts:** [[accepted]] We')
refuses('incomplete', lambda: entry.body('EVAL', entry.message('EVAL', '1f' * 32, WALLET, NOW), '0x12', ENV, NOW, gap))
refuses('closed', lambda: entry.message('MINER', '1', WALLET, datetime(2027, 1, 2, tzinfo=timezone.utc)))
refuses('row hash', lambda: entry.message('EVAL', '12', WALLET, NOW))
refuses('wallet address', lambda: entry.message('MINER', '12', 'me', NOW))
long = entry.answers('MINER', FILLED)
long['evidence'] = 'x' * 4001
assert entry.problems('MINER', long)
print('submission: all checks passed')
