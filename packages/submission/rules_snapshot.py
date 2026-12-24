"""Read the public rules pages and print their text, so a change can be found. No sign-in, no key."""
import hashlib, html, re, sys, urllib.error, urllib.request

PAGES = ['dashboard/hackathon/season-2/part-2/rules', 'dashboard/hackathon/season-2/part-2',
         'docs/using/hackathon-submission-api', 'docs/scoring/build-a-scoring-module',
         'docs/protocol/addresses-and-params', 'docs/miners/miner-registration', 'dashboard/faucet',
         'docs/scoring/contribute-evaluation-data', 'dashboard/hackathon/season-2/rules', 'docs/bounties/evaluation-material',
         'docs/bounties/rules-and-rewards', 'docs/bounties/questions', 'docs/bounties/season-two', 'docs/using/api-keys']


def text(page):
    page = re.sub(r'(?s)<(script|style|svg)\b.*?</\1>', ' ', page)
    page = re.sub(r'(?i)</(p|li|h\d|tr|div|section|dt|dd)>|<br\s*/?>', '\n', page)
    lines = (re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip() for x in page.split('\n'))
    return '\n'.join(x for x in lines if x)


if __name__ == '__main__':
    for path in sys.argv[1:] or PAGES:
        url = 'https://anjoman.ai/' + path
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'rules-check'}), timeout=30) as r:
                page, date = r.read().decode(), r.headers.get('Date')
        except urllib.error.HTTPError as e:
            print(f'##### {url} HTTP {e.code}')
            continue
        plain = text(page)
        print(f'##### {url} {date} sha256 {hashlib.sha256(plain.encode()).hexdigest()}\n{plain}')
        links = sorted(set(re.findall(r'href="(https?://[^"]+|/[^"]*(?:rule|term|prize|bount|faucet|docs/)[^"]*)"', page)))
        print('LINKS', *links, sep='\n')
        if path == PAGES[0] and len(plain) < 2000:
            sys.exit('The rules page has almost no text. It may need a browser.')
