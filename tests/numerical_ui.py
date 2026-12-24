"""Synthetic responses only. Never use a real packet in CI."""
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

script = Path(__file__).resolve().parents[1] / 'scripts/numerical-review.mjs'


def run(*args, ok=True):
    proc = subprocess.run(['node', script, *args], cwd=root, capture_output=True)
    assert (proc.returncode == 0) == ok, proc.stderr
    return proc.stdout


def save():
    with page.expect_download() as download:
        page.click('#save')
    return json.loads(download.value.path().read_text())


def restore(data):
    page.set_input_files('#file', dict(name='draft.json', mimeType='application/json',
                                      buffer=json.dumps(data).encode()))


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    root = Path(tmp)
    (root/'private').mkdir()
    html = root/'private/Numerical.html'
    data = root/'cases.json'
    row = dict(task=dict(operation='mean',values=[1,3],unit='m',tolerance=.5),
               result=dict(value=2.5, unit='m'))
    for bad in [[row,row], [dict(row, score=10)], [dict(row,result=dict(value=1,unit='ft'))],
                [dict(row,task=dict(row['task'],tolerance=-1))], []]:
        data.write_text(json.dumps(bad))
        run('build',data,ok=False)
    data.write_text(json.dumps([row]))
    run('build',data)
    html.unlink()
    run('build')
    run('build',ok=False)
    source = html.read_text()
    assert all(x not in source for x in ['"score":','"reason":','"verdict":','"reference":','function quality'])
    packet = json.loads(source.split('const packet = ')[1].splitlines()[0])
    assert len({x['id'] for x in packet['items']}) == 36
    browser = pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    for width in (360,390,768,1024,1440):
        page = browser.new_page(viewport=dict(width=width,height=880),
                                color_scheme='dark' if width in (360,1024) else 'light')
        errors = []
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('request',lambda r: None if r.url.startswith(('file:','blob:')) else errors.append(r.url))
        page.set_default_timeout(4000)
        page.goto(html.as_uri())
        assert page.is_disabled('#record')
        if width in (360,1440):
            page.screenshot(path=f'/tmp/intel-numerical-{width}.png', full_page=True)
        for i, item in enumerate(packet['items']):
            task, result = item['task'], item['result']
            assert page.inner_text('#operation').endswith(task['operation']+' in '+task['unit'])
            assert str(task['tolerance']) in page.inner_text('#limit')
            assert result.get('unit','unit omitted') in page.inner_text('#answer')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.locator('#choices button').nth(i%4).click()
            page.click('#record')
            assert page.is_disabled('#record')
            if i == 1:
                draft = save()
                data.write_text(json.dumps(draft))
                run('audit',data,ok=False)
                page.reload()
                a,b = draft['reviews']
                for bad in [dict(draft,packet='other'),dict(draft,reviews=[a,a]),
                            dict(draft,reviews=[b,a]),dict(draft,reviews=[dict(a,score=1)]),
                            dict(draft,reviews=[dict(a,truth=10)])]:
                    restore(bad)
                    page.wait_for_selector('#status:text("Import rejected")')
                    assert page.inner_text('#count').startswith('0 of')
                    page.eval_on_selector('#status',"el=>el.textContent=''")
                restore(draft)
                page.wait_for_selector('#count:text("2 of")')
        final = save()
        assert len(final['reviews']) == 36 and final['reviews'][:2] == draft['reviews']
        data.write_text(json.dumps(final))
        report = json.loads(run('audit',data))
        scores = [r['reference'] for r in report['results']]
        assert report['synthetic'] and [scores.count(x) for x in (10,5,0)] == [18,6,12]
        assert not errors, errors
        page.close()
        print('PASS offline numerical review', width)
    browser.close()
