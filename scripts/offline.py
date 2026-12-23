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
    js = '\n'.join([get(name+'.js') for name in ('core','evaluate','find','plots','app')])
    js = re.sub(r'^import .*$', '', js, flags=re.M)
    js = js.replace('export ', '')
    css = get('style.css')
guide = """
<details class="tour">
<summary>Three-minute guided demo</summary>
<ol>
<li><b>Ask a question (40 seconds)</b> Type “mean of 11, 18, 15, 19, 24” in the box. The answer appears as you type. Press Go to open the tool with those numbers filled in.</li>
<li><b>Fit the trend (45 seconds)</b> Open Tools, then Linear trend. The fitted slope is 3.5 per step and the residual error is about 2.53. Open Calculation record to inspect the inputs and save a JSON copy.</li>
<li><b>Test a failure (35 seconds)</b> Clear the first input and run the analysis. The old result disappears and the page says what is missing. Select Reset example to recover.</li>
<li><b>Check the evidence (60 seconds)</b> Open Evidence. Each square is one of 300 cases, recalculated on your device and compared with Python. Choose one to see both answers. Five tools have these reference sets.</li>
</ol>
<p>This offline demo makes no paid requests. Synthetic checks measure local calculations. Human evaluation and network qualification remain open.</p>
</details>
"""
css += """
.tour{margin:12px 0;padding:4px 20px;border:1px solid var(--line);border-radius:16px;background:var(--paper)}
.tour ol{list-style:decimal;padding-left:22px;margin:4px 0 12px}.tour li{margin:10px 0;line-height:1.55}
.tour b{display:block}.tour p{color:var(--muted);margin-bottom:14px}
"""
assert '</script' not in js.lower() and '</style' not in css.lower()
token = base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
html = html.replace("script-src 'self'", "script-src 'sha256-"+token+"'")
html = html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
assert html.count('<!-- guide -->') == 1
html = html.replace('<!-- guide -->',guide)
html = html.replace('<script type="module" src="app.js"></script>','<script type="module">'+js+'</script>')
assert html.count('<script') == 1 and ' src=' not in html
Path(sys.argv[1]).write_text(html,encoding='utf-8')
