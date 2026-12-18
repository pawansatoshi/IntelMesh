"""Build the private static studio from an explicit allowlist. No provider code."""
from pathlib import Path
import sys, re, json

src = Path(__file__).resolve().parents[1] / "web"
dest = Path(sys.argv[1])
dest.mkdir(parents=True, exist_ok=True)
if any(dest.iterdir()):
    raise ValueError("Expected an empty output directory")
html = (src / "index.html").read_text()
html = html[:html.index('<button id="weather"')] + '</div>\n' + html[html.index('<article id="review"'):]
html = re.sub('<footer>.*?</footer>', '<footer>IntelMesh · Synthetic examples · Calculations stay in your browser</footer>', html)
html = html.replace('Run analysis ↗','Run analysis').replace('Local workspace','Private preview').replace('Explore calculations and inspect the evidence behind each result.', 'Try 15 tools on synthetic examples. Compare results with 300 reference cases.')
html = html.replace('app.mjs','app.js').replace('<title>', """<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'none'; img-src data:; base-uri 'none'; form-action 'none'">
<title>""")
app = (src / 'app.mjs').read_text()
app = app[:app.index('const city=')]
app = re.sub(r'^  \$\("#(quotes|ethereum|station)"\).*$', '', app, flags=re.M)
refs = (src / 'references.jsonl').read_text()
if len(refs.strip().splitlines()) != 300:
    raise ValueError("Unexpected case count")
app = app.replace("await fetch('./references.jsonl')", "new Response(" + json.dumps(refs) + ")")
files = {'index.html': html, 'style.css': (src/'style.css').read_text(), 'app.js': app.replace('.mjs', '.js')}
for name in ('core','evaluate'):
    files[name+'.js'] = (src/(name+'.mjs')).read_text()
for path, data in files.items():
    if re.search(r'/api/|\bfetch\s*\(|https?://|XMLHttpRequest|WebSocket|sendBeacon',data):
        raise ValueError("Network reference in " + path)
    (dest/path).write_text(data)
