#!/usr/bin/env python3
"""Generate intelmesh-v5-recovery.yaml (19 intents with reason_field: answer) and
fault-isolated specialist miner YAMLs from the verified v4 recovery descriptor.

Preserves docs/registration/intelmesh-v4-recovery.yaml byte-identically.
Requires PyYAML (`pip install PyYAML`).
"""
import copy
import hashlib
import json
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[1]
V4 = ROOT / 'docs/registration/intelmesh-v4-recovery.yaml'
V5 = ROOT / 'docs/registration/intelmesh-v5-recovery.yaml'
SPEC_DIR = ROOT / 'docs/registration/specialists'

JUDGMENT = {
    'VULNERABILITY_TRIAGE_GENERAL',
    'MACRO_ECONOMIC_INDICATOR_GENERAL',
    'ACADEMIC_SEARCH_GENERAL',
    'WEATHER_FORECAST_GENERAL',
    'STORM_ALERT_GENERAL',
    'CORPORATE_REGISTRY_LOOKUP_GENERAL',
    'VENDOR_VERIFY_GENERAL',
    'GRID_POWER_PRICE_GENERAL',
    'MINING_HASHPRICE_VERIFY_GENERAL',
    'TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL',
    'WALLET_BALANCE_CHECK_GENERAL',
    'WEATHER_FORECAST_VERIFY_GENERAL',
    'DNS_RECORD_LOOKUP_GENERAL',
}

# Fault-isolated specialist groups (Telegraph charges one bond priced on total unique intents combined).
GROUPS = [
    ('intelmesh-det', 'Deterministic official lookups (CVSS, temperature, FX).', [
        'CVE_LOOKUP_CVSS', 'WEATHER_CHECK_TEMPERATURE',
        'FX_NOW_EUR', 'FX_NOW_CAD', 'FX_NOW_SEK', 'CURRENCY_EXCHANGE_CONVERT',
    ]),
    ('intelmesh-power', 'Hourly electricity prices across CAISO, ERCOT, GB and European zones.', [
        'GRID_POWER_PRICE_GENERAL',
    ]),
    ('intelmesh-weather-verify', 'Past-day weather observations and forecast verification.', [
        'WEATHER_FORECAST_VERIFY_GENERAL',
    ]),
    ('intelmesh-weather-forecast', 'Weather forecasts and storm risk with explicit UNKNOWN on missing data.', [
        'WEATHER_FORECAST_GENERAL', 'STORM_ALERT_GENERAL',
    ]),
    ('intelmesh-papers', 'Multi-index scholarly search with DOI cross-checks and retraction filtering.', [
        'ACADEMIC_SEARCH_GENERAL',
    ]),
    ('intelmesh-triage', 'CVE vulnerability triage with CISA KEV, FIRST EPSS, CVSS and verdict-first prose.', [
        'VULNERABILITY_TRIAGE_GENERAL',
    ]),
    ('intelmesh-hashprice', 'Bitcoin hashprice computed from chain subsidy, fees and difficulty.', [
        'MINING_HASHPRICE_VERIFY_GENERAL',
    ]),
    ('intelmesh-macro', 'World Bank, OECD, Eurostat and central-bank macroeconomic indicators.', [
        'MACRO_ECONOMIC_INDICATOR_GENERAL',
    ]),
    ('intelmesh-companies', 'Corporate registry (GLEIF/NO/FR) and EU VIES supplier verification.', [
        'CORPORATE_REGISTRY_LOOKUP_GENERAL', 'VENDOR_VERIFY_GENERAL',
    ]),
    ('intelmesh-onchain-dns', 'Finalized multi-provider wallet balances, token supply and DNS checks.', [
        'WALLET_BALANCE_CHECK_GENERAL', 'TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL', 'DNS_RECORD_LOOKUP_GENERAL',
    ]),
]


def add_reason_field(doc: dict, intents: list[str]) -> dict:
    out = copy.deepcopy(doc)
    has_judgment = any(i in JUDGMENT for i in intents)
    # Ensure result.answer is declared in output_schema.properties when present
    if has_judgment:
        oschema = out.setdefault('output_schema', {})
        props = oschema.setdefault('properties', {})
        res_prop = props.get('result')
        if isinstance(res_prop, dict) and isinstance(res_prop.get('properties'), dict):
            res_prop['properties'].setdefault('answer', {
                'type': 'string',
                'description': 'Concise, verdict-first factual answer referencing only retrieved records and sources.',
            })
        elif 'answer' not in props:
            props['answer'] = {
                'type': 'string',
                'description': 'Concise, verdict-first factual answer referencing only retrieved records and sources.',
            }
        # Map answer field inside every judgment intent_mapping entry (keeping canonical scored fields intact)
        im = out.get('intent_mapping', {})
        for iid in intents:
            if iid in JUDGMENT and iid in im and isinstance(im[iid], dict):
                out_map = im[iid].setdefault('output', {})
                out_map.setdefault('answer', {'path': 'result.answer'})
        # Set top-level signal_mapping.reason_field matching cve-brief (#6495) convention
        sem = out.setdefault('semantics', {})
        sig = sem.setdefault('signal_mapping', {})
        sig['reason_field'] = 'result.answer'
    return out


def subset_doc(base: dict, slug: str, description: str, intents: list[str]) -> dict:
    doc = copy.deepcopy(base)
    doc['slug'] = slug
    doc['name'] = f'IntelMesh ({slug.removeprefix("intelmesh-")})' if slug != 'intelmesh' else 'IntelMesh'
    doc['description'] = description
    keep = set(intents)
    doc['endpoints'] = [e for e in base['endpoints'] if any(i in keep for i in e.get('intents', []))]
    for e in doc['endpoints']:
        e['intents'] = [i for i in e['intents'] if i in keep]
    doc['intent_mapping'] = {k: v for k, v in base['intent_mapping'].items() if k in keep}
    sem = doc.setdefault('semantics', {})
    sem['supported_intents'] = list(intents)
    return add_reason_field(doc, intents)


def dump_yaml(path: Path, doc: dict) -> str:
    text = yaml.safe_dump(doc, sort_keys=False, allow_unicode=True, width=100)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)
    return '0x' + hashlib.sha256(text.encode()).hexdigest()


def main():
    base = yaml.safe_load(V4.read_text())
    all_intents = list(base['intent_mapping'].keys())
    assert 'TRAVEL_DISRUPTION_GENERAL' not in all_intents
    assert len(all_intents) == 19

    # Verify GROUPS cover all 19 intents cleanly with zero overlap
    flat = [i for _, _, g in GROUPS for i in g]
    assert len(flat) == len(set(flat)) == 19 and set(flat) == set(all_intents)

    manifest = {'v4_source_sha256': '0x' + hashlib.sha256(V4.read_bytes()).hexdigest(), 'specialists': []}

    # 1. Full 19-intent v5 recovery descriptor with reason_field: result.answer
    v5_doc = add_reason_field(copy.deepcopy(base), all_intents)
    v5_sha = dump_yaml(V5, v5_doc)
    manifest['v5_all_19'] = {'path': str(V5.relative_to(ROOT)), 'sha256': v5_sha, 'intents': 19}

    # 2. Fault-isolated specialist descriptors
    for slug, desc, intents in GROUPS:
        out_path = SPEC_DIR / f'{slug}.yaml'
        sdoc = subset_doc(base, slug, desc, intents)
        ssha = dump_yaml(out_path, sdoc)
        manifest['specialists'].append({
            'slug': slug,
            'path': str(out_path.relative_to(ROOT)),
            'sha256': ssha,
            'intents': intents,
            'has_reason_field': sdoc.get('semantics', {}).get('signal_mapping', {}).get('reason_field') is not None,
        })

    (SPEC_DIR / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(f'Generated v5 ({v5_sha[:14]}...) and {len(GROUPS)} fault-isolated specialists (19 unique intents, 0 overlap)')


if __name__ == '__main__':
    main()
