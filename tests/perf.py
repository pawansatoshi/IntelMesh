"""Load each page as a low-end Android phone would: 360 x 800, slowed processor, slow network.

The profile stands in for a POCO C51 (eight Cortex-A53 cores). It is an emulation, not a measurement on that phone.
Layout shift and page size are enforced. Times depend on this machine, so they are only reported.
"""
from concurrent.futures import ThreadPoolExecutor
import json
import os
import shutil

from playwright.sync_api import sync_playwright

BASE = os.getenv('SITE', 'http://127.0.0.1:8765/')
CHROME = shutil.which('google-chrome') or shutil.which('chromium')
NETWORKS = {'slow 4G': (150, 1_600_000), 'slow 3G': (2000, 400_000)}
PAGES = {'Ask': '', 'Tool': '#/tools/trend', 'Live': '#/live/weather', 'Network': '#/network', 'Evidence': '#/evidence'}
READY = {'Ask': '.try', 'Tool': '#result svg', 'Live': '#source form', 'Network': '#netlist details', 'Evidence': '#coverage .cells'}
MAX_KB, MAX_SHIFT = 90, 0.1
WATCH = """window.seen={lcp:0,cls:0,long:0,inp:0}
new PerformanceObserver(l=>{for(const e of l.getEntries())seen.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})
new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)seen.cls+=e.value}).observe({type:'layout-shift',buffered:true})
new PerformanceObserver(l=>{for(const e of l.getEntries())seen.long+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true})
new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.interactionId)seen.inp=Math.max(seen.inp,e.duration)}).observe({type:'event',durationThreshold:16,buffered:true})"""


def measure(browser, name, network):
    latency, bits = NETWORKS[network]
    context = browser.new_context(viewport={'width': 360, 'height': 800}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = context.new_page()
    page.set_default_timeout(45000)
    page.add_init_script(WATCH)
    cdp = context.new_cdp_session(page)
    cdp.send('Network.enable')
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': latency, 'downloadThroughput': bits / 8, 'uploadThroughput': bits / 16})
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
    sizes = []
    cdp.on('Network.loadingFinished', lambda e: sizes.append(e['encodedDataLength']))
    page.goto(BASE + PAGES[name], wait_until='commit')
    page.wait_for_selector(READY[name], state='attached')
    ready = page.evaluate('performance.now()')
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(400)
    seen = page.evaluate('window.seen')
    if name == 'Ask':  # typing is the busiest interaction: every key matches and recalculates
        page.locator('#question').press_sequentially('mean of 11, 18, 15')
        page.wait_for_timeout(300)
        seen['inp'] = page.evaluate('window.seen.inp')
    context.close()
    return dict(page=name, network=network, ready_ms=round(ready), lcp_ms=round(seen['lcp']), cls=round(seen['cls'], 4), blocking_ms=round(seen['long']),
                kb=round(sum(sizes) / 1024, 1), **({'typing_ms': seen['inp']} if name == 'Ask' else {}))


def profile(network):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME)
        rows = [measure(browser, name, network) for name in PAGES]
        browser.close()
    return rows


with ThreadPoolExecutor(2) as pool:
    rows = sum(pool.map(profile, NETWORKS), [])
for row in rows:
    print(json.dumps(row))
for row in rows:
    assert row['cls'] <= MAX_SHIFT, row
    assert row['kb'] <= MAX_KB, row
print(f'PASS every page stays within {MAX_KB} KB and {MAX_SHIFT} layout shift')
