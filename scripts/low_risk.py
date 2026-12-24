"""Decide whether an automatic change may be merged without a person.

    python scripts/low_risk.py BASE HEAD        exits with 0 only if every changed file is on the list below and passes its rule

Everything that is not listed is high-risk and waits for a person: registration files, endpoint contracts, services,
workflows, permissions, dependencies, evaluation data, the entry tool, the website and this file itself.
The cycle runs the copy of this file from the base branch, so a proposal cannot loosen the rules that judge it.
"""
import datetime
import json
import subprocess
import sys

from service_record import QUESTIONS, report, slot

FOLDER = 'docs/live-record/'
KEYS = {'at', 'run', 'commit', 'intent', 'question', 'status', 'answered', 'ms', 'service_ms', 'stored', 'sources', 'verification', 'error'}


def history_rule(old, new, files):
    """Lines are only added, one for each question type and time slot, each well formed and in time order."""
    if not new.startswith(old):
        return 'earlier lines were changed or removed'
    rows = [json.loads(text) for text in new.splitlines()]
    added = rows[len(old.splitlines()):]
    if not added:
        return 'no line was added'
    for row in added:
        if set(row) != KEYS or row['intent'] not in QUESTIONS or row['question'] not in QUESTIONS[row['intent']]:
            return 'a line has an unknown form'
        if row['answered'] and row['status'] != 200 or not 0 <= row['ms'] <= 120000:
            return 'a line contradicts itself'
    if len({(slot(r['at']), r['intent']) for r in rows}) != len(rows):
        return 'a question type was asked twice in one time slot'
    times = [datetime.datetime.fromisoformat(r['at']) for r in rows]
    if times != sorted(times) or times[-1] > datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=5):
        return 'the times are not in order'


def report_rule(old, new, files):
    """The page must be exactly what the history produces."""
    rows = [json.loads(text) for text in files(FOLDER + 'history.jsonl').splitlines()]
    if new != report(rows) + '\n':
        return 'the page does not match the history'


RULES = {FOLDER + 'history.jsonl': history_rule, FOLDER + 'README.md': report_rule}


def judge(changes, before, after):
    """Return the reasons why a person must look. `changes` holds (kind, path); before and after read a file."""
    reasons = [] if changes else ['nothing changed']
    for kind, path in changes:
        if path not in RULES:
            reasons.append(path + ': not on the low-risk list')
        elif kind not in 'AM':
            reasons.append(path + ': deleted, renamed or changed in type')
        else:
            try:
                found = RULES[path](before(path), after(path), after)
            except (ValueError, KeyError, TypeError) as error:
                found = 'unreadable: ' + repr(error)
            if found:
                reasons.append(path + ': ' + found)
    return reasons


def git(*args):
    return subprocess.run(['git', *args], capture_output=True, text=True, check=True).stdout


def main(base, head):
    changes = [tuple(text.split('\t')) for text in git('diff', '--name-status', '--no-renames', base, head).splitlines()]
    modes = git('diff', '--raw', '--no-renames', base, head).splitlines()
    before = lambda path: git('show', f'{base}:{path}') if git('ls-tree', base, '--', path) else ''
    reasons = judge(changes, before, lambda path: git('show', f'{head}:{path}'))
    reasons += ['a file is not a plain file: ' + m for m in modes if m.split()[1] != '100644']
    print('\n'.join('HIGH ' + r for r in reasons) or 'LOW ' + ', '.join(path for _, path in changes))
    return bool(reasons)


if __name__ == '__main__':
    sys.exit(main(*sys.argv[1:]))
