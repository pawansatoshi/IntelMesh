"""Local two-reviewer numerical study. No network or auto-approval."""
import hashlib
import json
import re
import secrets
import subprocess
import sys
from pathlib import Path

BUILDER = Path(__file__).resolve().with_name('numerical-review.mjs')
SLOTS = ('A', 'B')
MODELS = {'foundation', 'candidate', 'overlap'}
CONDITIONS = ('unit', 'omission', 'boundary')


def require(ok):
    if not ok:
        raise ValueError('Inconsistent review evidence')


def unique(pairs):
    require(len(pairs) == len(dict(pairs)))
    return dict(pairs)


def read(path):
    require(path.stat().st_size <= 2_000_000)
    return json.loads(path.read_text(), object_pairs_hook=unique)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(path, data):
    with path.open('x') as f:
        json.dump(data, f, sort_keys=True)


def generate():
    rows = []
    used = set()
    for op in ('mean', 'median', 'sum', 'range', 'minimum', 'maximum'):
        for condition in CONDITIONS:
            while True:
                xs = secrets.SystemRandom().sample(range(-900, 901), 5)
                if tuple(sorted(xs)) not in used:
                    used.add(tuple(sorted(xs)))
                    break
            unit, other = secrets.SystemRandom().sample(['kg','m','s'], 2)
            value = dict(mean=sum(xs)/5, median=sorted(xs)[2], sum=sum(xs),
                         range=max(xs)-min(xs), minimum=min(xs), maximum=max(xs))[op]
            limit = secrets.choice([.05, .25, .5])
            edge = round(value + limit, 6)
            task = dict(operation=op, values=xs, unit=unit, tolerance=limit)
            second = dict(unit=dict(value=edge, unit=other), omission=dict(value=edge),
                          boundary=dict(value=round(edge+.000001,6), unit=unit))[condition]
            pair = secrets.token_hex(12)
            for answer in (dict(value=edge, unit=unit), second):
                rows.append(dict(pair=pair, condition=condition, source='synthetic-panel-v1',
                                 template=op+'-'+condition, split='test',
                                 task=task, result=answer, key=secrets.token_hex(12)))
    secrets.SystemRandom().shuffle(rows)
    return rows


def identity(row):
    return json.dumps([row['task'],row['result']], sort_keys=True)


def prepare(root):
    root.mkdir(mode=0o700, parents=True, exist_ok=False)
    rows = generate()
    write(root/'manifest.json', rows)
    write(root/'inputs.json', [{k:r[k] for k in ('task','result')} for r in rows])
    files = ['manifest.json','inputs.json']
    for slot in SLOTS:
        work = root/slot
        (work/'private').mkdir(parents=True)
        subprocess.run(['node', BUILDER, 'build', '../inputs.json'], cwd=work, check=True)
        files.append(slot+'/private/Numerical.html')
    write(root/'freeze.json', {f:digest(root/f) for f in files})
    return digest(root/'freeze.json')


def score(x):
    return type(x) is int and x in (0,5,10)


def person(record):
    require(record['consent'] is True and record['independent'] is True)
    for field in ('alias','consentRecord','channel','conflictCheck'):
        require(isinstance(record[field], str) and record[field].strip())
    return record['alias'].strip().casefold()


def reconcile(root, pin, prediction_pin=None):
    require(digest(root/'freeze.json') == pin)
    for file, expected in read(root/'freeze.json').items():
        require(digest(root/file) == expected)
    rows = read(root/'manifest.json')
    keys = {identity(r):r['key'] for r in rows}
    require(len(rows) == len(keys) == 36)
    people = read(root/'consent.json')
    require(len({person(people[s]) for s in SLOTS}) == 2)
    require(people['A']['consentRecord'].strip() != people['B']['consentRecord'].strip())
    votes = {}
    for slot in SLOTS:
        html = (root/slot/'private/Numerical.html').read_text()
        packet = json.loads(re.search(r'^const packet = (.+)$', html, re.M)[1])
        raw = read(root/slot/'response.json')
        require(set(raw) == {'packet','reviews'} and raw['packet'] == packet['id']
                and people[slot]['packet'] == packet['id'])
        require(isinstance(raw['reviews'],list) and len(raw['reviews']) == len(rows))
        decisions = {}
        for item, response in zip(packet['items'],raw['reviews'],strict=True):
            require(set(response) == {'id','score'} and item['id'] == response['id'])
            value = response['score']
            require(score(value) or value == 'unsure')
            decisions[keys[identity(item)]] = value
        require(len(decisions) == len(rows))
        votes[slot] = decisions
    agreed, flagged = {}, {}
    for key, a in votes['A'].items():
        b = votes['B'][key]
        if a == b and score(a):
            agreed[key] = a
        else:
            flagged[key] = 'abstention' if 'unsure' in (a,b) else 'disagreement'
    decisions = root/'adjudication.json'
    if decisions.exists():
        third = person(people['C'])
        require(all(third != person(people[s]) and
                    people['C']['consentRecord'].strip() != people[s]['consentRecord'].strip()
                    for s in SLOTS))
        for key, entry in read(decisions).items():
            require(key in flagged and score(entry['score']) and
                    isinstance(entry['reason'],str) and entry['reason'].strip())
            agreed[key] = entry['score']
    report = dict(freeze=pin, source='synthetic', independence='requires manual verification',
                  flagged=flagged, pending=sorted(set(flagged)-set(agreed)),
                  initialAgreement=len(rows)-len(flagged), resolved=len(agreed))
    predictions = root/'predictions.json'
    if len(agreed) == len(rows) and prediction_pin is not None:
        require(digest(predictions) == prediction_pin)
        pred = read(predictions)
        require(pred['freeze'] == pin and set(pred['models']) == MODELS)
        models = {}
        for name, entry in pred['models'].items():
            require(isinstance(entry['version'],str) and entry['version'].strip())
            require(set(entry['scores']) == set(agreed) and all(map(score,entry['scores'].values())))
            models[name] = entry['scores']
        audit = subprocess.check_output(['node',BUILDER,'audit','response.json'],cwd=root/'B')
        models['rule'] = {keys[identity(item)]:ref['reference'] for item,ref in
                          zip(packet['items'],json.loads(audit)['results'],strict=True)}
        report['metrics'] = compare(rows, agreed, models)
    return report


def compare(rows, truth, models):
    results = {}
    for name, guesses in models.items():
        correct = {k for k,v in truth.items() if guesses[k] == v}
        pairs = {r['pair'] for r in rows}
        incomplete = {r['pair'] for r in rows if r['key'] not in correct}
        results[name] = dict(correct=len(correct), total=len(rows),
                             completePairs=len(pairs-incomplete), pairs=len(pairs),
                             byCondition={c:sum(r['key'] in correct for r in rows
                                                if r['condition']==c) for c in CONDITIONS})
    a, b = results['candidate'], results['foundation']
    passed = (100*a['correct'] >= 65*len(rows) and a['completePairs'] > b['completePairs']
              and all(a['byCondition'][c] >= b['byCondition'][c] for c in CONDITIONS))
    return dict(localThresholdOnly=passed, models=results)


if __name__ == '__main__':
    try:
        root = Path('private/panel')
        if sys.argv[1:] == ['prepare']:
            print(prepare(root))
        elif len(sys.argv) in (3,4) and sys.argv[1]=='compare':
            print(json.dumps(reconcile(root,*sys.argv[2:]),indent=2))
        else:
            raise ValueError()
    except (OSError, ValueError, KeyError, TypeError, AttributeError, subprocess.SubprocessError):
        sys.exit('Panel unavailable. Check the freeze digest, consent, packet and response files.')
