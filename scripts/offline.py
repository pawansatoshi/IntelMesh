"""Bundle the allowlisted static studio as one offline, guided demonstration."""
from pathlib import Path
import subprocess
import sys
import tempfile
import re
import base64
import hashlib

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run([sys.executable, root/'scripts/preview.py', tmp], check=True)
    def get(name):
        return (Path(tmp)/name).read_text()
    html = get('index.html')
    js = '\n'.join([get('core.js'),get('evaluate.js'),get('app.js')])
    js = re.sub(r'^import .*$', '', js, flags=re.M)
    js = js.replace('export ', '')
    css = get('style.css')
guide = """
<details class="tour" open>
<summary>Three-minute guided demo</summary>
<ol>
<li><b>Fit the trend · 45 seconds</b> The workspace starts with seven synthetic measurements. The fitted slope is 3.5 per step. The residual error is about 2.53. Open Calculation record to inspect the inputs and save a JSON copy.</li>
<li><b>Test a failure · 35 seconds</b> Clear the first input and run the analysis. The old result disappears. Select Reset example to recover.</li>
<li><b>Change the model · 40 seconds</b> Search for “Sample statistics” or select a different tool from the list. Compare the method and output. Clear the search to restore the full list.</li>
<li><b>Check the evidence · 60 seconds</b> Select Checks. Inspect one of the 300 Python reference cases and compare expected and calculated values. Five tools have these reference sets. Return to Workspace to try your own numbers.</li>
</ol>
<p>This offline demo makes no paid requests. Synthetic checks measure local calculations. Human evaluation and network qualification remain open.</p>
</details>
"""
css += """
.tour{margin:16px 0;padding:16px 20px;border:1px solid var(--edge);border-radius:16px;background:var(--paper);color:var(--ink)}
.tour summary{font-weight:650;color:var(--blue);cursor:pointer;min-height:44px;line-height:1.5;padding:10px 0}
.tour ol{padding-left:22px;margin:4px 0 12px}.tour li{margin:10px 0;line-height:1.55}
.tour b{display:block}.tour p{color:var(--muted);line-height:1.5}
"""
assert '</script' not in js.lower() and '</style' not in css.lower()
token = base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
html = html.replace("script-src 'self'", "script-src 'sha256-"+token+"'")
html = html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
html = html.replace('<div class="tabs">',guide+'<div class="tabs">')
html = html.replace('<script type="module" src="app.js"></script>','<script type="module">'+js+'</script>')
assert html.count('<script') == 1 and ' src=' not in html
Path(sys.argv[1]).write_text(html,encoding='utf-8')
