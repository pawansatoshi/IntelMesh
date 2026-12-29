"""Drive the rendered site at five widths. Set STATIC_PREVIEW=yes for the offline builds."""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import urlencode

from playwright.sync_api import expect, sync_playwright

WIDTHS = (360, 390, 768, 1024, 1440)
PREVIEW = os.getenv('STATIC_PREVIEW') == 'yes'
BASE = 'http://127.0.0.1:' + ('8766/' if PREVIEW else '8765/')
CHROME = shutil.which('google-chrome') or shutil.which('chromium')
CASES = 300


def launch(pw):
    return pw.chromium.launch(executable_path=CHROME)


def fits(page, name):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'Overflow in ' + name


def common(p, width, shot):
    """Behaviour shared by the full site and the synthetic preview."""
    phone = width < 820
    expect(p.locator('#proof-title')).to_contain_text('300 of 300', timeout=15000)
    assert p.locator('.proof .cells .miss').count() == 0
    fits(p, 'home')
    shot('')
    # Ask, with the answer shown before opening the tool
    p.fill('#question', 'mean of 11, 18, 15, 19, 24')
    assert '17.4' in p.inner_text('#routes')
    p.press('#question', 'Enter')
    p.wait_for_selector('#result')
    assert p.inner_text('#bench h2') == 'Sample statistics'
    assert p.input_value('#fields input') == '11, 18, 15, 19, 24'
    assert p.inner_text('#status') == 'Your input'
    p.go_back()
    p.wait_for_selector('#question')
    p.fill('#question', 'zzzz')
    expect(p.locator('#heard')).to_contain_text('Nothing fits')
    p.press('#question', 'Enter')
    assert p.is_visible('#question')
    p.fill('#question', '')
    assert p.locator('.try').count() >= 4
    # Every tool: result, stale result removal, error, reset
    p.click('[data-nav=tools]')
    tools = p.locator('#toolnav a')
    assert tools.count() == 15
    p.fill('#search', 'nonexistent')
    assert tools.count() == 0
    p.fill('#search', 'average')
    assert tools.count() == 1
    p.fill('#search', '')
    for i in range(15):
        title = tools.nth(i).inner_text()
        tools.nth(i).click()
        expect(p).to_have_title(title + ' · IntelMesh')
        expect(p.locator('#bench h2')).to_have_text(title)
        p.click('#run')
        assert p.is_visible('#result'), title
        fits(p, title)
        if title == 'Linear trend':
            assert p.locator('#plot circle.ink').count() == 8  # 7 points and the key
            shot('-tool')
        field = p.locator('#fields :is(input,textarea)').first
        field.fill('')
        assert not p.is_visible('#result'), title
        assert not p.inner_text('#problem')
        p.click('#run')
        assert p.inner_text('#problem'), title
        p.click('#reset')
        assert p.is_visible('#result') and p.inner_text('#status') == 'Synthetic example'
        if phone:
            p.click('#bench .back')
            p.wait_for_selector('#toolnav a')
    p.goto(BASE + '#/tools/trend')
    expect(p.locator('#bench h2')).to_have_text('Linear trend')
    p.click('#result summary')
    with p.expect_download() as download:
        p.click('#save')
    assert json.load(open(download.value.path()))['source'] == 'Synthetic example'
    # Bad links fall back to the example
    p.goto(BASE + '#/tools/trend?in=%7Bbroken')
    p.wait_for_selector('#result')
    p.goto(BASE + '#/tools/spread?in=' + '%7B%22values%22%3A%5B1%2C3%5D%7D')
    expect(p.locator('#fields input')).to_have_value('1, 3')
    # Evidence
    p.click('[data-nav=evidence]')
    p.wait_for_selector('#case option', state='attached')
    assert '300 of 300' in p.inner_text('#count')
    assert p.locator('#coverage i').count() == CASES
    p.select_option('#case', '299')
    assert json.loads(p.evaluate('document.querySelector("#detail").textContent'))['tool'] == 'budget'
    p.locator('#coverage i').nth(0).click()
    assert p.input_value('#case') == '0'
    fits(p, 'evidence')
    # Theme persists
    before = p.evaluate('getComputedStyle(document.body).backgroundColor')
    p.click('#theme')
    dark = p.evaluate('getComputedStyle(document.body).backgroundColor')
    assert before != dark
    p.reload()
    assert p.evaluate('getComputedStyle(document.body).backgroundColor') == dark
    p.click('#theme')


def live(p, shot):
    """Every miner form and result, driven by answers recorded from the real sources."""
    phone = p.viewport_size['width'] < 820
    recorded = json.loads(Path('tests/fixtures/miner-answers.json').read_text())['answers']
    listed = {m['slug'] for m in p.request.get(BASE + 'v1/miners').json()['miners']}
    recorded = [c for c in recorded if c['miner'] in listed]  # a miner can be held back
    assert len(recorded) > 12
    reply, sent = {}, []

    def answer(route):
        sent.append(route.request.post_data_json)
        if reply.get('abort'):
            return route.abort()
        route.fulfill(status=reply['status'], json=reply['body'])

    p.route(re.compile(r'/v1/(?!miners|route)'), answer)
    expect(p.locator('.receipts > li')).to_have_count(5)
    assert '0x9544' not in p.locator('#readiness').text_content()  # the owner's wallet stays private
    fits(p, 'network evidence')
    shot('-evidence')

    def open_(miner, **params):
        p.goto(BASE + '#/live/' + miner + '?' + urlencode(params))
        expect(p.locator('#source form')).to_be_visible()

    words = {'corroborated': 'agree', 'single_source': 'One source', 'conflict': re.compile('disagree|failed')}
    for case in recorded:
        fields = {k: str(v).lower() if isinstance(v, bool) else v for k, v in case['input'].items()}
        open_(case['miner'], intent=case['intent'], **fields)
        assert not p.inner_text('#source .answer')
        reply.update(status=200, body=dict(case, limitations=['Recorded for this test.'], served_at='2026-12-23T18:21:00Z'))
        p.click('#source .primary')
        expect(p.locator('.answer .verdict')).to_contain_text(words[case['verification']['status']])
        request = dict(sent[-1])
        title = p.locator('.tabs [aria-current]')
        assert request.pop('intent') == case['intent'] or title.inner_text() == 'Rate per US dollar', case['intent']
        for key, value in case['input'].items():
            assert request.get(key) == value, (case['intent'], key, request)
        text = p.inner_text('.answer')
        for junk in ('undefined', 'NaN', '[object', 'null'):
            assert junk not in text, (case['intent'], junk)
        for part in p.locator('.answer summary').all():
            part.click()
        fits(p, case['intent'])
        assert p.locator('.answer a:not([rel~=noopener])').count() == 0
        # A change to the question removes the old answer.
        field = p.locator('#source form :is(input:not([type=checkbox]), select)').first
        field.select_option('JPY') if field.evaluate('f => f.tagName') == 'SELECT' else field.fill('x')
        assert not p.inner_text('.answer')

    # Third-party text stays text, and unsafe links are dropped.
    hostile = json.loads(json.dumps(next(c for c in recorded if c['miner'] == 'papers')))
    hostile['result']['papers'][0].update(title='<b>Paper</b><img src=x onerror=alert(1)>')
    for source in hostile['provenance']:
        source['url'] = 'javascript:alert(1)'
    open_('papers')
    reply.update(status=200, body=dict(hostile, limitations=[]))
    p.fill('#source form input', 'perovskite')
    p.click('#source .primary')
    expect(p.locator('.answer .found').first).to_contain_text('<b>Paper</b>')
    for part in p.locator('.answer summary').all():
        part.click()
    assert p.locator('.answer img').count() == 0 and p.locator('[href^=javascript]').count() == 0

    # Failures name the source, show no value and offer a retry.
    open_('weather')
    reply.update(status=503, body={'error': {'code': 'unavailable', 'message': 'No station answered', 'retryable': True}, 'provenance': [{'source': 'MET Norway', 'ok': False}]})
    p.click('#source .primary')
    expect(p.locator('.answer')).to_contain_text('No answer from MET Norway')
    assert '°C' not in p.inner_text('.answer')
    reply.update(abort=True)
    p.get_by_text('Try again', exact=True).click()
    expect(p.locator('.answer')).to_contain_text('could not be reached')
    reply.pop('abort')
    p.fill('#source input', '')
    p.click('#source .primary')
    expect(p.locator('.answer')).to_contain_text('Enter location')

    # Swap, whole numbers and limits
    open_('fx', intent='CURRENCY_EXCHANGE_CONVERT')
    p.click('#swap')
    assert p.input_value('[name=from_currency]') == 'INR' and p.input_value('[name=to_currency]') == 'USD'
    open_('weather', intent='WEATHER_FORECAST_GENERAL')
    p.fill('[name=window_hours]', '9999')
    p.click('#source .primary')
    expect(p.locator('.answer')).to_contain_text('from 1 to')

    # Ethereum is offered only on this computer, and only while there is no wallet miner
    if all(m['slug'] != 'wallet' for m in p.request.get(BASE + 'v1/miners').json()['miners']):
        open_('ethereum')
        seen = '2026-12-18T10:00:00Z'
        for gwei, shown in (('0.000000001', '0.000000000000000001 ETH'), ('2150616692817790.593751661', '2,150,616.692817790593751661 ETH'), ('0.000000000', '0 ETH')):
            p.unroute('**/api/ethereum')
            p.route('**/api/ethereum', lambda r: r.fulfill(json=dict(balance_gwei=gwei, sources=['https://a.example', 'https://b.example'], tx_count=0, block=10, block_hash='0x' + 'a' * 64, checked_at=seen)))
            p.fill('[name=block]', '10')
            p.click('#source .primary')
            expect(p.locator('.answer .big')).to_have_text(shown)

    # Source list search, and the phone's way back
    if phone:
        p.click('#source .back')
    p.fill('#livesearch', 'zzzz')
    assert p.locator('#livenav a').count() == 0
    p.fill('#livesearch', 'inflation')
    assert p.locator('#livenav a').count() == 1
    p.fill('#livesearch', '')
    fits(p, 'live list')

    # Ask routes a public question through the real local router and answers in one step
    fx = next(c for c in recorded if c['intent'] == 'CURRENCY_EXCHANGE_CONVERT')
    reply.update(status=200, body=dict(fx, limitations=[]))
    p.goto(BASE + '#/')
    p.fill('#question', '250 dollars to rupees')
    expect(p.locator('#routes a').first).to_contain_text('Convert money')
    p.press('#question', 'Enter')
    expect(p.locator('.answer .big')).to_have_text('23,212.08 INR')
    assert sent[-1] == {'intent': 'CURRENCY_EXCHANGE_CONVERT', 'from_currency': 'USD', 'to_currency': 'INR', 'amount': 250}
    shot('-answer')

    # First-use guide is dismissed once and can be reopened
    p.goto(BASE + '#/')
    p.fill('#question', '')
    expect(p.locator('#how')).to_be_visible()
    p.click('#gotit')
    p.reload()
    expect(p.locator('#heard')).to_contain_text('start with')
    assert not p.is_visible('#how')
    p.click('#howagain button')
    assert p.is_visible('#how')

    # A late font or reference file must not move a control the reader is about to tap
    held, free = [], []
    late = re.compile(r'(woff2|jsonl)$')
    p.route(late, lambda route: route.continue_() if free else held.append(route))
    p.reload(wait_until='commit')
    expect(p.locator('#heard')).to_contain_text('start with')
    place = 'document.querySelector("#howagain button").getBoundingClientRect().top + scrollY'
    before = p.evaluate(place)
    assert '300 of' not in p.inner_text('#proof-title') and held
    free.append(True)  # A file asked for only now must pass too, or it would wait for ever
    for route in held:
        route.continue_()
    expect(p.locator('#proof-title')).to_contain_text('300 of 300', timeout=15000)
    p.unroute(late)
    p.evaluate('document.fonts.ready.then(() => 0)')
    assert abs(p.evaluate(place) - before) < 1, (before, p.evaluate(place))

    # Provider comparison
    p.click('[data-nav=network]')
    rows = p.locator('#netlist details')
    expect(rows).to_have_count(137)
    parts = p.locator('#share-bar button')
    assert sum(int(t) for t in p.locator('#share-bar strong').all_inner_texts()) == 137
    parts.nth(0).click()
    assert rows.count() == int(parts.nth(0).locator('strong').inner_text())
    parts.nth(0).click()
    p.fill('#netfind', 'currency exchange')
    assert rows.count() == 1
    rows.first.locator('summary').click()
    expect(rows.first.locator('.epochs ol')).to_have_count(2)
    fits(p, 'network')
    shot('-network')
    p.fill('#netfind', '')
    p.check('#netmine')
    served = {i['intent'] for m in p.request.get(BASE + 'v1/miners').json()['miners'] for i in m['intents']}
    expect(rows).to_have_count(len(served))
    p.select_option('#netsort', 'name')
    assert rows.first.locator('strong').text_content().startswith('Academic search')


def site(width):
    with sync_playwright() as pw:
        b = launch(pw)
        p = b.new_page(viewport=dict(width=width, height=900))
        p.set_default_timeout(15000)
        errors, requests = [], []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('request', lambda r: requests.append(r.url))
        p.goto(BASE)
        def shot(name):
            p.screenshot(path=f'/tmp/intel{width}{name}.png', full_page=True)
        common(p, width, shot)
        if PREVIEW:
            assert p.locator('#primary a').count() == 3 and p.locator('#live,#network,#how').count() == 0
            allowed = {BASE + f for f in ('', 'style.css', 'core.js', 'evaluate.js', 'find.js', 'plots.js', 'app.js')}
            assert all(u.split('#')[0] in allowed or u.startswith('blob:') for u in requests), requests
        else:
            live(p, shot)
        assert not errors, errors
        b.close()
    return f"PASS {'studio' if PREVIEW else 'site'} {width}"


def offline(args):
    demo, width = args
    with sync_playwright() as pw:
        b = launch(pw)
        p = b.new_page(viewport=dict(width=width, height=900), offline=True)
        p.set_default_timeout(8000)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('request', lambda r: None if r.url.startswith(('file:', 'blob:')) else errors.append(r.url))
        p.goto(demo)
        expect(p.locator('#proof-title')).to_contain_text('300 of 300', timeout=15000)
        p.click('.tour summary')
        fits(p, 'demo')
        p.click('[data-nav=tools]')
        p.locator('#toolnav').get_by_role('link', name='Linear trend').click()
        expect(p).to_have_title('Linear trend · IntelMesh')
        assert '3.5' in p.inner_text('#result')
        p.fill('#fields :is(input,textarea) >> nth=0', '')
        p.click('#run')
        assert p.inner_text('#problem') and not p.is_visible('#result')
        p.click('#reset')
        p.click('[data-nav=evidence]')
        p.wait_for_selector('#case option', state='attached')
        assert '300 of 300' in p.inner_text('#count')
        assert not errors, errors
        b.close()
    return f'PASS offline demo {width}'


if __name__ == '__main__':
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as pool, tempfile.TemporaryDirectory() as tmp:
        jobs = [pool.submit(site, w) for w in WIDTHS]
        if PREVIEW:
            demo = Path(tmp) / 'IntelMesh-Demo.html'
            subprocess.run([sys.executable, 'scripts/offline.py', demo], check=True)
            jobs += [pool.submit(offline, (demo.as_uri(), w)) for w in WIDTHS]
        for job in jobs:
            print(job.result(), flush=True)
