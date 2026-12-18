from playwright.sync_api import sync_playwright
import os, json, shutil
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    for w in (390,1440,360,768,1024):
        p=b.new_page(viewport=dict(width=w,height=960))
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(15000)
        p.goto('http://127.0.0.1:8765/')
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
        assert not errors,errors
        p.close()
        print('PASS',w,flush=True)
    b.close()
