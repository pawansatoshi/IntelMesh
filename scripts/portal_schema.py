"""Find out what Telegraph's registration form requires of a miner file.

Usage: python scripts/portal_schema.py <output.json>
Reads public pages, the form's own public scripts and the files of registered miners. It signs in nowhere and sends nothing but
one of our own files to the validator that Telegraph documents as public.
"""
import collections, json, sys, time
import urllib.error, urllib.request
from pathlib import Path
import yaml

SITE, NODE = "https://anjoman.ai", "https://devnode.telegraphprotocol.com"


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


def shape(value, path=""):
    """Paths with their types. Names chosen by the author (question types, inputs, answers) become *."""
    free = path.endswith((".properties", "intent_mapping", ".input", ".output"))
    if isinstance(value, dict):
        yield path + " object"
        for k, v in value.items():
            yield from shape(v, f"{path}.{'*' if free else k}")
    elif isinstance(value, list):
        yield path + " list"
        for v in value:
            yield from shape(v, path + "[]")
    else:
        yield f"{path} {type(value).__name__}"


def main(out):
    # The address the portal's own form posts to. It is tried without any account: a refusal is recorded and left alone.
    for name in ("tests/fixtures/rejected-by-portal.yaml", "docs/registration/intelmesh-first.yaml", "docs/registration/intelmesh-all.yaml"):
        status, reply = get(SITE + "/api/registrations/validate", json.dumps({"yaml": Path(name).read_text()}).encode())
        print("VALIDATE", name, status, reply[:6000])
        if status in (401, 403, 404, 405, 429):
            break
        time.sleep(5)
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
    active = {int(m["id"]): m["activation_status"] for m in miners}
    common = set.intersection(*(set(r["keys"]) for r in saved))
    print("KEYS IN EVERY FILE", sorted(common))
    print("STATUS", collections.Counter(active[r["id"]] for r in saved))
    inner = collections.Counter()
    many = []
    for r in saved:
        d = yaml.safe_load(r["text"])
        for side in ("input_schema", "output_schema"):
            inner[(side, str(d[side].get("type")), "required" in d[side], "properties" in d[side])] += 1
            for k in d[side]:
                inner[(side, "KEY", k)] += 1
        for i, x in d["intent_mapping"].items():
            for k in x:
                inner[("mapping", k)] += 1
            for v in x.get("input", {}).values():
                inner[("mapping input", *sorted(v))] += 1
        intents = (d.get("semantics") or {}).get("supported_intents") or []
        if len(intents) > 1:
            many.append((r["id"], active[r["id"]], intents))
    for k, n in sorted(inner.items(), key=str):
        print("INNER", k, n)
    print("MANY", many)
    # Every key we use, with its place and type, should also appear in files Telegraph accepted.
    seen = collections.Counter()
    for r in saved:
        seen.update(set(shape(yaml.safe_load(r["text"]))))
    for name in ("intelmesh-first", "intelmesh-all"):
        ours = set(shape(yaml.safe_load(Path(f"docs/registration/{name}.yaml").read_text())))
        print("OURS", name, len(ours), "kinds of field, not in any accepted file:", sorted(ours - set(seen)))
        print("RARE", sorted((seen[k], k) for k in ours if 0 < seen[k] < 5))
        print("COMMON ELSEWHERE", [(k, n) for k, n in seen.most_common() if n > 60 and k not in ours])
    Path(out).write_text(json.dumps(saved, indent=1) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
