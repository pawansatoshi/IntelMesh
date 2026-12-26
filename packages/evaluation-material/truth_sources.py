"""Keyless public truth sources for deterministic and hybrid Telegraph intents.

    python packages/evaluation-material/truth_sources.py build OUT_DIR   write one JSONL upload per intent
    python packages/evaluation-material/truth_sources.py check REPORT    call every source and compare answers

`check` reads each value through the document's own intent_mapping, then compares it with the median
of the other sources for the same question. It makes one free GET per source and question.
"""
import json
import re
import statistics
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

LICENCE = {
    'frankfurter': ('ECB and central bank reference rates through Frankfurter (MIT software)', 'https://frankfurter.dev/'),
    'coinbase': ('Coinbase public price data', 'https://www.coinbase.com/legal/user_agreement'),
    'currency-api': ('fawazahmed0/exchange-api, CC0-1.0', 'https://github.com/fawazahmed0/exchange-api'),
    'exchangerate-api': ('ExchangeRate-API open access, attribution required', 'https://www.exchangerate-api.com/docs/free'),
    'bank-of-canada': ('Bank of Canada Valet API', 'https://www.bankofcanada.ca/terms/'),
    'riksbank': ('Sveriges Riksbank SWEA API', 'https://www.riksbank.se/en-gb/statistics/interest-rates-and-exchange-rates/'),
    'kraken': ('Kraken public market data', 'https://www.kraken.com/legal'),
    'bitfinex': ('Bitfinex public market data', 'https://www.bitfinex.com/legal/general/api-terms/'),
    'crypto-com': ('Crypto.com Exchange public market data', 'https://crypto.com/exchange/document/terms'),
    'nvd': ('NIST National Vulnerability Database, US public domain', 'https://nvd.nist.gov/developers/terms-of-use'),
    'red-hat': ('Red Hat Security Data API, CC BY 4.0', 'https://access.redhat.com/security/data'),
}
# Exchanges whose terms may restrict redistribution. `build` leaves them out until the owner has read the terms.
HELD = {'coinbase', 'kraken', 'bitfinex', 'crypto-com'}
TOLERANCE = {'rate': .01, 'converted_amount': .01, 'price_usd': .01, 'cvss_score': 1.5}



def source(provider, intent, base, path, output, params=None, description=''):
    """params maps an upstream query name to ('const', value) or (intent input, type, how)."""
    required, mapping = [], {}
    for name, spec in (params or {}).items():
        fixed = spec[0] == 'const'
        kind = 'string' if fixed else spec[1]
        note = f'Always {spec[1]}.' if fixed else spec[2]
        required.append(dict(name=name, type=kind, intents=['*'], description=note))
        mapping[name] = {'from': 'const', 'value': spec[1]} if fixed else {'from': spec[0], 'how': spec[2]}
    route = '/' + provider
    return dict(version='1', kind='miner', slug=f'truth-{provider}-{intent.lower().replace("_", "-")}', protocol='generic',
                name=LICENCE[provider][0], description=f'{description} Free, public and keyless. {LICENCE[provider][1]}'.strip(),
                base_url=base, auth={'type': 'none'},
                endpoints=[dict(path=route, external_path=path, method='GET', description=description, intents=[intent],
                                **({'params': {'query': {'required': required}}} if required else {}))],
                semantics={'supported_intents': [intent]},
                intent_mapping={intent: dict(endpoint=route, input=mapping, output=output)})


def documents():
    out = []
    for code in ('CAD', 'EUR', 'SEK'):
        intent, what = f'FX_NOW_{code}', f'{code} per one US dollar.'
        unit = f'{code} per USD'
        out += [
            source('frankfurter', intent, 'https://api.frankfurter.dev', '/v1/latest', {'rate': {'path': f'rates.{code}', 'unit': unit}},
                   {'base': ('const', 'USD'), 'symbols': ('const', code)}, 'Daily reference rate, ' + what),
            source('coinbase', intent, 'https://api.coinbase.com', '/v2/exchange-rates', {'rate': {'path': f'data.rates.{code}', 'unit': unit}},
                   {'currency': ('const', 'USD')}, 'Live rate, ' + what),
            source('currency-api', intent, 'https://cdn.jsdelivr.net', '/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
                   {'rate': {'path': f'usd.{code.lower()}', 'unit': unit}}, None, 'Daily rate, ' + what),
            source('exchangerate-api', intent, 'https://open.er-api.com', '/v6/latest/USD', {'rate': {'path': f'rates.{code}', 'unit': unit}},
                   None, 'Daily rate, ' + what)]
        series, output = 'FXUSDCAD', {'path': 'observations.0.FXUSDCAD.v', 'unit': unit}
        if code != 'CAD':     # the Bank publishes each currency against CAD, so divide the two
            series += f',FX{code}CAD'
            output = {'formula': f'observations.0.FXUSDCAD.v / observations.0.FX{code}CAD.v'}
        out.append(source('bank-of-canada', intent, 'https://www.bankofcanada.ca', f'/valet/observations/{series}/json', {'rate': output},
                          {'recent': ('const', '1')}, 'Official daily average, ' + what))
    out.append(source('riksbank', 'FX_NOW_SEK', 'https://api.riksbank.se', '/swea/v1/Observations/Latest/SEKUSDPMI',
                      {'rate': {'path': 'value', 'unit': 'SEK per USD'}}, None, 'Official daily mid rate, SEK per one US dollar.'))
    code = 'ISO 4217 code, upper case'
    out.append(source('frankfurter', 'CURRENCY_EXCHANGE_CONVERT', 'https://api.frankfurter.dev', '/v1/latest',
                      {'converted_amount': {'path': 'rates.{symbols}'}},
                      {'base': ('from_currency', 'string', code), 'symbols': ('to_currency', 'string', code), 'amount': ('amount', 'number', 'the amount to convert')},
                      'Converts an amount at the daily reference rate.'))
    asset = 'ticker symbol, upper case'
    out += [
        source('coinbase', 'CRYPTO_PRICE_USD', 'https://api.coinbase.com', '/v2/exchange-rates', {'price_usd': {'path': 'data.rates.USD'}},
               {'currency': ('symbol', 'string', asset)}, 'Current US dollar price of one unit.'),
        source('kraken', 'CRYPTO_PRICE_USD', 'https://api.kraken.com', '/0/public/Ticker', {'price_usd': {'path': 'result.*.c.0'}},
               {'pair': ('symbol', 'string', 'ticker symbol, upper case, followed by USD, for example ETHUSD')}, 'Last trade in US dollars.'),
        source('bitfinex', 'CRYPTO_PRICE_USD', 'https://api-pub.bitfinex.com', '/v2/tickers', {'price_usd': {'path': '0.7'}},
               {'symbols': ('symbol', 'string', 'letter t, then the upper case ticker, then USD, for example tETHUSD')}, 'Last trade in US dollars.'),
        source('crypto-com', 'CRYPTO_PRICE_USD', 'https://api.crypto.com', '/exchange/v1/public/get-tickers', {'price_usd': {'path': 'result.data.0.a'}},
               {'instrument_name': ('symbol', 'string', 'upper case ticker followed by _USD, for example ETH_USD')}, 'Last trade in US dollars.')]
    cve = 'CVE identifier, for example CVE-2021-44228'
    out += [
        source('nvd', 'CVE_LOOKUP_CVSS', 'https://services.nvd.nist.gov', '/rest/json/cves/2.0',
               {'cve_id': {'path': 'vulnerabilities.0.cve.id'}, 'cvss_score': {'path': 'vulnerabilities.0.cve.metrics.cvssMetricV31.0.cvssData.baseScore'},
                'severity': {'path': 'vulnerabilities.0.cve.metrics.cvssMetricV31.0.cvssData.baseSeverity'},
                'published': {'path': 'vulnerabilities.0.cve.published'}, 'description': {'path': 'vulnerabilities.0.cve.descriptions.0.value'}},
               {'cveId': ('cve_id', 'string', cve)}, 'NVD record with the CVSS v3.1 base score.'),
        source('red-hat', 'CVE_LOOKUP_CVSS', 'https://access.redhat.com', '/hydra/rest/securitydata/cve.json',
               {'cve_id': {'path': '0.CVE'}, 'cvss_score': {'path': '0.cvss3_score'}, 'severity': {'path': '0.severity'}, 'published': {'path': '0.public_date'}},
               {'ids': ('cve_id', 'string', cve)}, 'Red Hat assessment with its own CVSS v3 base score.')]
    return out


QUESTIONS = {'FX_NOW_CAD': [{}], 'FX_NOW_EUR': [{}], 'FX_NOW_SEK': [{}],
             'CURRENCY_EXCHANGE_CONVERT': [dict(from_currency='USD', to_currency='EUR', amount='100'), dict(from_currency='GBP', to_currency='JPY', amount='250')],
             'CRYPTO_PRICE_USD': [dict(symbol='BTC'), dict(symbol='ETH'), dict(symbol='SOL')],
             'CVE_LOOKUP_CVSS': [dict(cve_id='CVE-2021-44228'), dict(cve_id='CVE-2024-3094'), dict(cve_id='CVE-2023-4911')]}
SHAPE = {'pair': '{}USD', 'symbols:tickers': 't{}USD', 'instrument_name': '{}_USD'}   # what each `how` note asks for


def request(doc, question):
    intent = doc['semantics']['supported_intents'][0]
    end, m = doc['endpoints'][0], doc['intent_mapping'][intent]
    sent = {}
    for name, rule in m['input'].items():
        value = rule['value'] if rule['from'] == 'const' else question[rule['from']]
        shape = SHAPE.get(name) or SHAPE.get(f"{name}:{end['external_path'].rsplit('/', 1)[-1]}")
        sent[name] = shape.format(value) if shape and rule['from'] != 'const' else value
    return doc['base_url'] + end['external_path'] + ('?' + urllib.parse.urlencode(sent) if sent else ''), sent, m['output']


def read(answer, path, sent):
    for key in re.sub(r'\{(\w+)\}', lambda x: sent[x[1]], path).split('.'):
        answer = next(iter(answer.values())) if key == '*' else answer[int(key)] if isinstance(answer, list) else answer[key]
    return answer


def value(answer, rule, sent):
    if 'formula' in rule:
        a, b = rule['formula'].split(' / ')
        return float(read(answer, a, sent)) / float(read(answer, b, sent))
    return read(answer, rule['path'], sent)


def reference(question):
    """Independent expectation for a conversion: Bank of Canada cross rates."""
    a, b = question['from_currency'], question['to_currency']
    url = f'https://www.bankofcanada.ca/valet/observations/FX{a}CAD,FX{b}CAD/json?recent=1'
    row = fetch(url)['observations'][0]
    return float(question['amount']) * float(row[f'FX{a}CAD']['v']) / float(row[f'FX{b}CAD']['v'])


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'evaluation-source-check/1.0', 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read(4_000_000))


def check(report):
    rows = []
    for doc in documents():
        intent = doc['semantics']['supported_intents'][0]
        for q in QUESTIONS[intent]:
            row = dict(slug=doc['slug'], intent=intent, question=q, at=datetime.now(timezone.utc).isoformat(timespec='seconds'))
            try:
                url, sent, output = request(doc, q)
                started = time.monotonic()
                answer = fetch(url)
                row.update(url=url, ms=round(1000 * (time.monotonic() - started)), answer={k: value(answer, v, sent) for k, v in output.items()})
            except Exception as e:
                row['error'] = f'{type(e).__name__}: {e}'[:200]
            rows.append(row)
    for row in rows:
        field = next(iter(set(TOLERANCE) & set(row.get('answer', {}))), None)
        if not field:
            row['verdict'] = 'failed'
            continue
        same = [r for r in rows if r is not row and r['intent'] == row['intent'] and r['question'] == row['question'] and field in r.get('answer', {})]
        try:
            others = [reference(row['question'])] if field == 'converted_amount' else [float(r['answer'][field]) for r in same]
            mid, got = statistics.median(others), float(row['answer'][field])
        except Exception as e:
            row.update(verdict='uncompared', error=f'{type(e).__name__}: {e}'[:200])
            continue
        gap = abs(got - mid) if field == 'cvss_score' else abs(got / mid - 1)
        row.update(field=field, others_median=mid, gap=round(gap, 6), verdict='agrees' if gap <= TOLERANCE[field] else 'differs')
    Path(report).write_text(json.dumps(rows, indent=1))
    bad = 0
    for r in rows:
        print(r['verdict'], r['slug'], r['question'], r.get('answer', {}).get(r.get('field')), r.get('others_median'), r.get('error', ''))
        if r['verdict'] in ('failed', 'differs'):
            bad += 1
    if bad:
        raise SystemExit(1)


def build(folder):
    Path(folder).mkdir(parents=True, exist_ok=True)
    uploads = {}
    for doc in documents():
        if any(doc['slug'].startswith(f'truth-{name}-') for name in HELD):
            continue
        text = json.dumps(doc)
        assert len(text) <= 32768 and doc['base_url'].startswith('https://') and doc['auth'] == {'type': 'none'}
        uploads.setdefault(doc['semantics']['supported_intents'][0], []).append(json.dumps(dict(label_kind='truth_source', source=text)))
    for intent, rows in uploads.items():
        (Path(folder) / f'{intent}.jsonl').write_text('\n'.join(rows) + '\n')
        print(intent, len(rows))


if __name__ == '__main__':
    {'build': build, 'check': check}[sys.argv[1]](sys.argv[2])
