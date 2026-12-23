"""Use the public website as a visitor would, with live answers. Usage: python tests/public.py https://host/ [picture folder]

Every miner is asked its own example once. A clear refusal is reported, not hidden, and does not fail the run.
The site itself fails the run: a script error, sideways overflow, a missing header or an answer that never settles.
"""
import json
import re
import shutil
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

SITE = sys.argv[1].rstrip('/') + '/'
PICTURES = Path(sys.argv[2]) if len(sys.argv) > 2 else None
CHROME = shutil.which('google-chrome') or shutil.which('chromium')
SIZES = {'phone': (360, 800), 'tablet': (820, 1180), 'desktop': (1440, 900)}


def settled(page):
    """Wait for an answer or an honest failure, and return which."""
    page.locator('.answer :is(.big, .bad)').first.wait_for(timeout=40000)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'Overflow at ' + page.url
    if page.locator('.answer .big').count():
        return page.inner_text('.answer .verdict strong'), page.inner_text('.answer .big')
    return 'No answer', page.inner_text('.answer .bad')


def visit(browser, name):
    width, height = SIZES[name]
    phone = name == 'phone'
    page = browser.new_page(viewport=dict(width=width, height=height), device_scale_factor=2 if phone else 1, is_mobile=phone, has_touch=phone)
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def picture(label):
        if PICTURES:
            page.screenshot(path=PICTURES / f'{name}-{label}.jpg', type='jpeg', quality=60)

    response = page.goto(SITE)
    policy = response.headers
    assert "default-src 'self'" in policy.get('content-security-policy', ''), 'No content security policy'
    # The host decides what to compress by file type, so each text type is checked.
    for name in ('app.mjs', 'style.css', 'network.json', 'references.jsonl'):
        coding = page.request.get(SITE + name).headers.get('content-encoding')
        print('coding', name, coding)
        assert coding, name + ' arrived uncompressed'
    assert policy.get('x-content-type-options') == 'nosniff'
    expect(page.locator('#proof-title')).to_contain_text('300 of 300')
    picture('ask')
    page.fill('#question', '250 USD to INR')
    page.press('#question', 'Enter')
    page.locator('#source form').wait_for()
    print(name, 'ask', *settled(page), sep=' | ')
    page.wait_for_timeout(900)
    picture('answer')
    for view, ready in {'tools/trend': '#result svg', 'network': '#netlist details', 'evidence': '.receipts > li'}.items():
        page.goto(SITE + '#/' + view)
        page.locator(ready).first.wait_for()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'Overflow in ' + view
        picture(view.split('/')[0])
    if phone:
        miners = page.request.get(SITE + 'v1/miners').json()['miners']
        answered = 0
        for miner in miners:
            page.goto(SITE + '#/live/' + miner['slug'])
            expect(page.locator('#source h2')).to_have_text(miner['name'])
            page.click('#source .primary')
            said, value = settled(page)
            answered += said != 'No answer'
            print('miner', miner['slug'], said, re.sub(r'\s+', ' ', value), sep=' | ')
        print(f'{answered} of {len(miners)} miners answered their example')
    assert not errors, errors
    page.close()
    print('PASS', name, flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME)
    print('Health', json.dumps(browser.new_context().request.get(SITE + 'v1/health').json())[:200])
    for size in SIZES:
        visit(browser, size)
    browser.close()
