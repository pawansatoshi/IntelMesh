#!/usr/bin/env python3
"""Write one registration file per capability into docs/registration/single/.

Telegraph refuses every question type in a file when one of them fails, so a file holds one
capability only. Built from intelmesh-v5-recovery.yaml, which stays as published. A file that
has been registered must never change: give a new version a new slug.
Requires PyYAML.
"""
import copy, hashlib, json
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[1]
BASE = yaml.safe_load((ROOT / 'docs/registration/intelmesh-v5-recovery.yaml').read_text())
OUT = ROOT / 'docs/registration/single'

# slug, title, description, intents. The order is the order to register them in.
FILES = [
    ('intelmesh-fx', 'IntelMesh exchange rates', 'Daily reference exchange rates and conversions, checked across up to three central banks.', ['FX_NOW_EUR', 'FX_NOW_SEK', 'CURRENCY_EXCHANGE_CONVERT']),
    ('intelmesh-cve', 'IntelMesh CVE severity', 'CVSS score and severity for one CVE, compared across NVD and the CVE Program.', ['CVE_LOOKUP_CVSS']),
    ('intelmesh-forecast', 'IntelMesh weather forecast', 'Weather forecasts for any place, from MET Norway and the US National Weather Service.', ['WEATHER_FORECAST_GENERAL']),
    ('intelmesh-grid-price', 'IntelMesh electricity prices', 'Hourly wholesale electricity prices from grid operators in California, Texas, Great Britain and Europe.', ['GRID_POWER_PRICE_GENERAL']),
    ('intelmesh-wallet', 'IntelMesh wallet balances', 'Coin and token balances on six EVM chains, Solana and Bitcoin, read from separate public nodes.', ['WALLET_BALANCE_CHECK_GENERAL']),
    ('intelmesh-vendor', 'IntelMesh supplier check', 'Checks a supplier and its tax number against official registers and says what could not be confirmed.', ['VENDOR_VERIFY_GENERAL']),
    ('intelmesh-registry', 'IntelMesh company registry', 'Official registration details for a company, from the global LEI register and national registers.', ['CORPORATE_REGISTRY_LOOKUP_GENERAL']),
    ('intelmesh-dns', 'IntelMesh DNS records', 'Whether a domain has a DNS record of one type, and its values, compared across two resolvers.', ['DNS_RECORD_LOOKUP_GENERAL']),
    ('intelmesh-storm', 'IntelMesh storm risk', 'Storm risk for a place and time window, with active official US alerts.', ['STORM_ALERT_GENERAL']),
    ('intelmesh-patch-order', 'IntelMesh patch priority', 'Which vulnerability to patch first, from confirmed exploitation, likelihood of exploitation and severity.', ['VULNERABILITY_TRIAGE_GENERAL']),
    ('intelmesh-literature', 'IntelMesh paper search', 'Finds papers by subject, title, author or DOI across four scholarly indexes and removes retractions.', ['ACADEMIC_SEARCH_GENERAL']),
    ('intelmesh-certificate', 'IntelMesh website certificate', 'Whether a website’s TLS certificate is currently valid and trusted, read from the server itself.', ['SSL_VERIFICATION_CERT']),
    # Second version of the forecast, after the answers were repaired on 29 December 2026.
    ('intelmesh-outlook', 'IntelMesh weather outlook', 'High, low, chance and amount of rain and conditions for any place, from MET Norway and the US National Weather Service.', ['WEATHER_FORECAST_GENERAL']),
]

# A rejected first version stays as published. Its replacement names it.
REPLACES = {'intelmesh-outlook': 'intelmesh-forecast'}

# What each endpoint and input says where the published text no longer fits the service.
ENDPOINT = {
    'WEATHER_FORECAST_GENERAL': 'High, low, chance of rain and conditions for a place, for up to 10 days ahead. Not for safety-critical decisions.',
    'STORM_ALERT_GENERAL': 'Storm risk for a place over the coming hours, with peak wind, rain and active US National Weather Service alerts. Not for safety-critical decisions. Follow official warnings.',
    'VENDOR_VERIFY_GENERAL': 'Checks a supplier. EU VAT numbers are confirmed in VIES and Norwegian ones in the Brønnøysund register. For other countries the number’s format is checked and the company is looked up in the global LEI register. The answer says what could not be confirmed.',
    'WALLET_BALANCE_CHECK_GENERAL': 'The coin or token balance of one address on Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Smart Chain, Solana or Bitcoin. The balance can be several minutes old, and the answer gives its time.',
    'GRID_POWER_PRICE_GENERAL': 'Hourly electricity prices for Californian and Texan grid nodes and utilities, Great Britain and European countries, in US dollars. Day-ahead prices, except the intraday market index for Great Britain.',
    'ACADEMIC_SEARCH_GENERAL': 'Finds papers across four scholarly indexes, removes retractions and gives title, authors, venue, year and DOI. A DOI returns that one record with its PMID and citation count. No abstracts.',
}
PARAM = {
    ('VENDOR_VERIFY_GENERAL', 'vat_number'): 'Tax or VAT number exactly as given, for example IE6388047V or NO923609016MVA. Leave empty when none is given.',
    ('WALLET_BALANCE_CHECK_GENERAL', 'address'): 'Wallet address exactly as given: 0x and 40 hex digits, a Solana or Bitcoin address, or an ENS name such as vitalik.eth.',
    ('WALLET_BALANCE_CHECK_GENERAL', 'chain'): 'One of: ethereum, base, arbitrum, optimism, polygon, bsc, solana, bitcoin.',
    ('WALLET_BALANCE_CHECK_GENERAL', 'token'): 'Token symbol, contract address or Solana mint address. Leave empty for the chain’s own coin.',
    ('GRID_POWER_PRICE_GENERAL', 'node_or_zone'): 'Grid node, hub, utility, zone or country, for example SP15, SDG&E, HB_HOUSTON, GB, DE-LU or Austria.',
    ('ACADEMIC_SEARCH_GENERAL', 'query'): 'The subject, title, DOI or author to search for, with any year or journal given.',
}
OPTIONAL = {('VENDOR_VERIFY_GENERAL', 'vat_number')}
QUESTION = 'The user’s full question, word for word. It decides the order when the question asks for one.'


# Question types that came after the published recovery file, written out in full.
NEW = {
    'SSL_VERIFICATION_CERT': {
        'description': 'Whether a website’s TLS certificate is currently valid and trusted: its dates, the host name, and its signatures up to a trusted root. Revocation is not checked.',
        'params': [('host', 'string', True, 'Host name of the website exactly as given, for example example.com')],
        'answers': {'certificate_valid': 'boolean', 'answer': 'string'},
    },
}
for _intent, _new in NEW.items():
    BASE['endpoints'].append({'path': f'/v1/{_intent}', 'external_path': f'/v1/{_intent}', 'method': 'GET', 'description': _new['description'], 'intents': [_intent], 'params': {'query': {
        'required': [{'name': n, 'type': t, 'intents': ['*'], 'description': d} for n, t, needed, d in _new['params'] if needed]}}})
    BASE['intent_mapping'][_intent] = {'endpoint': f'/v1/{_intent}', 'input': {n: {'from': n, 'how': d} for n, _, _, d in _new['params']}, 'output': {f: {'path': f'result.{f}'} for f in _new['answers']}}
    for _field, _type in _new['answers'].items():
        BASE['output_schema']['properties']['result']['properties'].setdefault(_field, {'type': [_type, 'null'], 'description': ''})


def build(slug, name, description, intents):
    doc = copy.deepcopy(BASE)
    doc.update(slug=slug, name=name, description=description)
    doc['endpoints'] = [e for e in doc['endpoints'] if e['intents'][0] in intents]
    doc['intent_mapping'] = {k: v for k, v in doc['intent_mapping'].items() if k in intents}
    doc['semantics']['supported_intents'] = list(intents)
    if not any(i.endswith('_GENERAL') for i in intents):
        doc['semantics'].pop('signal_mapping', None)
    inputs, taken = {}, {}
    for e in doc['endpoints']:
        i = e['intents'][0]
        e['description'] = ENDPOINT.get(i, e['description'])
        q = e['params']['query']
        for p in list(q.get('required', [])):
            if (i, p['name']) in OPTIONAL:
                q['required'].remove(p)
                q.setdefault('optional', []).insert(0, p)
        if i == 'VULNERABILITY_TRIAGE_GENERAL':
            q.setdefault('optional', []).append({'name': 'question', 'type': 'string', 'intents': ['*'], 'description': QUESTION})
        listed = q.get('required', []) + q.get('optional', [])
        for p in listed:
            p['description'] = PARAM.get((i, p['name']), p['description'])
            taken.setdefault(p['name'], {'type': p['type'], 'texts': []})['texts'].append(p['description'])
            field = doc['intent_mapping'][i]['input'].get(p['name'])
            if field:
                field['how'] = p['description']
        inputs[i] = [p['name'] for p in listed]
    # One schema covers the file, so it lists only the inputs and answers that this file uses.
    doc['input_schema']['properties'] = {k: {'type': v['type'], 'description': ' '.join(dict.fromkeys(v['texts']))} for k, v in taken.items()}
    result = doc['output_schema']['properties']['result']
    used = {o['path'].split('.')[1] for m in doc['intent_mapping'].values() for o in m['output'].values()}
    result['properties'] = {k: {**v, 'description': 'The answer in plain sentences.' if k == 'answer' else 'Returned by ' + ', '.join(i for i, m in doc['intent_mapping'].items() if any(o['path'] == 'result.' + k for o in m['output'].values())) + '.'}
                            for k, v in result['properties'].items() if k in used}
    return doc, inputs


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    files = []
    for slug, name, description, intents in FILES:
        doc, inputs = build(slug, name, description, intents)
        raw = yaml.safe_dump(doc, sort_keys=False, allow_unicode=True, width=100).encode()
        (OUT / f'{slug}.yaml').write_bytes(raw)
        files.append({'file': f'{slug}.yaml', 'slug': slug, 'sha256': '0x' + hashlib.sha256(raw).hexdigest(), 'intents': intents, 'inputs': inputs, **({'replaces': f'{REPLACES[slug]}.yaml'} if slug in REPLACES else {})})
    (OUT / 'manifest.json').write_text(json.dumps({'files': files}, indent=1) + '\n')
    for f in files:
        print(f['sha256'], f['file'], len(f['intents']))


if __name__ == '__main__':
    main()
