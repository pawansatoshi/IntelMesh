"""Find out what Telegraph's registration form requires of a miner file.

Usage: python scripts/portal_schema.py <output.json>
Reads public pages, the form's own public scripts and the files of registered miners. It signs in nowhere and sends nothing but
one of our own files to the validator that Telegraph documents as public.
"""
import collections, json, re, sys, time
import urllib.error, urllib.request
from pathlib import Path
import yaml

SITE, NODE = "https://anjoman.ai", "https://devnode.telegraphprotocol.com"
WORDS = ("input_schema", "output_schema", "external_path", "circuit_threshold", "supported_intents", "/validate")


def get(url, body=None):
    head = {"User-Agent": "IntelMesh/1.0 (+https://github.com/pawansatoshi/IntelMesh)"}
    if body is not None:
        head["Content-Type"] = "application/json"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, body, head), timeout=30) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:
        return 0, str(e)


def main(out):
    status, page = get(SITE + "/dashboard/earn")
    scripts = sorted(set(re.findall(r'(/_next/static/[^"\'\\ ]+?\.js)', page)))
    print("EARN", status, len(page), "scripts", len(scripts))
    for src in scripts:
        _, text = get(SITE + src)
        for word in WORDS:
            for m in list(re.finditer(re.escape(word), text))[:4]:
                print("JS", src.rsplit("/", 1)[-1], word, "::", text[max(0, m.start() - 250):m.end() + 350].replace("\n", " "))
    ours = Path("docs/registration/intelmesh-first.yaml").read_text()
    for url in (SITE + "/dashboard/validate", SITE + "/api/validate"):
        print("VALIDATE", url, *[str(x)[:1500] for x in get(url, json.dumps({"yaml": ours}).encode())])
    status, body = get(NODE + "/api/miners")
    miners = json.loads(body)
    print("MINERS", status, len(miners), "KEYS", sorted(miners[0]))
    print("SAMPLE", json.dumps(max(miners, key=lambda m: int(m["id"])))[:3500])
    urls = {}
    for m in miners:
        link = next((m[k] for k in m if "yaml" in k.lower() and isinstance(m[k], str) and m[k].startswith(("http", "ipfs"))), None)
        if link:
            urls[int(m["id"])] = link
    print("WITH FILE ADDRESS", len(urls))
    table, saved = collections.Counter(), []
    for miner_id in sorted(urls, reverse=True)[:120]:
        link = urls[miner_id].replace("ipfs://", "https://ipfs.io/ipfs/")
        status, text = get(link)
        try:
            data = yaml.safe_load(text) if status == 200 else None
        except yaml.YAMLError:
            data = None
        if isinstance(data, dict):
            row = {"id": miner_id, "url": link, "keys": sorted(data), "kind": data.get("kind"), "protocol": data.get("protocol"), "text": text}
            saved.append(row)
            table[(row["kind"], row["protocol"], "input_schema" in data, "output_schema" in data, "intent_mapping" in data, "on_chain" in data)] += 1
        time.sleep(0.3)
    print("FILES READ", len(saved))
    for key, n in table.most_common():
        print("SHAPE kind,protocol,input,output,mapping,on_chain", key, n)
    for row in [r for r in saved if "input_schema" in r["keys"]][:2]:
        print("EXAMPLE", row["id"], row["url"], json.dumps(row["text"][:7000]))
    Path(out).write_text(json.dumps(saved, indent=1) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
