"""Turn HALLMARK's citation errors into preference pairs, to test the academic adapter on errors we did not write.

    git clone https://github.com/rpatrik96/hallmark    # MIT, pinned in external-test.yml
    python packages/evaluators/hallmark.py hallmark ACL_FOLDER hallmark.jsonl

HALLMARK (arXiv 2607.18360) labels real and corrupted citations. A corrupted citation is used only when the real one with the
same title is there too. Both answers are printed the same way, so only HALLMARK's error separates them. We wrote the question
and the layout. Papers from our own source collection are left out.
"""
import json
import re
import sys
from pathlib import Path

FIELDS = ('title', 'author', 'booktitle', 'journal', 'year', 'doi')


def norm(text):
    return re.sub(r'\W+', ' ', (text or '').lower()).strip()


def bibtex(x, kind):
    return '@%s{ref,\n%s\n}' % (kind, ',\n'.join(f'  {k} = {{{x[k]}}}' for k in FIELDS if x.get(k)))


def prose(x):
    who = x['author'].split(' and ')
    venue = x.get('booktitle') or x.get('journal')
    return f"\"{x['title']}\" by {', '.join(who[:12])}{' and others' if len(who) > 12 else ''}, {venue + ', ' if venue else ''}{x['year']}." + (f" DOI {x['doi']}." if x.get('doi') else '')


def build(root, known=()):
    data = Path(root) / 'data/v1.2'
    read = lambda name: [json.loads(line) for line in (data / f'{name}.jsonl').read_text().splitlines()]
    entries = [(name, e) for name in ('dev_public', 'test_public', 'test_crossdomain', 'stress_test') for e in read(name)]
    real = {}
    for _, e in entries + [('', e) for e in read('raw_crossdomain_valid')]:
        if e['label'] == 'VALID' and e['generation_method'] == 'scraped' and e['fields'].get('author') and e['fields'].get('year'):
            real.setdefault(norm(e['fields']['title']), e)
    rows, seen = [], set()
    for name, e in entries:
        title = norm(e['fields'].get('title'))
        if e['label'] != 'HALLUCINATED' or title not in real or title in known:
            continue
        good, bad = real[title]['fields'], e['fields']
        chosen, rejected = bibtex(good, real[title]['bibtex_type']), bibtex({**bad, 'title': good['title']}, real[title]['bibtex_type'])
        if chosen == rejected or rejected in seen or len(prose(good)) > 1000:
            continue
        seen.add(rejected)
        rows.append(dict(intent_id='ACADEMIC_SEARCH_GENERAL', prompt=f"Find the paper \"{good['title']}\" and give me its BibTeX citation.",
                         truth=prose(good), chosen=chosen, rejected=rejected, _kind=e['hallucination_type'], _key=e['bibtex_key'], _file=name))
    return rows


if __name__ == '__main__':
    known = {norm(t) for f in Path(sys.argv[2]).rglob('*.xml') for t in re.findall(r'<title>(.*?)</title>', re.sub(r'</?(?:fixed-case|i|b)>', '', f.read_text()))}
    rows = build(sys.argv[1], known)
    Path(sys.argv[3]).write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in rows))
    print(len(rows), 'pairs,', len({r['truth'] for r in rows}), 'papers,', len(known), 'known titles left out')
