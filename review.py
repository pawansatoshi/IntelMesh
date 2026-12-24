"""Offline review of unsigned preference pairs. Never logs row contents."""
import json
import sys
import unicodedata
from pathlib import Path


def clean(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError
    return ' '.join(unicodedata.normalize('NFC', value).split())


def validate(lines, intent):
    seen = set()
    errors = []
    count = 0
    for count, line in enumerate(lines, 1):
        try:
            row = json.loads(line)
            if row.get('label_kind', 'preference_pair') != 'preference_pair' or row.get('intent_id', intent) != intent:
                raise ValueError
            prompt, truth, chosen, rejected = [clean(row[k]) for k in ('prompt','truth','chosen','rejected')]
            if rejected in (truth, chosen) or prompt in seen:
                raise ValueError
            source = row['provenance']
            clean(source['source_kind'])
            clean(source['source_url'])
            if 'source_signature' in source or 'source_signer' in source:
                raise ValueError
            seen.add(prompt)
        except (KeyError, ValueError, TypeError, AttributeError, RecursionError):
            errors.append(count)
    return {'rows': count, 'invalid_lines': errors, 'local_pass': bool(count and not errors)}


if __name__ == '__main__':
    supported = json.loads(Path(__file__).with_name('contracts.json').read_text())['fields']
    if len(sys.argv) != 2 or sys.argv[1] not in {item['name'] for item in supported}:
        sys.exit('Supply a selected intent name from contracts.json')
    report = validate(sys.stdin, sys.argv[1])
    print(json.dumps(report))
    sys.exit(0 if report['local_pass'] else 1)
