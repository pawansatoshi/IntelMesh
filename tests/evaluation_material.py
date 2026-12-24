"""Offline checks for the evaluation pair generator, verifier and truth sources. Fixtures are invented."""
import json
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / 'packages/evaluators'), str(ROOT / 'packages/evaluation-material')]
import pairs
import triage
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
    folder = root / 'nvd/CVE-2026/CVE-2026-10xx'
    folder.mkdir(parents=True)
    for n in range(60):
        cve, vector = f'CVE-2026-{1000 + n}', 'CVSS:3.1/' + vectors[n % 5]
        metrics = [{'source': 'nvd@nist.gov', 'type': 'Primary', 'cvssData': {'vectorString': vector, 'baseScore': pairs.cvss3(vector), 'baseSeverity': pairs.band(pairs.cvss3(vector)),
                                                                             'attackVector': 'LOCAL' if 'AV:L' in vector else 'NETWORK'}},
                   {'source': 'vendor@example.com', 'type': 'Secondary', 'cvssData': {'vectorString': vector, 'baseScore': 4.4}}]
        (folder / f'{cve}.json').write_text(json.dumps({'id': cve, **({'cisaExploitAdd': '2026-01-05'} if n % 7 == 0 else {}), 'vulnStatus': 'Analyzed', 'metrics': {'cvssMetricV31': metrics}, 'configurations': [
            {'nodes': [{'cpeMatch': [{'vulnerable': True, 'criteria': f'cpe:2.3:a:example:example_product_{n}:1.0'}]}]}]}))
    codes = list(pairs.INDICATORS) + ['SL.UEM.TOTL.ZS', 'SL.UEM.TOTL.MA.ZS', 'SL.UEM.TOTL.FE.ZS']
    for k, code in enumerate(codes):
        data = root / 'wdi/indicators' / code.lower()
        data.mkdir(parents=True)
        lines = ['Country Name,Country Code,Year,Value']
        lines += [f'Land{chr(65 + c)}ia,L{chr(65 + c)}X,{y},{12 + k + c * 2.13 + (y % 9) * 1.37:.5f}' for c in range(26) for y in range(1995, 2020)]
        (data / 'data.csv').write_text('\n'.join(lines))
    xml = root / 'acl/data/xml'
    xml.mkdir(parents=True)
    words = 'parsing speech retrieval grammar dialogue semantics translation morphology discourse phonology'.split()
    papers = ''.join(f'<paper id="{n}"><title>Tool{n:03d}: Careful measurement of {words[n % 10]} across {words[n // 10]} corpora number {n}</title>'
                     f'<author><first>Given{n:03d}</first><last>Family{n:03d}</last></author><doi>10.18653/v1/2025.acl-long.{n}</doi></paper>' for n in range(1, 80))
    (xml / '2025.acl.xml').write_text(f'<collection id="2025.acl"><volume id="long">{papers}</volume></collection>')
    teams = [f'Club {x}ville' for x in 'Amber Birch Cedar Dune Ember Fjord Grove Heath'.split()]
    games, second = [], ['Date,HomeTeam,AwayTeam,FTHG,FTAG,HTHG,HTAG']
    for i, home in enumerate(teams):
        for j, away in enumerate(teams):
            if i != j:
                ht, day = [i % 2, j % 2], f'2024-{1 + i:02d}-{1 + j:02d}'
                ft = [ht[0] + (i * j) % 3, ht[1] + (i + j) % 3]
                games.append({'date': day, 'team1': home, 'team2': away, 'score': {'ft': ft, 'ht': ht}})
                second.append(f'{day},{home[5:]},{away[5:]},{ft[0]},{ft[1]},{ht[0]},{ht[1]}')
    (root / 'football/2023-24').mkdir(parents=True)
    (root / 'football/2023-24/en.1.json').write_text(json.dumps({'matches': games}))
    (root / 'football-second/datasets/premier-league').mkdir(parents=True)
    (root / 'football-second/datasets/premier-league/season-2324.csv').write_text('\n'.join(second))
    for family, name in (('VULNERABILITY_TRIAGE', 'nvd'), ('TRIAGE_RANKING', 'nvd'), ('MACRO_ECONOMIC_INDICATOR', 'wdi'), ('FACT_CHECK', 'wdi'), ('ACADEMIC_SEARCH', 'acl'), ('GAME_RESULT', '.')):
        rows = pairs.build(family, root / name, 'test', 40)
        assert len(rows) >= 30 and rows == pairs.build(family, root / name, 'test', 40), family
        assert verify.verify(rows, root, unique=False) == [], (family, verify.verify(rows, root, unique=False)[:3])
        # the verifier must catch every pair once its labels are flipped
        flipped = [{**r, 'chosen': r['rejected'], 'rejected': r['chosen']} for r in rows]
        assert len({n for n, _ in verify.verify(flipped, root, unique=False)}) == len(rows), family
        assert any('similar' in why for _, why in verify.verify([rows[0], rows[0]], root))
        print(family, len(rows), 'pairs checked and flipped')
    # ranking pairs for training: 60 synthetic findings, some of them in a synthetic CISA catalogue
    (root / 'kev').mkdir()
    (root / 'nvd-kev').mkdir()
    (root / 'kev/known_exploited_vulnerabilities.json').write_text(json.dumps({'vulnerabilities': [{'cveID': f'CVE-2026-{1000 + n}'} for n in range(0, 60, 7)]}))
    for n in range(0, 60, 7):
        (root / f'nvd-kev/CVE-2024/CVE-2024-{10 + n // 10}xx').mkdir(parents=True, exist_ok=True)
        d = json.loads((folder / f'CVE-2026-{1000 + n}.json').read_text())
        (root / f'nvd-kev/CVE-2024/CVE-2024-{10 + n // 10}xx/CVE-2024-{1000 + n}.json').write_text(json.dumps({**d, 'id': f'CVE-2024-{1000 + n}'}))
    catalogue = root / 'kev/known_exploited_vulnerabilities.json'
    catalogue.write_text(catalogue.read_text().replace('CVE-2026-', 'CVE-2024-'))
    rows, records = triage.build(root, 'test', 60), {x['cve']: x for x in triage.facts(root, 'test')}
    assert len(rows) == 60 and rows == triage.build(root, 'test', 60)
    assert all(triage.check(r, r['chosen'], records) and not triage.check(r, r['rejected'], records) for r in rows)
    assert {r['_rule'] for r in rows} == set(triage.RULES)
    print('Vulnerability rankings', len(rows), 'pairs checked and flipped')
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
