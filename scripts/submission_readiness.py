"""Offline, no-spend manifest inventory and evidence gate. Never submits anything."""
import argparse
import hashlib
import json
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]


def read_json(root, path):
    return json.loads((root / path).read_text())


def manifest(root, path):
    raw = (root / path).read_bytes()
    spec = yaml.safe_load(raw)
    intents = spec['semantics']['supported_intents']
    if len(intents) != len(set(intents)):
        raise ValueError(f'{path}: duplicate intent')
    endpoints = spec['endpoints']
    if len(endpoints) != len(intents) or set(spec['intent_mapping']) != set(intents):
        raise ValueError(f'{path}: incomplete endpoint/mapping inventory')
    paths = {e['path']: e for e in endpoints}
    if len(paths) != len(endpoints):
        raise ValueError(f'{path}: duplicate endpoint')
    output = spec['output_schema']['properties']['result']['properties']
    inputs = spec['input_schema']['properties']
    for intent in intents:
        mapping = spec['intent_mapping'][intent]
        endpoint = paths[mapping['endpoint']]
        if endpoint['intents'] != [intent] or endpoint['method'] != 'GET':
            raise ValueError(f'{path}: incorrect endpoint for {intent}')
        if endpoint['external_path'] != '/v1/' + intent:
            raise ValueError(f'{path}: unexpected external path for {intent}')
        names = {p['name'] for group in endpoint['params']['query'].values() for p in group}
        if not names <= set(inputs) or not set(mapping['input']) <= names:
            raise ValueError(f'{path}: unknown input for {intent}')
        if not mapping['output'] or any(o['path'] != 'result.' + k or k not in output
                                        for k, o in mapping['output'].items()):
            raise ValueError(f'{path}: incomplete output for {intent}')
    return spec, hashlib.sha256(raw).hexdigest()


def inventory(root=ROOT, target=23):
    first, first_hash = manifest(root, 'web/miner-v1.yaml')
    full, full_hash = manifest(root, 'web/miner-v3.yaml')
    for web, doc in [(first, 'docs/registration/intelmesh-first.yaml'),
                     (full, 'docs/registration/intelmesh-all.yaml')]:
        if web != manifest(root, doc)[0]:
            raise ValueError(f'registration copy differs: {doc}')
    initial = first['semantics']['supported_intents']
    all_intents = full['semantics']['supported_intents']
    if first['slug'] != full['slug'] or first['base_url'] != full['base_url'] or not set(initial) <= set(all_intents):
        raise ValueError('update would drop an initial intent or change identity')
    changed = [i for i in initial if first['intent_mapping'][i] != full['intent_mapping'][i]]
    if changed:
        raise ValueError(f'initial intent mappings changed: {changed}')
    history = read_json(root, 'docs/registration/check.json')
    last = next(f for f in history['files'] if f['file'] == 'intelmesh-all.yaml')
    historically_passed = {i['intent'] for i in last['intents'] if i['passed']}
    snapshot = read_json(root, 'docs/telegraph/our-miners-schema-check.json')
    missing = []
    for row in snapshot['ours']:
        intent = row['intent']
        if intent not in full['intent_mapping']:
            continue
        mapped = full['intent_mapping'][intent]['output']
        unresolved = sorted(set(row.get('fields_we_miss', [])) - set(mapped))
        if unresolved:
            missing.append({'intent': intent, 'historical_missing_outputs': unresolved})
    return {
        'mode': 'offline_repository_audit', 'slug': first['slug'],
        'first_count': len(initial), 'first_sha256': first_hash,
        'full_count': len(all_intents), 'full_sha256': full_hash,
        'target': target, 'shortfall': max(0, target-len(all_intents)),
        'initial_intents': initial, 'additional_intents': [i for i in all_intents if i not in initial],
        'historically_endpoint_passed': len(historically_passed & set(all_intents)),
        'historical_endpoint_record_matches_full_hash': last['sha256'].removeprefix('0x') == full_hash,
        'historical_endpoint_run': history['run'],
        'historical_schema_run': snapshot['run'], 'historical_schema_output_gaps': missing,
        'official_validation': 'not_checked', 'submission_ready': False,
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--target', type=int, default=23)
    p.add_argument('--require-target', action='store_true', help='exit 2 if target or historical schema gaps remain')
    args = p.parse_args()
    report = inventory(target=args.target)
    print(json.dumps(report, indent=2))
    return 2 if args.require_target and (report['shortfall'] or report['historical_schema_output_gaps']) else 0


if __name__ == '__main__':
    raise SystemExit(main())
