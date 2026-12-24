"""Second opinion on the registration files, written without the miners' own code.

    python tests/registration_audit.py docs/registration/intelmesh-first.yaml docs/registration/intelmesh-all.yaml

1. Compares every key, type and nesting with files that Telegraph has registered and made active.
2. Calls each endpoint live and validates the reply and the inputs against the file's own schemas.
3. Checks that the mapped answer paths exist in the reply and that the slug is free.
Telegraph's own validator needs a sign-in, so passing here does not prove that the portal accepts the file.
"""
import collections
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import jsonschema
import yaml

NODE = 'https://devnode.telegraphprotocol.com/api/miners'
SAMPLE = 500
NAMED = {'properties', 'intent_mapping', 'input', 'output'}      # the keys below these are names, not part of the format


def get(url, timeout=30):
    request = urllib.request.Request(url, headers={'User-Agent': 'intelmesh-registration-audit'})
    with urllib.request.urlopen(request, timeout=timeout) as r:
        return r.read().decode('utf-8', 'replace')


def shape(value, path='', named=False):
    kind = type(value).__name__
    yield f'{path or "(root)"}: {kind}'
    if isinstance(value, dict):
        for k, v in value.items():
            yield from shape(v, path + '.' + ('*' if named else str(k)), not named and k in NAMED)
    elif isinstance(value, list):
        for v in value:
            yield from shape(v, path + '[]')


def registered():
    listed = json.loads(get(NODE))
    miners = [m for m in listed if m.get('activation_status') == 'active' and m.get('yaml_url')]
    print('ACTIVE MINERS', len(miners))
    print('SLUG intelmesh', 'TAKEN' if any(m['slug'] == 'intelmesh' for m in listed) else 'free among the ' + str(len(listed)) + ' listed miners')
    miners.sort(key=lambda m: -int(m['id']))

    def read(m):
        try:
            data = yaml.safe_load(get(m['yaml_url'].replace('ipfs://', 'https://ipfs.io/ipfs/')))
            return data if isinstance(data, dict) and data.get('kind') == 'miner' else None
        except Exception:
            return None
    with ThreadPoolExecutor(6) as pool:
        return [d for d in pool.map(read, miners[:SAMPLE]) if d]


def live(data):
    failures = []
    for schema in ('input_schema', 'output_schema'):
        jsonschema.Draft202012Validator.check_schema(data[schema])
        jsonschema.Draft7Validator.check_schema(data[schema])
    for e in data['endpoints']:
        intent, query = e['intents'][0], e['params']['query']
        ask = SAMPLES[intent]
        names = {p['name'] for group in query.values() for p in group}
        needed = {p['name'] for p in query.get('required', [])}
        if not needed <= set(ask) <= names:
            failures.append((intent, 'inputs do not match the file'))
        jsonschema.validate(ask, data['input_schema'])
        try:
            reply = json.loads(get(data['base_url'] + e['external_path'] + '?' + urllib.parse.urlencode(ask)))
            jsonschema.validate(reply, data['output_schema'])
        except (urllib.error.URLError, jsonschema.ValidationError, TimeoutError) as error:
            failures.append((intent, str(error)[:300]))
            continue
        for field, rule in data['intent_mapping'][intent]['output'].items():
            value = reply
            for part in rule['path'].split('.'):
                value = value.get(part) if isinstance(value, dict) else None
            if value is None:
                failures.append((intent, field + ' is empty in the reply'))
    return failures


# Real questions chosen for this audit, different from the examples in the registration guide where that is possible.
SAMPLES = {
    'CVE_LOOKUP_CVSS': {'cve_id': 'CVE-2017-0144'}, 'VULNERABILITY_TRIAGE_GENERAL': {'cve_id': 'CVE-2017-0144,CVE-2014-0160'},
    'MACRO_ECONOMIC_INDICATOR_GENERAL': {'indicator': 'unemployment rate', 'country': 'Brazil'}, 'WEATHER_CHECK_TEMPERATURE': {'location': 'Paris'},
    'FX_NOW_EUR': {}, 'FX_NOW_CAD': {'currency': 'CAD'}, 'FX_NOW_SEK': {}, 'CURRENCY_EXCHANGE_CONVERT': {'from_currency': 'EUR', 'to_currency': 'USD', 'amount': 12.5},
    'ACADEMIC_SEARCH_GENERAL': {'query': 'graphene thermal conductivity'}, 'WEATHER_FORECAST_GENERAL': {'location': 'Denver'}, 'STORM_ALERT_GENERAL': {'location': 'Houston, Texas'},
    'CORPORATE_REGISTRY_LOOKUP_GENERAL': {'company': 'Telenor ASA', 'jurisdiction': 'Norway'}, 'VENDOR_VERIFY_GENERAL': {'vendor': 'Google Ireland Limited', 'vat_number': 'IE6388047V'},
    'GRID_POWER_PRICE_GENERAL': {'node_or_zone': 'NP15'}, 'MINING_HASHPRICE_VERIFY_GENERAL': {'block_height': 880000}, 'TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL': {'token': 'USDC on ethereum'},
    'WALLET_BALANCE_CHECK_GENERAL': {'address': 'vitalik.eth', 'chain': 'ethereum'}, 'WEATHER_FORECAST_VERIFY_GENERAL': {'location': 'Chicago', 'date': '2026-12-18'},
    'TRAVEL_DISRUPTION_GENERAL': {'route_or_flight': 'SFO-ORD'}, 'DNS_RECORD_LOOKUP_GENERAL': {'name': 'github.com', 'record_type': 'MX'}}

bad = False
files = registered()
seen = collections.Counter(s for f in files for s in set(shape(f)))
print('ACTIVE FILES READ', len(files), 'with both schemas', sum('input_schema' in f and 'output_schema' in f for f in files))
always = [k for k in {k for f in files for k in f} if all(k in f for f in files)]
print('ROOT KEYS IN ALL OF THEM', sorted(always))
for name in sys.argv[1:]:
    data = yaml.safe_load(open(name))
    missing = [k for k in always if k not in data]
    ours = sorted({(seen[s], s) for s in shape(data)})
    unknown = [s for n, s in ours if n == 0]
    print('FILE', name, 'intents', len(data['semantics']['supported_intents']), 'missing root keys', missing, 'shapes nobody else uses', unknown)
    print('RAREST', ours[:12])
    failures = live(data)
    print('LIVE', len(data['endpoints']), 'endpoints, failures', failures)
    bad |= bool(missing or unknown or failures)
sys.exit(bad)
