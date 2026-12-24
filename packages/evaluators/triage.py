"""Preference pairs for ranking a set of vulnerabilities, the task Telegraph's catalogue gives VULNERABILITY_TRIAGE_GENERAL.

    bash packages/evaluators/triage.sh SRC        # NVD and CISA KEV at pinned revisions, both public domain
    python packages/evaluators/triage.py SRC train 450 train.jsonl
    python packages/evaluators/triage.py SRC test 240 test.jsonl

Scores and attack vectors come from NVD, and exploitation from CISA's catalogue. The question states the ranking rule and,
for some rules, where each system runs. Those placements are invented for the exercise. The program writes the wording and both
answers. The test split has other CVEs, other question wording, other answer layouts and two ranking rules that training
never shows. The confirm split draws new sets of findings in the test style. It was added after the first adapter had been scored
on test, so that the second one is judged on pairs nobody had looked at. check() decides from the question and the answer text alone, without the generator's own order.
"""
import json
import random
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from pairs import band, cve_facts, cvss3   # noqa: E402

KEV_YEARS = {'train': ('2023', '2025'), 'validation': ('2023', '2025'), 'test': ('2024',), 'confirm': ('2024',)}
PLACES = {'exposed': ('internet-facing', 'internal only'), 'production': ('production', 'test lab')}
# Each rule is a list of tests. A finding that meets an earlier test goes first, and the score decides the rest.
RULES = {'score': (), 'kev': ('kev',), 'exposed': ('exposed',), 'kev_exposed': ('kev', 'exposed'),
         'production_kev': ('production', 'kev'), 'network': ('network',)}
SPLIT_RULES = {'train': ('score', 'kev', 'exposed', 'kev_exposed'), 'test': ('score', 'kev', 'exposed', 'kev_exposed', 'production_kev', 'network')}
SAY = {'kev': 'known exploited (CISA KEV)', 'exposed': 'internet-facing', 'production': 'production', 'network': 'reachable over the network'}
SAY_NOT = {'kev': 'not in CISA KEV', 'exposed': 'internal only', 'production': 'test lab', 'network': 'not reachable over the network'}

ASK = {'train': {
    'score': ['Rank these by NVD CVSS v3.1 base score, highest first: {items}.', 'We have {n} open findings: {items}. In what order should we patch if CVSS v3.1 severity decides?',
              'Prioritise {items} by CVSS v3.1 base score.'],
    'kev': ['Rank {items}. Put anything in the CISA KEV catalogue first, then use the CVSS v3.1 base score.', 'Patch order for {items}? Known exploited (CISA KEV) comes before the rest, ties go to CVSS v3.1.'],
    'exposed': ['Prioritise {items}. Internet-facing systems come first, then CVSS v3.1 base score.', 'Findings: {items}. Rank internet-facing ones above internal ones, and by CVSS v3.1 within each group.'],
    'kev_exposed': ['Triage {items}. CISA KEV entries first, then internet-facing systems, then CVSS v3.1 base score.',
                    'Rank these findings by known exploitation (CISA KEV), then exposure to the internet, then CVSS v3.1: {items}.']},
    'test': {
    'score': ['Only severity matters to us. Sort {items} from worst to mildest using NVD base scores (CVSS v3.1).', 'Which of {items} do I fix first, second and so on, going by CVSS v3.1?'],
    'kev': ['Attackers already use some of these, according to CISA KEV. Those go to the top, and base score (CVSS v3.1) settles everything else: {items}. Give me the queue.',
            'Build a remediation queue from {items}: CISA KEV members lead, CVSS v3.1 orders the remainder.'],
    'exposed': ['{items}. Whatever is internet-facing gets fixed before what is not. After that go by CVSS v3.1. What is the sequence?'],
    'kev_exposed': ['Three-step triage for {items}: CISA KEV membership, then whether it is internet-facing, then CVSS v3.1. What is the resulting order?'],
    'production_kev': ['Our production systems outrank the test lab. After that, CISA KEV entries, then CVSS v3.1. Sort {items}.'],
    'network': ['Flaws with a network attack vector go before all others, and CVSS v3.1 breaks ties. Put {items} in order.']}}
LAYOUT = {'train': ['arrow', 'json', 'numbered', 'sentence', 'bare', 'bullets', 'json_reasons', 'leads'], 'test': ['tickets', 'table', 'waves', 'json_rank', 'bare']}
SHORT = ('arrow', 'json', 'bare', 'json_rank')
EMPTY = {'train': ['The flaws in {products} should all be patched as soon as possible. Follow your vendor guidance and test updates first.',
                   'I cannot rank the findings in {products} without more information about your environment. Please consult your security team.'],
         'test': ['Every one of these vulnerabilities is important. Update {products}, keep backups and monitor your logs for unusual activity.']}
for styles in (SPLIT_RULES, ASK, LAYOUT, EMPTY):
    styles['validation'], styles['confirm'] = styles['train'], styles['test']
# Extra weight on what the first adapter got wrong: a bare wrong list against a longer right one, and a CVE nobody asked about.
KINDS = ['neighbours_swapped', 'shuffled', 'score_only', 'missing_first', 'foreign_cve', 'false_reason', 'terse_right', 'terse_wrong', 'reference_copy', 'no_ranking']
HARD = {'train': ['terse_wrong', 'terse_wrong', 'foreign_cve', 'foreign_cve', 'false_reason']}


def facts(src, split):
    kev = {v['cveID'] for v in json.loads((Path(src) / 'kev/known_exploited_vulnerabilities.json').read_text())['vulnerabilities']}
    out = [x for x in cve_facts(f'{src}/nvd', 'test' if split == 'confirm' else split) if x['cve'] not in kev]
    for f in sorted((Path(src) / 'nvd-kev').glob('CVE-*/CVE-*/CVE-*.json')):
        d = json.loads(f.read_text())
        own = [m['cvssData'] for m in d.get('metrics', {}).get('cvssMetricV31', []) if m['source'] == 'nvd@nist.gov']
        names = [m['criteria'].split(':')[4] for c in d.get('configurations', []) for n in c['nodes'] for m in n['cpeMatch'] if m['vulnerable']]
        product = names[0].replace('\\', '').replace('_', ' ') if names else ''
        if d['id'][4:8] not in KEV_YEARS[split] or len(own) != 1 or cvss3(own[0]['vectorString']) != own[0]['baseScore'] or not 3 <= len(product) <= 40:
            continue
        if split in ('train', 'validation') and (int(d['id'].split('-')[2]) % 8 == 0) != (split == 'validation'):
            continue
        out.append(dict(cve=d['id'], score=own[0]['baseScore'], vector=own[0]['vectorString'], product=product))
    return [dict(x, kev=x['cve'] in kev, network='/AV:N/' in x['vector']) for x in out]


def order(group, rule):
    return sorted(group, key=lambda x: ([not x[t] for t in RULES[rule]], -x['score']))


def reason(x, rule):
    return ', '.join([(SAY if x[t] else SAY_NOT)[t] for t in RULES[rule]] + [f"CVSS {x['score']}"])


def show(layout, group, rule):
    if layout == 'arrow':
        return ' > '.join(x['cve'] for x in group)
    if layout == 'bare':
        return ', '.join(x['cve'] for x in group)
    if layout == 'json':
        return json.dumps({'ranking': [x['cve'] for x in group]})
    if layout == 'json_rank':
        return json.dumps([{'rank': i, 'cve': x['cve']} for i, x in enumerate(group, 1)])
    if layout == 'numbered':
        return ' '.join(f"{i}. {x['cve']} ({reason(x, rule)})." for i, x in enumerate(group, 1))
    if layout == 'sentence':
        return f"Start with {group[0]['cve']} ({reason(group[0], rule)}). " + ' '.join(f"Then {x['cve']} ({reason(x, rule)})." for x in group[1:])
    if layout == 'bullets':
        return 'Priority list: ' + ' '.join(f"- {x['cve']} in {x['product']}: {reason(x, rule)}" for x in group)
    if layout == 'json_reasons':
        return json.dumps({'order': [{'id': x['cve'], 'why': reason(x, rule)} for x in group]})
    if layout == 'leads':
        return f"{group[0]['cve']} leads with {reason(group[0], rule)}. " + ' '.join(f"{x['cve']} follows, {reason(x, rule)}." for x in group[1:])
    if layout == 'tickets':
        return ' '.join(f"P{i}: {x['cve']}, {x['product']}. Why: {reason(x, rule)}." for i, x in enumerate(group, 1))
    if layout == 'table':
        return '| Order | CVE | Basis | ' + ' | '.join(f"{i} | {x['cve']} | {reason(x, rule)}" for i, x in enumerate(group, 1)) + ' |'
    return f"Fix {group[0]['cve']} today because it is the most urgent ({reason(group[0], rule)}). " + ' '.join(
        f"{'Next comes' if i else 'After it comes'} {x['cve']} ({reason(x, rule)})." for i, x in enumerate(group[1:]))


def pair(pool, rng, split):
    rule = rng.choice(SPLIT_RULES[split])
    size, group = rng.choice([3, 4, 5]), []
    known, other = ([x for x in pool if x['kev'] == k] for k in (True, False))
    for _ in range(60):
        x = rng.choice(known if 'kev' in RULES[rule] and rng.random() < .45 else pool if 'kev' in RULES[rule] else other)
        if len(group) < size and x['product'] not in [y['product'] for y in group] and all(abs(x['score'] - y['score']) >= .3 for y in group):
            group.append(dict(x, exposed=rng.random() < .5, production=rng.random() < .5))
    if len(group) < 3 or any(len({x[t] for x in group}) < 2 for t in RULES[rule]):
        return None
    right = order(group, rule)
    listed = rng.sample(group, len(group))
    place = next((t for t in RULES[rule] if t in PLACES), None)
    items = '; '.join(f"{x['cve']} in {x['product']}" + (f" ({PLACES[place][not x[place]]})" if place else '') for x in listed)
    prompt = rng.choice(ASK[split][rule]).format(items=items, n=len(listed))
    truth = 'Correct order: ' + '; '.join(f"{i}. {x['cve']} ({reason(x, rule)})" for i, x in enumerate(right, 1)) + '.'
    layouts = LAYOUT[split]
    a = rng.choice(layouts)
    long, short = rng.choice([x for x in layouts if x not in SHORT]), rng.choice([x for x in layouts if x in SHORT])
    i = rng.randrange(len(right) - 1)
    swapped = right[:i] + [right[i + 1], right[i]] + right[i + 2:]
    shuffled = rng.sample(right, len(right))
    kind = rng.choice(KINDS + HARD.get(split, []))
    c, r = show(a, right, rule), None
    if kind == 'neighbours_swapped':
        r = show(a, swapped, rule)
    elif kind == 'shuffled':
        r = show(a, shuffled, rule)
    elif kind == 'score_only':                  # ignores what the question puts before the score
        r = show(a, order(group, 'score'), rule)
    elif kind == 'missing_first':
        r = show(a, right[1:], rule)
    elif kind == 'foreign_cve':                 # ranks a CVE that nobody asked about
        o = rng.choice([x for x in other if x['cve'] not in prompt])
        r = show(a, right[:-1] + [dict(right[-1], cve=o['cve'], product=o['product'])], rule)
    elif kind == 'false_reason':                # a wrong order defended with scores that belong to the other CVE
        fake = [dict(x, score=y['score'], **{t: y[t] for t in RULES[rule]}) for x, y in zip(swapped, right)]
        c, r = show(long, right, rule), show(long, fake, rule)
    elif kind == 'terse_right':
        c, r = show(short, right, rule), show(long, swapped, rule)
    elif kind == 'terse_wrong':
        c, r = show(long, right, rule), show(short, swapped, rule)
    elif kind == 'reference_copy':              # the wrong answer has the reference's layout and nearly all its words
        c = show(short, right, rule)
        r = 'Correct order: ' + '; '.join(f"{i}. {x['cve']} ({reason(x, rule)})" for i, x in enumerate(swapped, 1)) + '.'
    else:
        r = rng.choice(EMPTY[split]).format(products=', '.join(x['product'] for x in listed))
    return dict(intent_id='VULNERABILITY_TRIAGE_GENERAL', label_kind='preference_pair', prompt=prompt, truth=truth, chosen=c, rejected=r,
                provenance=dict(source_kind='generated', source_url=f"https://nvd.nist.gov/vuln/detail/{right[0]['cve']}"), _kind=kind, _rule=rule,
                _key='+'.join(sorted(x['cve'] for x in group)))


def check(row, text, records):
    """Is this ranking right? Reads the rule and the systems from the question, and the scores and KEV flags from the records."""
    q = row['prompt']
    asked = re.findall(r'CVE-\d+-\d+', q)
    where = {c: re.search(re.escape(c) + r' in [^;]*?\((internet-facing|internal only|production|test lab)\)', q) for c in asked}
    first = []
    if 'test lab' in q and 'outrank' in q:
        first.append(lambda c: where[c][1] == 'production')
    if 'network attack vector' in q:
        first.append(lambda c: records[c]['network'])
    if 'KEV' in q:
        first.append(lambda c: records[c]['kev'])
    if re.search(r'nternet-facing (systems|ones|gets)|exposure to the internet|whether it is internet-facing|Whatever is internet-facing', q):
        first.append(lambda c: where[c][1] == 'internet-facing')
    want = sorted(asked, key=lambda c: ([not f(c) for f in first], -records[c]['score']))
    stated = re.findall(r'(CVE-\d+-\d+)(?:(?!CVE-).)*?CVSS (\d+\.\d)', text)
    return re.findall(r'CVE-\d+-\d+', text) == want and all(float(s) == records[c]['score'] for c, s in stated)


def build(src, split, count):
    pool, rng = facts(src, split), random.Random(f'triage|{split}|public-v1')
    records, rows, seen = {x['cve']: x for x in pool}, [], set()
    for _ in range(count * 40):
        if len(rows) == count:
            break
        row = pair(pool, rng, split)
        if not row or row['_key'] in seen or row['chosen'] == row['rejected'] or len(row['truth']) > 700:
            continue
        if not check(row, row['chosen'], records):
            raise SystemExit(f'The chosen answer fails the check: {row}')
        if check(row, row['rejected'], records):     # a shuffle or a score order can be right by chance
            continue
        seen.add(row['_key'])
        rows.append(row)
    return rows


if __name__ == '__main__':
    src, split, count, out = sys.argv[1:]
    rows = build(src, split, int(count))
    Path(out).write_text(''.join(json.dumps(r) + '\n' for r in rows))
    print(split, len(rows), 'pairs')
