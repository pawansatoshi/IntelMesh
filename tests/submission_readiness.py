"""Offline regression checks; never call the protocol or production."""
import sys
import tempfile
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from submission_readiness import ROOT, inventory, manifest

report = inventory()
assert report['first_count'] == 8
assert report['full_count'] >= 20
assert report['shortfall'] == max(0, 23 - report['full_count'])
assert report['historically_endpoint_passed'] <= report['full_count']
assert not report['submission_ready']
assert report['official_validation'] == 'not_checked'
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    path = root / 'manifest.yaml'
    spec = yaml.safe_load((ROOT / 'web/miner-v1.yaml').read_text())
    for change in ('duplicate', 'missing_mapping', 'wrong_output'):
        v = yaml.safe_load(yaml.safe_dump(spec))
        i = v['semantics']['supported_intents'][0]
        if change == 'duplicate':
            v['semantics']['supported_intents'].append(i)
        elif change == 'missing_mapping':
            del v['intent_mapping'][i]
        else:
            next(iter(v['intent_mapping'][i]['output'].values()))['path'] = 'wrong'
        path.write_text(yaml.safe_dump(v))
        try:
            manifest(root, path.name)
        except ValueError:
            pass
        else:
            raise AssertionError(change)
print('Manifest inventory and three negative controls passed')
