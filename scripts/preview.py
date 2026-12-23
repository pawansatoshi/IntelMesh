"""Build the private static studio from an explicit allowlist. No provider code."""
from pathlib import Path
import json
import re
import sys

src = Path(__file__).resolve().parents[1] / "web"
dest = Path(sys.argv[1])
dest.mkdir(parents=True, exist_ok=True)
if any(dest.iterdir()):
    raise ValueError("Expected an empty output directory")


def swap(text, old, new, count=1):
    if text.count(old) != count:
        raise ValueError(f"Expected {count} of {old!r}, found {text.count(old)}")
    return text.replace(old, new)


html = (src / "index.html").read_text()
html, removed = re.subn(r'<!-- live -->.*?<!-- /live -->\n?', '', html, flags=re.S)
if removed != 5:
    raise ValueError("Unexpected live sections")
html = re.sub(r'<!-- footer -->.*?<!-- /footer -->', 'Synthetic examples. Calculations stay in your browser.', html)
html = re.sub(r'<link rel="(?:icon|preload|modulepreload)"[^>]*>\n', '', html)
html = swap(html, 'Ask for a calculation or a public fact.', 'Ask for a calculation.')
html = swap(html, ', or ask public sources and see whether they agree', '')
html = swap(html, 'app.mjs', 'app.js')
html = swap(html, '<title>', """<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'none'; img-src data:; base-uri 'none'; form-action 'none'">
<title>""")
refs = (src / 'references.jsonl').read_text()
if len(refs.strip().splitlines()) != 300:
    raise ValueError("Unexpected case count")
app = (src / 'app.mjs').read_text()
app = swap(app, "await fetch('./references.jsonl')", "new Response(" + json.dumps(refs) + ")")
app = swap(app, "import('./live.mjs')", "Promise.reject()")
app = swap(app, "import('./network.mjs')", "Promise.reject()")
css = re.sub(r'@font-face\{.*?\}\n', '', (src / 'style.css').read_text())
files = {'index.html': html, 'style.css': css, 'app.js': app.replace('.mjs', '.js')}
for name in ('core', 'evaluate', 'find', 'plots'):
    files[name + '.js'] = (src / (name + '.mjs')).read_text()
for path, data in files.items():
    # The SVG namespace is an identifier. Browsers never request it.
    if re.search(r'/api/|\bfetch\s*\(|https?://|XMLHttpRequest|WebSocket|sendBeacon|url\(', data.replace("'http://www.w3.org/2000/svg'", '')):
        raise ValueError("Network reference in " + path)
    (dest / path).write_text(data)
