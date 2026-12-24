"""Read how the portal's own YAML builder writes a file and what its register button does.

Usage: python scripts/portal_builder.py
Reads the page's public scripts and the public miner list. It signs in nowhere and sends nothing.
"""
import collections, json, re
from concurrent.futures import ThreadPoolExecutor
import yaml
from portal_schema import NODE, SITE, get

_, page = get(SITE + "/dashboard/earn")
names = sorted(set(re.findall(r'(/_next/static/[^"\'\\ ]+?\.js)', page)))
with ThreadPoolExecutor(6) as pool:
    texts = dict(zip(names, pool.map(lambda s: get(SITE + s)[1], names)))
for name, text in texts.items():
    for mark, before, after in (('version: "1"', 800, 9000), ("Proceed to register", 1500, 1200), ("Generate from file", 600, 600), ("onNext:", 700, 900)):
        for m in list(re.finditer(re.escape(mark), text))[:3]:
            print("CODE", name.rsplit("/", 1)[-1], mark, "::", text[max(0, m.start() - before):m.end() + after].replace("\n", "\\n"))
miners = sorted(json.loads(get(NODE + "/api/miners")[1]), key=lambda m: -int(m["id"]))[:120]
with ThreadPoolExecutor(8) as pool:
    files = list(pool.map(lambda m: get(m["yaml_url"].replace("ipfs://", "https://ipfs.io/ipfs/")), miners))
count = collections.Counter()
for m, (status, text) in zip(miners, files):
    try:
        data = yaml.safe_load(text) if status == 200 else None
    except yaml.YAMLError:
        data = None
    if isinstance(data, dict):
        count["read"] += 1
        count["has id"] += "id" in data
        if "id" in data:
            print("ID", m["id"], m["slug"], repr(data["id"]))
        count["min_price_usdc in an endpoint"] += any("min_price_usdc" in e for e in data["endpoints"])
        count[(m["activation_status"], "has id" if "id" in data else "no id")] += 1
print("COUNT", dict(count))
