"""Keep a history of how the live service answers, one line per question.

    python scripts/service_record.py ask history.jsonl       asks every question type once and adds the lines
    python scripts/service_record.py report history.jsonl    prints the summary as Markdown

A time slot that is already in the history is not asked again, so a repeated run adds nothing.

These are our own test calls. They are not use by anyone else and must never be counted as such.
A line says that an answer arrived in the promised form and how long it took. It does not say that the answer is right.
"""
import collections
import datetime
import json
import os
import statistics
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HOURS = 4                                                     # the schedule in cycle.yml
# Three questions for each type, asked in turn, so that a stored answer rarely serves the next run.
QUESTIONS = {
    'CVE_LOOKUP_CVSS': [{'cve_id': 'CVE-2017-0144'}, {'cve_id': 'CVE-2021-44228'}, {'cve_id': 'CVE-2014-0160'}],
    'VULNERABILITY_TRIAGE_GENERAL': [{'cve_id': 'CVE-2017-0144,CVE-2014-0160'}, {'cve_id': 'CVE-2021-44228,CVE-2019-0708'}, {'cve_id': 'CVE-2023-4863'}],
    'MACRO_ECONOMIC_INDICATOR_GENERAL': [{'country': 'Brazil', 'indicator': 'unemployment rate'}, {'country': 'India', 'indicator': 'inflation'}, {'country': 'DEU', 'indicator': 'gdp growth'}],
    'WEATHER_CHECK_TEMPERATURE': [{'location': 'Paris'}, {'location': 'Mumbai'}, {'location': 'Denver'}],
    'FX_NOW_EUR': [{}], 'FX_NOW_CAD': [{}], 'FX_NOW_SEK': [{}],
    'CURRENCY_EXCHANGE_CONVERT': [{'from_currency': 'EUR', 'to_currency': 'USD', 'amount': 12.5}, {'from_currency': 'USD', 'to_currency': 'INR', 'amount': 250}, {'from_currency': 'GBP', 'to_currency': 'JPY'}],
    'ACADEMIC_SEARCH_GENERAL': [{'query': 'graphene thermal conductivity'}, {'query': 'Attention is all you need'}, {'query': 'CRISPR base editing'}],
    'WEATHER_FORECAST_GENERAL': [{'location': 'Denver'}, {'location': 'Berlin'}, {'location': 'Tokyo'}],
    'STORM_ALERT_GENERAL': [{'location': 'Houston, Texas'}, {'location': 'Miami, Florida'}, {'location': 'Chicago'}],
    'CORPORATE_REGISTRY_LOOKUP_GENERAL': [{'company': 'Telenor ASA', 'jurisdiction': 'Norway'}, {'company': 'Equinor ASA', 'jurisdiction': 'Norway'}],
    'VENDOR_VERIFY_GENERAL': [{'vendor': 'Google Ireland Limited', 'vat_number': 'IE6388047V'}],
    'GRID_POWER_PRICE_GENERAL': [{'node_or_zone': 'NP15'}, {'node_or_zone': 'SP15'}],
    'MINING_HASHPRICE_VERIFY_GENERAL': [{'block_height': 880000}, {'block_height': 900000}, {'block_height': 860000}],
    'TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL': [{'token': 'USDC on ethereum'}],
    'WALLET_BALANCE_CHECK_GENERAL': [{'address': 'vitalik.eth', 'chain': 'ethereum'}],
    'WEATHER_FORECAST_VERIFY_GENERAL': [{'location': 'Chicago', 'date': '2026-12-18'}, {'location': 'Paris', 'date': '2026-12-10'}, {'location': 'Tokyo', 'date': '2026-12-05'}],
    'TRAVEL_DISRUPTION_GENERAL': [{'route_or_flight': 'SFO-ORD'}, {'route_or_flight': 'JFK-LAX'}, {'route_or_flight': 'ATL-BOS'}],
    'DNS_RECORD_LOOKUP_GENERAL': [{'name': 'github.com', 'record_type': 'MX'}, {'name': 'wikipedia.org', 'record_type': 'A'}, {'name': 'cloudflare.com', 'record_type': 'AAAA'}],
}


def get(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'intelmesh-service-record'})
    began = time.monotonic()
    try:
        with urllib.request.urlopen(request, timeout=30) as reply:
            status, body, headers = reply.status, reply.read(), reply.headers
    except urllib.error.HTTPError as error:
        status, body, headers = error.code, error.read(), error.headers
    except OSError:
        status, body, headers = 0, b'', {}
    ms = round(1000 * (time.monotonic() - began))
    try:
        reply = json.loads(body)
    except ValueError:
        reply = {}
    return status, reply if isinstance(reply, dict) else {}, headers, ms


def pick(value, path):
    for key in path.split('.'):
        value = value.get(key) if isinstance(value, dict) else None
    return value


def line(spec, intent, turn):
    """Ask one question and describe the outcome."""
    mapping = spec['intent_mapping'][intent]
    path = next(e['external_path'] for e in spec['endpoints'] if e['path'] == mapping['endpoint'])
    question = QUESTIONS[intent][turn % len(QUESTIONS[intent])]
    at = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    status, reply, headers, ms = get(spec['base_url'] + path + '?' + urllib.parse.urlencode(question))
    # Some fields may be empty in a good answer, such as the reason for a delay that does not exist. One must be filled.
    filled = any(pick(reply, field['path']) is not None for field in mapping['output'].values())
    return {'at': at, 'run': os.environ.get('GITHUB_RUN_ID'), 'commit': headers.get('X-Commit'), 'intent': intent, 'question': question,
            'status': status, 'answered': status == 200 and filled, 'ms': ms, 'service_ms': reply.get('ms'),
            'stored': sum(p.get('cache') != 'miss' for p in reply.get('provenance') or []), 'sources': len(reply.get('provenance') or []),
            'verification': pick(reply, 'verification.status'), 'error': pick(reply, 'error.code')}


def slot(at):
    return int(datetime.datetime.fromisoformat(at).timestamp() // (HOURS * 3600))


def ask(history):
    import yaml
    spec = yaml.safe_load(Path('web/miner-v2.yaml').read_text())
    assert set(QUESTIONS) == set(spec['semantics']['supported_intents']), 'The questions and the registration file differ'
    turn = int(time.time() // (HOURS * 3600))
    lines = Path(history).read_text().splitlines() if Path(history).exists() else []
    if lines and slot(json.loads(lines[-1])['at']) == turn:
        print('This time slot is already recorded')
        return
    with open(history, 'a') as out:
        for intent in QUESTIONS:
            row = line(spec, intent, turn)
            out.write(json.dumps(row) + '\n')
            print('PASS' if row['answered'] else 'MISS', intent, row['status'], f"{row['ms']}ms", row['verification'] or row['error'])
            time.sleep(1)


def high(times):
    """The time that 95 of 100 calls stay within, by nearest rank."""
    return sorted(times)[max(0, -(-95 * len(times) // 100) - 1)]


def report(rows):
    groups = collections.defaultdict(list)
    for row in rows:
        groups[row['intent']].append(row)
    runs = {r['run'] for r in rows}
    commits = list(dict.fromkeys((r['commit'] or 'unknown')[:7] for r in rows))
    out = ['# Record of the live service', '',
           'Written by the [automatic cycle](../../.github/workflows/cycle.yml), never by hand. Every result is kept in [history.jsonl](history.jsonl), good or bad.', '',
           f"{len(rows)} of our own test calls in {len(runs)} runs, from {rows[0]['at']} to {rows[-1]['at']}. Commits: {', '.join(commits)}.", '',
           'These calls are not use by others. "Answered" means HTTP 200 with a filled answer, not that the answer was checked for truth. Times are in seconds, measured from GitHub, and may include stored replies.', '',
           '| Question type | Answered | Median | 95 of 100 within | Two sources agreed |', '|---|---:|---:|---:|---:|']
    for name, group in [('**All**', rows)] + sorted(groups.items()):
        good = [r for r in group if r['answered']]
        times = [r['ms'] / 1000 for r in good]
        agreed = sum(r['verification'] == 'corroborated' for r in good)
        speed = f'{statistics.median(times):.1f} | {high(times):.1f}' if times else 'none | none'
        out.append(f'| {name} | {len(good)} of {len(group)} | {speed} | {agreed} of {len(good)} |')
    misses = [r for r in rows if not r['answered']]
    out += ['', '## Calls without an answer', ''] + ([f"- {r['at']} {r['intent']} `{json.dumps(r['question'])}`: HTTP {r['status']} {r['error'] or ''}" for r in misses[-40:]] or ['None.'])
    return '\n'.join(out)


if __name__ == '__main__':
    action, history = sys.argv[1:]
    if action == 'ask':
        ask(history)
    else:
        print(report([json.loads(text) for text in Path(history).read_text().splitlines()]))
