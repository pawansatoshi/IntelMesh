"""Drive the rendered site at five widths. Set STATIC_PREVIEW=yes for the offline builds."""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys
import tempfile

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
    assert 'Nothing fits' in p.inner_text('#heard')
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
    seen = '2026-12-18T10:00:00Z'
    def answer(path, status=200, **body):
        p.unroute('**/api/' + path) if path in answered else answered.add(path)
        p.route('**/api/' + path, lambda r: r.fulfill(status=status, json=body))
    answered = set()
    def open_(name):
        p.goto(BASE + '#/live/' + name)
        p.wait_for_selector(f'#{name} form')
    def ask(name, text):
        p.click(f'#{name} .primary')
        expect(p.locator(f'#{name} .answer')).to_contain_text(text)
        fits(p, name)
    p.wait_for_selector('#network table')
    assert p.locator('#network table').first.locator('tr').count() == 7
    fits(p, 'network evidence')
    shot('-evidence')

    open_('temperature')
    assert not p.inner_text('#temperature .answer')
    answer('temperature?*', temperature_c=0, station='KBOS', source='https://api.weather.gov/stations/KBOS/observations/latest', observed_at=seen, retrieved_at=seen)
    ask('temperature', '0 °C')
    p.select_option('#temperature select', 'Denver')
    assert not p.inner_text('#temperature .answer')
    answer('temperature?*', 503, error='Observation unavailable')
    ask('temperature', 'Observation unavailable')
    assert '°C' not in p.inner_text('#temperature .answer')
    answer('temperature?*', temperature_c=-4, station='KDEN', source='https://example.org', observed_at=seen, retrieved_at=seen)
    p.get_by_text('Try again', exact=True).click()
    p.get_by_text('-4 °C').wait_for()

    open_('ethereum')
    p.fill('#ethereum [name=block]', '-1')
    ask('ethereum', 'whole block number')
    p.fill('#ethereum [name=block]', '10')
    eth = dict(sources=['https://a.example', 'https://b.example'], tx_count=0, block=10, block_hash='0x' + 'a' * 64, checked_at=seen)
    for gwei, shown in (('0.000000001', '0.000000000000000001 ETH'), ('2150616692817790.593751661', '2,150,616.692817790593751661 ETH'), ('0.000000000', '0 ETH')):
        answer('ethereum', balance_gwei=gwei, **eth)
        ask('ethereum', shown)
        p.fill('#ethereum [name=block]', '10')
    answer('ethereum', 409, error='Conflicting or unfinalized evidence')
    ask('ethereum', 'Conflicting')
    assert 'ETH' not in p.inner_text('#ethereum .answer')

    open_('price')
    answer('price?*', price_usd=123.5, observed_at=seen, retrieved_at=seen, source='https://example.org')
    ask('price', '123.5 USD')
    p.select_option('#price select', 'SOL')
    assert not p.inner_text('#price .answer')

    open_('convert')
    answer('convert?*', converted_amount=8123, reference_date='2026-12-17', retrieved_at=seen, source='https://example.org')
    ask('convert', '8,123 INR')
    shot('-convert')
    p.click('#swap')
    assert p.input_value('#convert [name=from_currency]') == 'INR' and p.input_value('#convert [name=to_currency]') == 'USD'
    assert not p.inner_text('#convert .answer')
    p.fill('#convert [name=amount]', '-3')
    ask('convert', 'positive amount')

    open_('papers')
    answer('papers?*', total_matches=1, brief='Example', paper_titles=['<b>Synthetic</b> title'], dois=['10.1000/test'], source='javascript:alert(1)', retrieved_at=seen)
    ask('papers', '<b>Synthetic</b> title')
    assert p.locator('#papers .found a').get_attribute('href') == 'https://doi.org/10.1000/test'
    assert p.locator('[href^=javascript]').count() == 0
    p.fill('#papers input', '')
    ask('papers', 'Enter a topic')

    open_('forecast')
    answer('forecast?*', temp_min_c=0, temp_max_c=10, condition='Clear', precipitation_probability_pct=30, source='https://example.org', window_hours=24, when=seen, issued_at=seen, retrieved_at=seen)
    ask('forecast', '30%')
    p.unroute('**/api/forecast?*')
    p.route('**/api/forecast?*', lambda r: r.abort())
    ask('forecast', 'could not be reached')

    p.goto(BASE + '#/')
    p.fill('#question', '250 EUR to JPY')
    p.press('#question', 'Enter')
    p.wait_for_selector('#convert form')
    assert [p.input_value(f'#convert [name={n}]') for n in ('amount', 'from_currency', 'to_currency')] == ['250', 'EUR', 'JPY']
    assert not p.inner_text('#convert .answer')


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
            assert p.locator('#primary a').count() == 3 and p.locator('#live,#network').count() == 0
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
        p.get_by_role('link', name='Linear trend').click()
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
