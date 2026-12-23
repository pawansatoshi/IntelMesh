"""Check a preference-pair upload against its primary records and the published intake limits.

    python packages/evaluation-material/verify.py POOL.jsonl --source SRC [--upload OUT.jsonl]

This is separate from the generator: it re-reads each cited record and decides from the answer text
alone whether `chosen` is right and `rejected` is wrong. --upload writes only the fields Telegraph
accepts. A pass is a machine check. It is not human review and not network admission.
"""
import argparse
import csv
import difflib
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path


def cve_record(src, cve):
    _, year, n = cve.split('-')
    d = json.loads((Path(src) / f'cve/cves/{year}/{int(n) // 1000}xxx/{cve}.json').read_text())
    return next(m['cvssV3_1']['baseScore'] for m in d['containers']['cna']['metrics'] if 'cvssV3_1' in m)


def judge_cve(src, row, text):
    """Right when every listed CVE appears once, in descending published score, with no false score."""
    asked = set(re.findall(r'CVE-\d+-\d+', row['prompt']))
    ids = re.findall(r'CVE-\d+-\d+', text)
    published = {c: cve_record(src, c) for c in asked}
    claims = re.findall(r'(CVE-\d+-\d+)\s*\(?(\d+\.\d|\d+(?=\)))', text)
    return (sorted(ids) == sorted(asked) and [published[c] for c in ids] == sorted(published.values(), reverse=True)
            and all(float(v) == published[c] for c, v in claims))


_WB = {}


def judge_macro(src, row, text):
    series = 'gdp' if 'GDP deflator' in row['prompt'] else 'consumer'
    if series not in _WB:
        _WB[series] = {(x['Country'], x['Year']): float(x['Inflation']) for x in csv.DictReader(open(f'{src}/ds-inflation/data/inflation-{series}.csv'))}
    year = re.search(r'\b(?:19|20)\d\d\b', row['prompt'])[0]
    asked = re.sub(r'World (Bank|Development)', '', row['prompt'])
    country = max((c for c, y in _WB[series] if y == year and c in asked), key=len)
    published = _WB[series][country, year]
    wrong_year = [y for y in re.findall(r'\b(?:19|20)\d\d\b', text) if y != year]
    cleaned = re.sub(r'\b(?:19|20)\d\d\b|NY\.GDP\S+|FP\.CPI\S+', ' ', text.replace(country, ' '))
    number = re.search(r'-?\d+(?:\.\d+)?', cleaned)[0]
    places = len(number.split('.')[1]) if '.' in number else 0
    return not wrong_year and abs(float(number) - published) <= .5 * 10 ** -places + 1e-9


_ACL = {}


def judge_acl(src, row, text):
    if not _ACL:
        for f in Path(f'{src}/acl/data/xml').glob('202[3-6].*.xml'):
            for p in ET.parse(f).getroot().iter('paper'):
                doi = p.findtext('doi')
                if doi:
                    _ACL[doi] = (re.sub(r'\s+', ' ', ''.join(p.find('title').itertext())).strip(),
                                 [' '.join(filter(None, [a.findtext('first'), a.findtext('last')])) for a in p.findall('author')])
    topic = max((t for t in _ACL if _ACL[t][0].split(': ')[-1] in row['prompt']), key=lambda t: len(_ACL[t][0].split(': ')[-1]))
    title, authors = _ACL[topic]
    doi = re.search(r'10\.18653/v1/[\w.-]*\w', text)
    names = {a for _, group in _ACL.values() for a in group[:1] if len(a) > 5 and a in text}
    says_other = any(a not in authors for a in names if not any(a in b for b in authors))
    says_other |= any(t in text for t, _ in _ACL.values() if len(t) > 30 and t != title and t not in title)
    return bool(doi) and doi[0] == topic and (title in text or title.split(': ')[0] in text or authors[0] in text) and not says_other


JUDGES = {'VULNERABILITY_TRIAGE_GENERAL': judge_cve, 'MACRO_ECONOMIC_INDICATOR_GENERAL': judge_macro, 'ACADEMIC_SEARCH_GENERAL': judge_acl}


def verify(rows, src, unique=True):
    problems, prompts = [], []
    for n, r in enumerate(rows):
        def bad(why):
            problems.append((n, why))
        if not 16 <= len(r['prompt']) <= 400:
            bad('prompt length')
        if len(r['truth']) > 700:
            bad('truth is longer than the judge reads')
        if any(not 8 <= len(r[k]) <= 32000 for k in ('truth', 'chosen', 'rejected')):
            bad('answer length')
        if any(ord(c) < 32 for k in ('prompt', 'truth', 'chosen', 'rejected') for c in r[k]):
            bad('control character')
        if not r['provenance']['source_url'].startswith('https://') or r['provenance']['source_kind'] != 'generated':
            bad('provenance')
        for i, p in enumerate(prompts if unique else []):
            m = difflib.SequenceMatcher(None, p, r['prompt'], autojunk=False)
            if m.real_quick_ratio() >= .85 and m.quick_ratio() >= .85 and m.ratio() >= .85:
                bad(f'question too similar to row {i}')
                break
        prompts.append(r['prompt'])
        judge = JUDGES[r['intent_id']]
        if not judge(src, r, r['chosen']):
            bad('chosen answer is not supported by the record')
        if judge(src, r, r['rejected']):
            bad('rejected answer is also right')
    return problems


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('pool')
    p.add_argument('--source', required=True)
    p.add_argument('--upload')
    p.add_argument('--training', action='store_true', help='allow repeated question wording')
    a = p.parse_args()
    rows = [json.loads(x) for x in Path(a.pool).read_text().splitlines()]
    problems = verify(rows, a.source, not a.training)
    print(json.dumps(dict(rows=len(rows), intents=Counter(r['intent_id'] for r in rows), conditions=Counter(r.get('_kind') for r in rows),
                          problems=Counter(w if 'similar' not in w else 'similar question' for _, w in problems))))
    for n, why in problems[:15]:
        print(n, why, {k: rows[n][k] for k in ('prompt', 'chosen', 'rejected')}, file=sys.stderr)
    if problems:
        sys.exit(1)
    if a.upload:
        body = ''.join(json.dumps({k: v for k, v in r.items() if not k.startswith('_')}, ensure_ascii=False) + '\n' for r in rows).encode()
        Path(a.upload).write_bytes(body)
        print('upload sha256', hashlib.sha256(body).hexdigest(), len(body), 'bytes')
