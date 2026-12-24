"""Offline Chromium QA. Temporary abstentions are test controls, never reviews."""
import json, shutil, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from transition_review import build,check

with tempfile.TemporaryDirectory() as work,sync_playwright() as pw:
    html=Path(work)/'review.html'
    build(html)
    assert all(word not in html.read_text() for word in ['"chosen":','"rejected":','"truth":'])
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    for width in (360,390,768,1440):
        p=browser.new_page(viewport={'width':width,'height':900},color_scheme='light' if width in (390,1440) else 'dark')
        p.set_default_timeout(5000)
        requests=[]
        errors=[]
        p.on('request',lambda req:requests.append(req.url))
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(html.as_uri())
        assert p.locator('#case option').count()==96
        assert p.is_disabled('#finish') and p.is_disabled('#back')
        for k in ('A','B','abstain'):
            p.click('#'+k)
            assert p.get_attribute('#'+k,'aria-pressed')=='true'
        p.fill('#reason','synthetic test control')
        p.click('#next')
        p.click('#back')
        assert p.input_value('#reason')=='synthetic test control'
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        with p.expect_download() as download:
            p.click('#save')
        draft=json.loads(download.value.path().read_text())
        assert draft[0]['preference']=='abstain'
        p.reload()
        p.set_input_files('#file',download.value.path())
        p.get_by_text('Draft loaded.').wait_for()
        assert p.input_value('#case')=='1'
        altered=Path(work)/'mutated.json'
        altered.write_text(json.dumps([dict(draft[0],A='edited')]+draft[1:]))
        p.set_input_files('#file',altered)
        p.get_by_text('This draft does not match this review file.').wait_for()
        p.select_option('#case','95')
        p.click('#next')
        assert p.input_value('#case')=='1'
        if width==390:
            for i in range(1,96):
                for key in ('A','B'):
                    label=p.inner_text('#'+key)
                    positive=draft[i][key].endswith(('true.','has a regression.'))
                    assert ('No regression' in label)==(not positive)
                p.click('#abstain')
                p.fill('#reason','temporary UI control')
                if i<95:p.click('#next')
            assert p.is_disabled('#next')
            with p.expect_download() as result:
                p.click('#finish')
            exported=json.loads(result.value.path().read_text())
            assert check(exported)['abstain']==96
            for bad in (exported[:-1],exported[:95]+[exported[0]],[dict(exported[0],B='changed')]+exported[1:]):
                try:check(bad)
                except ValueError:pass
                else:raise AssertionError('Invalid export passed')
        assert not errors,errors
        assert all(url.startswith(('file:','blob:')) for url in requests)
        p.close()
        print('PASS offline review',width,flush=True)
    browser.close()

# Keep both standalone offline pages under the same Chromium CI gate.
import runpy
runpy.run_path(str(Path(__file__).with_name('numerical_ui.py')))

import subprocess
subprocess.run([sys.executable, Path(__file__).with_name('panel_test.py')], check=True)
