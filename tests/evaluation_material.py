"""Offline checks for the evaluation pair generator, verifier and truth sources. Fixtures are invented."""
import json
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / 'packages/evaluators'), str(ROOT / 'packages/evaluation-material')]
import pairs
import truth_sources
import verify

# FIRST's published CVSS v3.1 examples
for vector, score in {'AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H': 9.8, 'AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N': 6.1,
                      'AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H': 7.8, 'AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H': 10.0,
                      'AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N': 5.9, 'AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N': 0.0}.items():
    assert pairs.cvss3('CVSS:3.1/' + vector) == score, vector

with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    vectors = ['AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H', 'AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N', 'AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H',
               'AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N', 'AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:L/A:N']
    folder = root / 'cve/cves/2026/1xxx'
    folder.mkdir(parents=True)
    for n in range(60):
        v = 'CVSS:3.1/' + vectors[n % 5]
        name = f'CVE-2026-{1000 + n}'
        (folder / f'{name}.json').write_text(json.dumps({'cveMetadata': {'state': 'PUBLISHED', 'cveId': name}, 'containers': {'cna': {
            'affected': [{'product': f'Example Product {n}'}], 'metrics': [{'cvssV3_1': {'vectorString': v, 'baseScore': pairs.cvss3(v)}}]}}}))
    data = root / 'ds-inflation/data'
    data.mkdir(parents=True)
    for series, base in (('consumer', 3), ('gdp', 7)):
        lines = ['Country,Country Code,Year,Inflation']
        lines += [f'Land{chr(65 + c)},L{chr(65 + c)}X,{y},{base + c / 7 + (y % 9) * 1.37:.5f}' for c in range(26) for y in range(1995, 2020)]
        (data / f'inflation-{series}.csv').write_text('\n'.join(lines))
    xml = root / 'acl/data/xml'
    xml.mkdir(parents=True)
    words = 'parsing speech retrieval grammar dialogue semantics translation morphology discourse phonology'.split()
    papers = ''.join(f'<paper id="{n}"><title>Tool{n:03d}: Careful measurement of {words[n % 10]} across {words[n // 10]} corpora number {n}</title>'
                     f'<author><first>Given{n:03d}</first><last>Family{n:03d}</last></author><doi>10.18653/v1/2025.acl-long.{n}</doi></paper>' for n in range(1, 80))
    (xml / '2025.acl.xml').write_text(f'<collection id="2025.acl"><volume id="long">{papers}</volume></collection>')
    for family, name in (('VULNERABILITY_TRIAGE', 'cve'), ('MACRO_ECONOMIC_INDICATOR', 'ds-inflation'), ('ACADEMIC_SEARCH', 'acl')):
        rows = pairs.build(family, root / name, 'test', 40)
        assert len(rows) >= 30 and rows == pairs.build(family, root / name, 'test', 40), family
        assert verify.verify(rows, root, unique=False) == [], (family, verify.verify(rows, root, unique=False)[:3])
        # the verifier must catch every pair once its labels are flipped
        flipped = [{**r, 'chosen': r['rejected'], 'rejected': r['chosen']} for r in rows]
        assert len({n for n, _ in verify.verify(flipped, root, unique=False)}) == len(rows), family
        assert any('similar' in why for _, why in verify.verify([rows[0], rows[0]], root))
        print(family, len(rows), 'pairs checked and flipped')
    os.environ.pop('EVALPOOL_SALT', None)
    try:
        pairs.build('ACADEMIC_SEARCH', root / 'acl', 'pool', 5)
    except SystemExit:
        pass
    else:
        raise AssertionError('The pool split must need a private salt')

docs = truth_sources.documents()
assert len(docs) == len({(d['base_url'], d['endpoints'][0]['external_path'], d['slug']) for d in docs}) == 23
for d in docs:
    q = truth_sources.QUESTIONS[d['semantics']['supported_intents'][0]][0]
    url, sent, output = truth_sources.request(d, q)
    assert url.startswith('https://') and d['auth'] == {'type': 'none'} and output
bank = next(d for d in docs if d['slug'] == 'truth-bank-of-canada-fx-now-eur')
answer = {'observations': [{'FXUSDCAD': {'v': '1.4'}, 'FXEURCAD': {'v': '1.6'}}]}
assert truth_sources.value(answer, bank['intent_mapping']['FX_NOW_EUR']['output']['rate'], {}) == 1.4 / 1.6
print('Truth sources', len(docs))
