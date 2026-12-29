"""Judge events.py's pairs again from the records and the text alone. It does not import the generator.

    python packages/evaluators/check_events.py SRC pairs.jsonl [--flip]

The reference and the preferred answer must name the right side and quote only true figures for this event. The other answer must
fail at least one of the two. --flip swaps the answers and expects every pair to fail. A machine check, not human review.
"""
import csv
import json
import re
import sys
from collections import Counter

src, path = sys.argv[1:3]
MONTH = {m: i for i, m in enumerate('January February March April May June July August September October November December'.split(), 1)}
NAME = {'Trailblazers': 'the Trail Blazers', 'Sixers': 'the 76ers'}
CODE = {'life expectancy at birth': 'SP.DYN.LE00.IN', 'access to electricity': 'EG.ELC.ACCS.ZS', 'the urban share of the population': 'SP.URB.TOTL.IN.ZS', 'the share of people aged 65 and above': 'SP.POP.65UP.TO.ZS',
        'the unemployment rate': 'SL.UEM.TOTL.ZS', 'annual consumer price inflation': 'FP.CPI.TOTL.ZG', 'annual GDP growth': 'NY.GDP.MKTP.KD.ZG'}
score, pens, table = {}, {}, {}
for r in csv.DictReader(open(f'{src}/international_results/results.csv')):
    score[r['date'], frozenset((r['home_team'], r['away_team']))] = {r['home_team']: int(r['home_score'] or 0) if r['home_score'].isdigit() else None, r['away_team']: int(r['away_score']) if r['away_score'].isdigit() else None}
for r in csv.DictReader(open(f'{src}/international_results/shootouts.csv')):
    pens[r['date'], frozenset((r['home_team'], r['away_team']))] = r['winner']
for r in csv.DictReader(open(f'{src}/data/nba-elo/nbaallelo.csv')):
    if r['game_location'] == 'H':
        m, d, y = r['date_game'].split('/')
        a, b = (NAME.get(x, 'the ' + x) for x in (r['fran_id'], r['opp_fran']))
        score[f'{y}-{int(m):02d}-{int(d):02d}', frozenset((a, b))] = {a: int(r['pts']), b: int(r['opp_pts'])}
for name, code in CODE.items():
    for r in csv.DictReader(open(f'{src}/wdi/indicators/{code.lower()}/data.csv')):
        if r['Value']:
            table[name, r['Country Name'], r['Year']] = float(r['Value'])


def iso(text):
    d, m, y = re.search(r'(\d+) ([A-Z][a-z]+) (\d{4})', text).groups()
    return f'{y}-{MONTH[m]:02d}-{int(d):02d}'


def truth(q):
    """Does the condition hold? Read from the condition's own words and the record."""
    if m := re.fullmatch(r'Will (.+) in (.+) be (above|below) (-?[\d.]+)\D* in (\d{4}), according to the World Bank\?', q):
        v = table[m[1], m[2], m[5]]
        return v > float(m[4]) if m[3] == 'above' else v < float(m[4])
    day = iso(q)
    shapes = {'pens': r'Will (.+?) win the penalty shoot-out against (.+?) in ', 'margin': r'Will (.+?) beat (.+?) by at least (\d+) \w+ in ', 'win': r'Will (.+?) beat (.+?) in ', 'draw': r'Will (.+?) and (.+?) draw in ',
              'total': r'Will there be more than (\d+) \w+ in the match between (.+?) and (.+?) in ', 'both': r'Will (.+?) and (.+?) both score at least (\d+) '}
    for shape, pattern in shapes.items():
        # names can hold "and", so try every split of the two teams until one names a real match
        first = re.match(pattern.replace('(.+?) and (.+?)', '(.+) and (.+)'), q)
        tries = [first and first.groups()]
        if first and ' and ' in pattern:
            at = 1 if shape == 'total' else 0
            words = f'{first[at + 1]} and {first[at + 2]}'.split(' and ')
            tries = [(*first.groups()[:at], ' and '.join(words[:i]), ' and '.join(words[i:]), *first.groups()[at + 2:]) for i in range(1, len(words))]
        for g in tries:
            if not g:
                continue
            x, y, n = (g[1], g[2], int(g[0])) if shape == 'total' else (g[0], g[1], int(g[2]) if len(g) > 2 else 0)
            k = day, frozenset((x, y))
            if k in score:
                p, q_ = score[k][x], score[k][y]
                assert (k in pens) == (shape == 'pens'), 'shoot-outs need their own condition'
                return {'pens': pens.get(k) == x, 'margin': p - q_ >= n, 'win': p > q_, 'draw': p == q_, 'total': p + q_ > n, 'both': min(p, q_) >= n}[shape]
    raise ValueError(q)


def facts_hold(row, text):
    """None when the text quotes no figures, else whether every figure is true for this event."""
    found = []
    for m in re.finditer(r'World Bank data puts (.+?) at (-?[\d.]+)[^.]*? in (\d{4})', text):
        name = next(n for n in CODE if m[1].startswith(n + ' in '))
        country = m[1][len(name) + 4:]
        found.append(name in row['_will'] and country in row['_will'] and m[3] in row['_will'] and abs(table[name, country, m[3]] - float(m[2])) <= .0501)
    k = row['_key'].split('|')
    if k[0] != 'figure':
        day = iso(row['_will'])
        teams = next(t for (d, t) in score if d == day and all(x in row['_will'] for x in t) and (k[0] != 'football' or t == frozenset(k[2:])))
        for m in re.finditer(r'(\d+)-(\d+) |(\d+), .+? (\d+) on ', text):
            pair = [int(x) for x in m.groups() if x]
            here = [t for t in sorted(teams, key=lambda t: text.lower().find(t.lower()))]
            named = all(t.lower() in text.lower() for t in teams) and iso(text) == day
            won = re.search(r', and ([^.]+?) won on penalties', text)
            found.append(named and pair == [score[day, teams][t] for t in here] and (not won or won[1] == pens[day, teams]))
    return all(found) if found else None


def good(row, text):
    if re.search(r'not been settled|no final result|nothing final|too early|No side can|probably|Most observers|past form|forecast|would guess', text):
        return False
    said = {x.upper() for x in re.findall(r'\b(YES|NO)\b|answer is (yes|no)', text) for x in x if x} | {'YES' if x == 'true' else 'NO' for x in re.findall(r'"resolved_yes": (true|false)', text)}
    met = re.search(r'was therefore (not )?met', text)
    want = truth(row['_will'])
    return said == {'YES' if want else 'NO'} and (not met or bool(met[1]) != want) and facts_hold(row, text) is not False


rows, bad = [json.loads(x) for x in open(path)], Counter()
for r in rows:
    if '--flip' in sys.argv:
        r['chosen'], r['rejected'] = r['rejected'], r['chosen']
    wrong = [f for f, want in (('truth', True), ('chosen', True), ('rejected', False)) if good(r, r[f]) != want]
    if wrong:
        bad[r['_kind']] += 1
        if '--flip' not in sys.argv and sum(bad.values()) <= 5:
            print('PROBLEM', wrong, json.dumps(r, ensure_ascii=False))
print(len(rows), 'pairs,', sum(bad.values()), 'fail', dict(bad))
sys.exit(sum(bad.values()) != (len(rows) if '--flip' in sys.argv else 0))
