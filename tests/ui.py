from playwright.sync_api import sync_playwright
import os, json, shutil
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    for w in (390,1440,360,768,1024):
        p=b.new_page(viewport=dict(width=w,height=960))
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(15000)
        preview = os.getenv('STATIC_PREVIEW') == 'yes'
        requests = []
        p.on('request', lambda r: requests.append(r.url))
        p.goto('http://127.0.0.1:8766/' if preview else 'http://127.0.0.1:8765/')
        p.wait_for_selector('#result')
        p.screenshot(path=f'/tmp/intel{w}.png',full_page=True)
        assert p.locator('nav button').count()==15
        p.click('#theme')
        assert p.locator('body.dark').count()
        p.fill('#search','nonexistent')
        assert not p.locator('nav button').count()
        p.fill('#search','')
        for i in range(15):
            button=p.locator('nav button').nth(i)
            title=button.inner_text()
            if w<=760: p.select_option('#mobile',label=title)
            else: button.click()
            assert p.inner_text('.layout h2')==title
            p.click('#run')
            assert p.is_visible('#result'),title
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),title
            p.locator('#fields :is(input,textarea)').first.fill('')
            assert not p.is_visible('#result')
            p.click('#run')
            assert p.inner_text('[role=alert]')
            p.click('#reset')
            assert p.is_visible('#result')
        p.click('summary')
        with p.expect_download() as download:
            p.click('#save')
        assert json.load(open(download.value.path()))['source']=='Synthetic example'
        p.click('#checks')
        assert p.inner_text('#review h2')=='Reference checks'
        p.wait_for_selector('#case option',state='attached')
        assert '300 of 300' in p.inner_text('#count')
        p.select_option('#case','299')
        assert 'area-59' in p.inner_text('#detail')
        p.screenshot(path=f'/tmp/intel{w}-review.png',full_page=True)
        p.click('#studio')
        assert p.is_visible('#fields')
        if preview:
            assert p.locator('.tabs button').count()==2
            assert all(url in {'http://127.0.0.1:8766/'+file for file in ('','style.css','core.js','evaluate.js','app.js')} or url.startswith('blob:') for url in requests),requests
            assert not errors,errors
            print('PASS studio',w,flush=True)
            p.close()
            continue
        p.click("#weather")
        p.route("**/api/temperature?*",lambda route: route.fulfill(json=dict(temperature_c=0,station="KBOS",source="https://api.weather.gov/stations/KBOS/observations/latest",observed_at="2026-12-18T11:00:00Z",retrieved_at="2026-12-18T11:01:00Z")))
        p.click("#read")
        p.wait_for_selector("#reading a")
        assert "0 °C" in p.inner_text("#reading")
        p.select_option("#city","Denver")
        assert not p.inner_text("#reading")
        p.route("**/api/temperature?*",lambda route: route.fulfill(status=503))
        p.click("#read")
        p.get_by_text("Try again later.",exact=False).wait_for()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.click("#studio")
        p.click("#eth")
        p.fill("#height","-1")
        p.click("#lookup")
        assert "Check the public" in p.inner_text("#proof")
        p.fill("#height","10")
        p.route("**/api/ethereum",lambda route: route.fulfill(json=dict(sources=["A","B"],balance_gwei="0.000000001",tx_count=0,block=10,block_hash="0x"+"a"*64,checked_at="2026-12-18T11:00:00Z")))
        p.click("#lookup")
        p.wait_for_selector("#proof a")
        assert "0.000000001 Gwei" in p.inner_text("#proof")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.route("**/api/ethereum",lambda route: route.fulfill(status=409,json=dict(error="Conflicting evidence")))
        p.click("#lookup")
        p.get_by_text("Conflicting evidence").wait_for()
        assert "Gwei" not in p.inner_text("#proof")
        p.click("#studio")
        assert not p.is_visible("#ethereum")
        p.click('#markets')
        p.route('**/api/price?*',lambda r: r.fulfill(json=dict(price_usd=123.5,observed_at='2026-12-18T10:00:00Z',retrieved_at='2026-12-18T10:00:12Z',source='https://example.org')))
        p.route('**/api/convert?*',lambda r: r.fulfill(json=dict(converted_amount=8123,reference_date='2026-12-17',retrieved_at='2026-12-18T10:00:12Z',source='https://example.org')))
        p.click('#refresh')
        p.wait_for_selector('#spot a')
        assert '123.5 USD' in p.inner_text('#spot')
        p.select_option('#asset','SOL')
        assert not p.inner_text('#spot [role=status]')
        p.click('#convert')
        p.wait_for_selector('#fx a')
        assert '8,123 INR' in p.inner_text('#fx')
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.screenshot(path=f'/tmp/intel{w}-markets.png',full_page=True)
        p.click('#swap')
        assert p.input_value('#from')=='INR' and p.input_value('#to')=='USD'
        assert not p.inner_text('#fx [role=status]')
        p.route('**/api/price?*',lambda r: r.fulfill(status=503,json=dict(error='Quote unavailable')))
        p.click('#refresh')
        p.get_by_text('Quote unavailable').wait_for()
        p.click('#studio')
        assert not p.is_visible('#quotes')
        p.click('#research')
        p.route('**/api/papers?*',lambda r:r.fulfill(json=dict(total_matches=1,brief='Example',paper_titles=['Synthetic title'],dois=['10.1000/test'],source='https://example.org',retrieved_at='2026-12-18T10:00Z')))
        p.click('#papers button')
        assert p.get_by_text('Synthetic title').get_attribute('href')=='https://doi.org/10.1000/test'
        p.route('**/api/forecast?*',lambda r:r.fulfill(json=dict(temp_min_c=0,temp_max_c=10,condition='Clear',precipitation_probability_pct=30,source='https://example.org',window_hours=24,when='2026-12-18T11:00Z',issued_at='2026-12-18T09:00Z',retrieved_at='2026-12-18T10:00Z')))
        p.click('#forecast button')
        p.wait_for_selector('#forecast a')
        assert '30%' in p.inner_text('#forecast')
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.screenshot(path=f'/tmp/intel{w}-research.png',full_page=True)
        p.fill('#topic','')
        assert not p.inner_text('#papers [role=status]')
        p.route('**/api/papers?*',lambda r:r.fulfill(status=400,json=dict(error='Check query')))
        p.click('#papers button')
        p.get_by_text('Check query').wait_for()
        p.click('#studio')
        assert not p.is_visible('#lab')
        assert not errors,errors
        p.close()
        print('PASS',w,flush=True)
    b.close()

if os.getenv('STATIC_PREVIEW') == 'yes':
    import subprocess, sys, tempfile
    from pathlib import Path
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        demo=Path(tmp)/'IntelMesh-Demo.html'
        subprocess.run([sys.executable,'scripts/offline.py',demo], check=True)
        browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
        for width in (360,390,768,1024,1440):
            page=browser.new_page(viewport=dict(width=width,height=900),offline=True)
            errors=[]
            page.set_default_timeout(6000)
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:None if r.url.startswith(('file:','blob:')) else errors.append(r.url))
            page.goto(demo.as_uri())
            page.wait_for_selector('#result')
            assert '3.5' in page.inner_text('#result')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.click('.tour summary')
            page.fill('#fields :is(input,textarea) >> nth=0','')
            page.click('#run')
            assert page.inner_text('[role=alert]') and not page.is_visible('#result')
            page.click('#reset')
            page.fill('#search','Sample statistics')
            assert page.locator('nav button').count()==1
            page.click('#checks')
            page.wait_for_function("document.querySelector('#count').textContent.startsWith('300 of 300')")
            assert not errors,errors
            page.close()
            print('PASS offline demo',width,flush=True)
        browser.close()
