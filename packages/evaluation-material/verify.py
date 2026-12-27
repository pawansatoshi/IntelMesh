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


def judge_cve(src, row, text):
    """Right when the CVE, score, severity and stated attack vector all match the NVD analysis."""
    cve = re.search(r'CVE-(\d+)-(\d+)', row['prompt'])
    folder = f'{cve[1]}-{int(cve[2]) // 100:02d}xx'
    d = json.loads((Path(src) / f'nvd/CVE-{cve[1]}/CVE-{folder}/{cve[0]}.json').read_text())
    nvd = next(m['cvssData'] for m in d['metrics']['cvssMetricV31'] if m['source'] == 'nvd@nist.gov')
    if any(c != cve[0] for c in re.findall(r'CVE-\d+-\d+', text)):
        return False
    body = re.sub(r'CVE-\d+-\d+|v3\.1|version 3\.1|CVSS:3\.1|out of 10', ' ', text)
    score = re.search(r'\d+(?:\.\d)?', body)
    bands = re.findall(r'\b(NONE|LOW|MEDIUM|HIGH|CRITICAL)\b', body)
    route = {'NETWORK': 'over the network', 'ADJACENT_NETWORK': 'adjacent network', 'LOCAL': 'local access', 'PHYSICAL': 'physical access'}[nvd['attackVector']]
    return (bool(score) and float(score[0]) == nvd['baseScore'] and all(b == nvd['baseSeverity'] for b in bands)
            and ('exploitable' not in text or route in text))


def judge_ranking(src, row, text):
    """Right when each CVE appears once, in the order the question's rule gives, with no false score."""
    records = {}
    for cve in set(re.findall(r'CVE-\d+-\d+', row['prompt'])):
        _, year, n = cve.split('-')
        d = json.loads((Path(src) / f'nvd/CVE-{year}/CVE-{year}-{int(n) // 100:02d}xx/{cve}.json').read_text())
        score = next(m['cvssData']['baseScore'] for m in d['metrics']['cvssMetricV31'] if m['source'] == 'nvd@nist.gov')
        records[cve] = ('cisaExploitAdd' in d, score)
    exploited_first = 'KEV' in row['prompt'] or 'Known Exploited' in row['prompt']
    ids = re.findall(r'CVE-\d+-\d+', text)
    order = sorted(records, key=lambda c: (exploited_first and not records[c][0], -records[c][1]))
    claims = re.findall(r'(CVE-\d+-\d+) \(?(\d+(?:\.\d)?)', text)
    flags = set(re.findall(r'(CVE-\d+-\d+) \(?[\d.]+[A-Z ]*, known exploited', text))
    return ids == order and all(float(v) == records[c][1] for c, v in claims) and all(records[c][0] for c in flags)


def judge_triage(src, row, text):
    return (judge_ranking if len(set(re.findall(r'CVE-\d+-\d+', row['prompt']))) > 1 else judge_cve)(src, row, text)


_WDI = {}


def wdi(src, code):
    key = (str(src), code)
    if key not in _WDI:
        with open(f'{src}/wdi/indicators/{code.lower()}/data.csv') as f:
            _WDI[key] = {(x['Country Name'], int(x['Year'])): float(x['Value']) for x in csv.DictReader(f) if x['Value']}
    return _WDI[key]


def countries(table, text):
    """Longest names first, so that Guinea is not found inside Equatorial Guinea."""
    text = re.sub(r'World (Bank|Development)', ' ', text)
    found = []
    for c in sorted({c for c, _ in table}, key=len, reverse=True):
        if c in text:
            found.append((text.index(c), c))
            text = text.replace(c, '#' * len(c))
    return [c for _, c in sorted(found)]


def close(number, value):
    places = len(number.split('.')[1]) if '.' in number else 0
    return abs(float(number) - value) <= .5 * 10 ** -places + 1e-9


def judge_macro(src, row, text):
    table = wdi(src, 'SL.UEM.TOTL.ZS')
    year = re.search(r'\b(?:19|20)\d\d\b', row['prompt'])[0]
    country = countries(table, row['prompt'])[0]
    if any(y != year for y in re.findall(r'\b(?:19|20)\d\d\b', text)):
        return False
    cleaned = re.sub(r'\b(?:19|20)\d\d\b|SL\.UEM\S+', ' ', text.replace(country, ' '))
    return close(re.search(r'-?\d+(?:\.\d+)?', cleaned)[0], table[country, int(year)])


SUBJECTS = {'life expectancy at birth': 'SP.DYN.LE00.IN', 'infant mortality rate': 'SP.DYN.IMRT.IN', 'access to electricity': 'EG.ELC.ACCS.ZS',
            'urban population share': 'SP.URB.TOTL.IN.ZS', 'forest share': 'AG.LND.FRST.ZS', 'fertility rate': 'SP.DYN.TFRT.IN',
            'parliamentary seats': 'SG.GEN.PARL.ZS', 'aged 65': 'SP.POP.65UP.TO.ZS', 'population density': 'EN.POP.DNST',
            'renewable share': 'EG.FEC.RNEW.ZS', 'mobile subscriptions': 'IT.CEL.SETS.P2', 'military spending': 'MS.MIL.XPND.GD.ZS',
            'agriculture share': 'NV.AGR.TOTL.ZS', 'education spending': 'SE.XPD.TOTL.GD.ZS', 'crude death rate': 'SP.DYN.CDRT.IN',
            'female labour force': 'SL.TLF.CACT.FE.ZS'}


def judge_claim(src, row, text):
    """Decide the claim from the data, then check the verdict and every figure quoted in the answer."""
    claim = row['prompt']
    subject = next(k for k in SUBJECTS if k in claim)
    table = wdi(src, SUBJECTS[subject])
    names = countries(table, claim)
    years = [int(y) for y in re.findall(r'\b(?:19|20)\d\d\b', claim)]
    if 'than in' in claim:
        values = [table[c, years[0]] for c in names[:2]]
        holds = values[0] > values[1] if 'higher than' in claim else values[0] < values[1]
    elif 'between' in claim:
        values = [table[names[0], y] for y in years[:2]]
        holds = values[1] > values[0] if ' rose ' in claim else values[1] < values[0]
    else:
        values = [table[names[0], years[0]]]
        limit = float(re.search(r'(?:above|below) (\d+(?:\.\d+)?)', claim)[1])
        holds = values[0] > limit if ' above ' in claim.replace('65 and above', '') else values[0] < limit
    said = re.findall(r'\b(true|false)\b', text.lower())
    body = text
    for c in names:
        body = body.replace(c, ' ')
    body = re.sub(r'per 1,000|per 100|\b(?:19|20)\d\d\b(?!\.\d)|[A-Z]{2}\.[A-Z0-9.]+', ' ', body)
    figures = re.findall(r'\d+(?:\.\d+)?', body)
    return said == [str(holds).lower()] and len(figures) == len(values) and all(close(n, v) for n, v in zip(figures, values))


_ACL = {}


def judge_acl(src, row, text):
    key = str(src)
    if key not in _ACL:
        data = {}
        for f in Path(f'{src}/acl/data/xml').glob('20[12]?.*.xml'):
            for p in ET.parse(f).getroot().iter('paper'):
                doi = p.findtext('doi')
                if doi:
                    data[doi] = (re.sub(r'\s+', ' ', ''.join(p.find('title').itertext())).strip(),
                                 [' '.join(filter(None, [a.findtext('first'), a.findtext('last')])) for a in p.findall('author')])
        _ACL[key] = data
    acl = _ACL[key]
    topic = max((t for t in acl if acl[t][0].split(': ')[-1] in row['prompt']), key=lambda t: len(acl[t][0].split(': ')[-1]))
    title, authors = acl[topic]
    doi = re.search(r'10\.18653/v1/[\w.-]*\w', text)
    names = {a for _, group in acl.values() for a in group[:1] if len(a) > 4 and a in text}
    says_other = any(a not in authors for a in names if not any(a in b for b in authors))
    says_other |= any(t in text for t, _ in acl.values() if len(t) > 30 and t != title and t not in title)
    label = re.match(r'(.{3,28}?)(?: \(|: 10\.|, see )', text)      # the short citation forms name the paper first
    says_other |= bool(label) and title.split(': ')[0].strip() not in text and label[1] not in ''.join(authors)
    return bool(doi) and doi[0] == topic and (title in text or title.split(': ')[0].strip() in text or authors[0] in text) and not says_other


_GAMES = {}
FOLDERS = {'Premier League': 'premier-league', 'Bundesliga': 'bundesliga', 'La Liga': 'la-liga', 'Serie A': 'serie-a', 'Ligue 1': 'ligue-1'}
MONTHS = 'January February March April May June July August September October November December'.split()
DAY = re.compile(r'(\d{1,2}) (' + '|'.join(MONTHS) + r') (\d{4})')


def judge_game(src, row, text):
    """Take the score from a dataset the generator does not quote, matching the two teams by name and day."""
    key = str(src)
    if key not in _GAMES:
        data = {}
        for league, folder in FOLDERS.items():
            for f in Path(f'{src}/football-second/datasets/{folder}').glob('season-*.csv'):
                with open(f) as fh:
                    for x in csv.DictReader(fh):
                        data.setdefault((league, x.get('Date')), []).append(x)
        _GAMES[key] = data
    games = _GAMES[key]
    home, score, away, league = re.match(r'(.+?) (\d+-\d+) (.+?), (Premier League|Bundesliga|La Liga|Serie A|Ligue 1),', row['truth']).groups()
    d, month, y = DAY.search(row['prompt']).groups()
    assert home in row['prompt'] and away in row['prompt']
    # the second dataset shortens names (Ath Madrid, Espanol), so compare word by word
    word = lambda a, b: difflib.SequenceMatcher(None, a, b).ratio()
    same = lambda full, short: sum(max(word(x, y) for x in full.lower().split()) for y in short.lower().split()) / len(short.split())
    game = max(games[league, f'{y}-{MONTHS.index(month) + 1:02d}-{int(d):02d}'], key=lambda x: same(home, x['HomeTeam']) + same(away, x['AwayTeam']))
    a, b = int(float(game['FTHG'])), int(float(game['FTAG']))
    winner = 'draw' if a == b else home if a > b else away
    if any(m != (d, month, y) for m in DAY.findall(text)):
        return False
    said = re.search(r'(?:Outcome|[Ww]inner)"?: "?([^"]+?)(?:\."?|\. Half.*|"|$|",.*)(?:\}|$|,| Half)', text)
    body = DAY.sub(' ', text).replace(home, 'H').replace(away, 'A')
    goals = re.search(r'home_score": (\d+), "away_score": (\d+)|(\d+)-(\d+)|H (\d+), A (\d+)', body)
    return bool(said) and bool(goals) and said[1] == winner and [int(g) for g in goals.groups() if g] == [a, b]


JUDGES = {'VULNERABILITY_TRIAGE_GENERAL': judge_triage, 'CVE_LOOKUP_CVSS': judge_cve, 'MACRO_ECONOMIC_INDICATOR_GENERAL': judge_macro, 'FACT_CHECK_GENERAL': judge_claim, 'ACADEMIC_SEARCH_GENERAL': judge_acl,
          'GAME_RESULT_GENERAL': judge_game}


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
        judge = JUDGES.get(r['intent_id'])
        if not judge:
            bad('unknown intent')
            continue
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
        print(n, rows[n].get('intent_id'), why, file=sys.stderr)
    if problems:
        sys.exit(1)
    if a.upload:
        import os
        body = ''.join(json.dumps({k: v for k, v in r.items() if not k.startswith('_')}, ensure_ascii=False) + '\n' for r in rows).encode()
        fd = os.open(a.upload, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, 'wb') as f:
            f.write(body)
        print('upload sha256', hashlib.sha256(body).hexdigest(), len(body), 'bytes')
