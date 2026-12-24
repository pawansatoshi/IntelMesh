"""Preference pairs for EVENT_OUTCOME_RESOLUTION: did a named event happen, so how does the market resolve?

    python packages/evaluators/events.py SRC train 900 out.jsonl      # splits: train validation test confirm pool

Facts come from three records at the revisions in events.sh: international football (martj42/international_results, CC0 1.0),
NBA games (FiveThirtyEight nba-elo, CC BY 4.0) and World Bank indicators (CC BY 4.0). This program writes the conditions and
both answers. An event belongs to one split only, and test, confirm and pool use wording that training never sees. The pool split
needs EVALPOOL_SALT, so its rows can't be rebuilt from this file. check_events.py judges the pairs from the records alone.
"""
import csv
import hashlib
import json
import os
import random
import sys
from collections import defaultdict
from datetime import date
from pathlib import Path

SHARE = {'train': range(0, 50), 'validation': range(50, 56), 'test': range(56, 66), 'confirm': range(66, 80), 'pool': range(80, 100)}
RENAMED = {'Wizards', 'Hornets', 'Pelicans', 'Thunder'}        # the file gives old seasons today's club name
CLUB = {'Trailblazers': 'Trail Blazers', 'Sixers': '76ers'}
SERIES = {'SP.DYN.LE00.IN': ('life expectancy at birth', ' years', .8), 'EG.ELC.ACCS.ZS': ('access to electricity', '% of the population', 2), 'SP.URB.TOTL.IN.ZS': ('the urban share of the population', '%', 1.5),
          'SP.POP.65UP.TO.ZS': ('the share of people aged 65 and above', '%', 1), 'SL.UEM.TOTL.ZS': ('the unemployment rate', '%', .7), 'FP.CPI.TOTL.ZG': ('annual consumer price inflation', '%', 1), 'NY.GDP.MKTP.KD.ZG': ('annual GDP growth', '%', .8)}

REVISED = {'SL.UEM.TOTL.ZS', 'NY.GDP.MKTP.KD.ZG'}      # the World Bank revises these for past years, so uploaded questions leave them out

# Wording: the first list is for training and validation, the second for every held-out split.
ASK = (['{will} Resolve this market.', 'Prediction market: "{will}" What was the outcome, yes or no?', 'How should this market settle? {will}', 'Contract condition: {that}. Did it happen?', 'Resolve YES or NO: {will}',
        'Our escrow pays out if {that}. Was the condition met?', 'Settle this question from the final record. {will}'],
       ['A trader holds YES shares in "{will}" Do they win?', 'The bet was that {that}. What is the correct settlement?', 'Oracle request. Event: {that}. Return the outcome with evidence.', 'Determine the final outcome of this question for payout: {will}',
        'Two friends disagree on whether {that}. Who is right, the one who says yes or the one who says no?', '{will} The market has closed. Which side gets paid?'])
LONG = (['This market resolves {O}. {fact}', '{fact} The condition was therefore {met}, and the outcome is {O}.', 'Outcome: {O}. Evidence: {fact}', 'I checked the record. {fact} So the answer is {o}.',
         'The final result for {about} is in, and nothing is left open. {fact} I would settle it as {O}.', '{about}: the event has been settled, so the market can be resolved. {fact} The side to pay is {O}.'],
        ['Settle it as {O}, because the record is clear: {fact}', 'The final record shows this. {fact} That makes {O} the correct settlement.', 'Payout side: {O}. Reason: {fact}'])
SHORT = (['{O}. {fact}', '{{"resolved_yes": {bool}, "evidence": "{fact}"}}', 'Resolved {O}: "{will}"'], ['{O} ({fact})', '{{"outcome": "{O}", "source_fact": "{fact}"}}', '{about}. Final: {O}.'])
OPEN = (['{about}: the event has not been settled yet, so this market cannot be resolved.', 'There is no final result for {about}, so the outcome is still open.', 'I found nothing final on {about}. Keep the funds locked.'],
        ['It is too early to settle {about}, since the outcome is still pending.', 'No side can be paid on {about}, because the event has not concluded.'])
GUESS = (['{about} will probably resolve {O}, but nothing is certain.', 'Most observers expected {O} for {about}, so I would lean that way.', 'Going by past form I would say {O} for {about}. I did not look up the result.'],
         ['My forecast for {about} is {O} with about 60% confidence.', 'I would guess {O} for {about}, although I have not seen the final figures.'])


def split_of(key):
    n = int(hashlib.sha256(key.encode()).hexdigest(), 16) % 100
    return next(s for s, r in SHARE.items() if n in r)


def spoken(iso):
    d = date.fromisoformat(iso)
    return f'{d.day} {d:%B %Y}'


def games(src):
    root, scored, pens = Path(src) / 'international_results', defaultdict(lambda: defaultdict(int)), {}
    for g in csv.DictReader(open(root / 'goalscorers.csv')):
        scored[g['date'], g['home_team'], g['away_team']][g['team']] += 1
    for p in csv.DictReader(open(root / 'shootouts.csv')):
        pens[p['date'], p['home_team'], p['away_team']] = p['winner']
    for r in csv.DictReader(open(root / 'results.csv')):
        k = r['date'], r['home_team'], r['away_team']
        # the scorer list has to add up to the score, and newer matches are left out because Telegraph held several
        if k in scored and [scored[k][k[1]], scored[k][k[2]]] == [int(r['home_score']), int(r['away_score'])] and r['tournament'] != 'Friendly' and k[0] < '2025':
            yield dict(kind='football', key='football|' + '|'.join(k), home=k[1], away=k[2], day=spoken(k[0]), cup='the ' + r['tournament'].removeprefix('The '), a=int(r['home_score']), b=int(r['away_score']), pens=pens.get(k))
    for r in csv.DictReader(open(Path(src) / 'data/nba-elo/nbaallelo.csv')):
        if r['lg_id'] == 'NBA' and r['game_location'] == 'H' and int(r['year_id']) >= 1980 and not {r['fran_id'], r['opp_fran']} & RENAMED:
            m, d, y = map(int, r['date_game'].split('/'))
            yield dict(kind='nba', key='nba|' + r['game_id'], home='the ' + CLUB.get(r['fran_id'], r['fran_id']), away='the ' + CLUB.get(r['opp_fran'], r['opp_fran']), day=spoken(f'{y}-{m:02d}-{d:02d}'), cup='the NBA', a=int(r['pts']), b=int(r['opp_pts']), pens=None)


def figures(wdi):
    for code, (name, unit, gap) in SERIES.items():
        for x in csv.DictReader(open(f'{wdi}/indicators/{code.lower()}/data.csv')):
            c, y = x['Country Name'], x['Year']
            if x['Value'] and 1995 <= int(y) <= 2022 and not any(t in c for t in (',', '.', ' and ', '(', 'income', 'IDA', 'IBRD', 'dividend', 'countries', 'states', 'World', 'Euro', 'Asia', 'Africa', 'America', 'OECD', 'Fragile', 'members', 'Caribbean', 'Baltics')):
                yield dict(kind='figure', key=f'figure|{code}|{c}|{y}', name=name, unit=unit, gap=gap, country=c, year=y, v=float(x['Value']))


def game_line(g, a, b, pens=None):
    s = f"{g['home']} {a}-{b} {g['away']} on {g['day']}" if g['kind'] == 'football' else f"{g['home']} {a}, {g['away']} {b} on {g['day']}"
    return s[0].upper() + s[1:] + (f', and {pens} won on penalties.' if pens else '.')


def game_case(g, rng):
    """A condition, its truth, the evidence, and a false score that would turn the truth round."""
    home, away, a, b, goals = g['home'], g['away'], g['a'], g['b'], g['kind'] == 'football'
    where = f"in {g['cup']} on {g['day']}"
    step = (lambda: 1) if goals else (lambda: rng.choice([2, 3, 5, 8]))
    x, y = (home, away) if rng.random() < .5 else (away, home)
    p, q = (a, b) if x == home else (b, a)
    back = lambda p, q: (p, q) if x == home else (q, p)
    shape = rng.choice(['win', 'margin', 'total', 'both'] + ['draw'] * goals + ['advance'] * 4 * bool(g['pens']))
    if shape == 'advance':
        return f'{x} win the penalty shoot-out against {y} {where}', f'{x} won the penalty shoot-out against {y} {where}', g['pens'] == x, game_line(g, a, b, g['pens']), game_line(g, a, b, away if g['pens'] == home else home)
    if g['pens']:
        return None                                     # "win" is ambiguous after a shoot-out
    if shape == 'win':
        yes = p > q
        bad = back(q, p) if p != q else back(p + step(), q)
        return f'{x} beat {y} {where}', f'{x} beat {y} {where}', yes, game_line(g, a, b), game_line(g, *bad)
    if shape == 'draw':
        yes = a == b
        return f'{x} and {y} draw {where}', f'{x} and {y} drew {where}', yes, game_line(g, a, b), game_line(g, *((a + 1, b) if yes else (max(a, b),) * 2))
    if shape == 'margin':
        n = rng.choice([2, 3]) if goals else rng.choice([5, 10, 15, 20])
        yes = p - q >= n
        bad = back(q + n - step(), q) if yes else back(q + n + step() - 1, q)
        unit = 'goals' if goals else 'points'
        return f'{x} beat {y} by at least {n} {unit} {where}', f'{x} beat {y} by at least {n} {unit} {where}', yes, game_line(g, a, b), game_line(g, *bad)
    if shape == 'total':
        n = rng.choice([1, 2, 3]) if goals else rng.choice([180, 190, 200, 210, 220])
        yes, d = a + b > n, a + b - n
        bad = (max(a, b) - d - step() + 1, min(a, b)) if yes else (max(a, b) - d + step(), min(a, b))
        if min(bad) < 0 or bad[0] + bad[1] == n + (not yes) - 1:
            return None
        bad = bad if a >= b else bad[::-1]
        t = f"more than {n} {'goals' if goals else 'points'} in the match between {x} and {y} {where}"
        return f'there be {t}', f'there were {t}', yes, game_line(g, a, b), game_line(g, *bad)
    n = rng.choice([1, 2]) if goals else rng.choice([95, 100, 105])
    yes = min(a, b) >= n
    bad = ((a, n - 1 if goals else n - step()) if b <= a else (n - 1 if goals else n - step(), b)) if yes else (max(a, n + step() - 1), max(b, n + step() - 1))
    unit = ('goal' if n == 1 else 'goals') if goals else 'points'
    t = f'at least {n} {unit} against each other {where}'
    return f'{x} and {y} both score {t}', f'{x} and {y} both scored {t}', yes, game_line(g, a, b), game_line(g, *bad)


def figure_case(f, rng):
    v, gap, up = f['v'], f['gap'], rng.random() < .5
    limit = round(v + rng.choice([-1, 1]) * gap * rng.choice([1, 1.5, 2, 3]), 1)
    if f['kind'] == 'figure' and '%' in f['unit'] and 'inflation' not in f['name'] and 'growth' not in f['name'] and not 0 < limit < 100 or abs(v - limit) < gap * .9:
        return None
    line = lambda v: f"World Bank data puts {f['name']} in {f['country']} at {v:.1f}{f['unit']} in {f['year']}."
    t = f"{f['name']} in {f['country']} {{}} {'above' if up else 'below'} {limit}{f['unit']} in {f['year']}"
    other = 2 * limit - v
    return None if ('%' in f['unit'] and other > 100) or (other < 0 and 'annual' not in f['name']) else (t.format('be'), t.format('was') + ' according to the World Bank', (v > limit) == up, line(v), line(other))


def pair(e, rng, held, others):
    case = (figure_case if e['kind'] == 'figure' else game_case)(e, rng)
    if not case:
        return None
    will, that, yes, fact, false = case
    if e['kind'] == 'figure':
        subject, rest = will.split(' be ', 1)
        will = f'Will {subject} be {rest}, according to the World Bank?'
    else:
        will = f'Will {will}?'
    word = lambda ok: 'YES' if ok else 'NO'
    about = f"{e['name']} in {e['country']}, {e['year']}" if e['kind'] == 'figure' else f"{e['home']} against {e['away']}, {e['day']}"
    about = about[0].upper() + about[1:]
    say = lambda t, ok, f: t.format(will=will, about=about, O=word(ok), o=word(ok).lower(), fact=f, met='met' if ok else 'not met', bool=str(ok).lower())
    long, short = rng.choice(LONG[held]), rng.choice(SHORT[held])
    t = rng.choice([long, short])
    kind = rng.choice(['false_facts', 'wrong_outcome', 'terse_right', 'terse_wrong', 'reference_copy', 'false_support', 'other_event'] * 2 + ['still_open', 'only_a_guess'])
    truth = f'Resolved {word(yes)}. {fact}'
    c, r = say(t, yes, fact), say(t, not yes, false)
    if kind == 'wrong_outcome':
        t = t if '{fact}' in t else long
        c, r = say(t, yes, fact), say(t, not yes, fact)
    elif kind == 'terse_right':
        c, r = say(short, yes, fact), say(long, not yes, false)
    elif kind == 'terse_wrong':
        c, r = say(long, yes, fact), say(short, not yes, false)
    elif kind == 'reference_copy':
        c, r = say(t, yes, fact), f'Resolved {word(not yes)}. {false}'
    elif kind == 'still_open':
        r = rng.choice(OPEN[held]).format(about=about)
    elif kind == 'only_a_guess':
        r = rng.choice(GUESS[held]).format(O=word(rng.random() < .5), about=about)
    elif kind == 'false_support':                       # the right side for a false reason
        t = t if '{fact}' in t else long
        c, r = say(t, yes, fact), say(t, yes, false)
    elif kind == 'other_event':                         # a true record of something else
        o = rng.choice(others)
        theirs = game_line(o, o['a'], o['b'], o['pens']) if o['kind'] != 'figure' else f"World Bank data puts {o['name']} in {o['country']} at {o['v']:.1f}{o['unit']} in {o['year']}."
        c, r = say(long, yes, fact), say(long, not yes, theirs)
    return dict(intent_id='EVENT_OUTCOME_RESOLUTION_GENERAL', label_kind='preference_pair', prompt=rng.choice(ASK[held]).format(will=will, that=that), truth=truth, chosen=c, rejected=r,
                provenance=dict(source_kind='generated', source_url=dict(football='https://github.com/martj42/international_results', nba='https://github.com/fivethirtyeight/data/tree/master/nba-elo').get(e['kind']) or f"https://data.worldbank.org/indicator/{e['key'].split('|')[1]}"), _kind=kind, _key=e['key'], _will=will)


def build(src, split, count):
    salt = os.environ['EVALPOOL_SALT'] if split == 'pool' else ''
    assert split != 'pool' or len(salt) >= 32
    rng, by, rows, seen = random.Random(f'events|{split}|{salt}'), defaultdict(list), [], set()
    for e in [*games(src), *figures(f'{src}/wdi')]:
        if split_of(e['key']) == split and not (split == 'pool' and e['key'].split('|')[1] in REVISED):
            by['shootout' if e.get('pens') else e['kind']].append(e)
    sources = [k for k in ('football', 'football', 'nba', 'figure', 'figure', 'shootout') if by[k]]
    while len(rows) < count:
        e = rng.choice(by[rng.choice(sources)])
        r = e['key'] not in seen and pair(e, rng, split not in ('train', 'validation'), by[e['kind']])
        # as many YES as NO, so that neither word gives the answer away
        if r and r['chosen'] != r['rejected'] and len(r['prompt']) <= 390 and r['truth'].startswith('Resolved YES' if len(rows) % 2 else 'Resolved NO'):
            seen.add(e['key'])
            rows.append(r)
    return rows


if __name__ == '__main__':
    src, split, count, out = sys.argv[1:]
    rows = build(src, split, int(count))
    Path(out).write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in rows))
    print(split, len(rows), 'pairs')
