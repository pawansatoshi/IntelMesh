"""Call every endpoint the way the hosted registration files describe it.

Usage: python scripts/registration_check.py <commit> <output.json>
Reads the public YAML files at that commit, checks each SHA-256, then sends one GET per
question type to the live address and checks every mapped output. It shares no code with
the miners, so it tests what Telegraph would see.
"""
import hashlib, json, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
import yaml

RAW = "https://raw.githubusercontent.com/pawansatoshi/IntelMesh/{}/docs/registration/{}"
FILES = ["intelmesh-first.yaml", "intelmesh-all.yaml", "specialists/intelmesh-macro.yaml", "specialists/intelmesh-weather-verify.yaml"]
FILES += ["single/" + f["file"] for f in json.loads(Path("docs/registration/single/manifest.json").read_text())["files"]]


def get(url, timeout=30):
    request = urllib.request.Request(url, headers={"User-Agent": "evidence-client/1.0"})
    began = time.time()
    try:
        with urllib.request.urlopen(request, timeout=timeout) as reply:
            return reply.status, reply.read(), dict(reply.headers), round(1000 * (time.time() - began))
    except urllib.error.HTTPError as error:
        return error.code, error.read(), dict(error.headers), round(1000 * (time.time() - began))
    except OSError as error:
        return 0, str(error).encode(), {}, round(1000 * (time.time() - began))


def pick(value, path):
    for key in path.split("."):
        value = value.get(key) if isinstance(value, dict) else None
    return value


def main(commit, out):
    failed, files = 0, []
    for name in FILES:
        url = RAW.format(commit, name)
        status, raw, _, _ = get(url)
        digest = "0x" + hashlib.sha256(raw).hexdigest()
        local = "0x" + hashlib.sha256((Path("docs/registration") / name).read_bytes()).hexdigest()
        same = status == 200 and digest == local
        failed += not same
        print("PASS" if same else "FAIL", name, status, digest, url)
        if not same:
            continue
        spec = yaml.safe_load(raw)
        base = spec["base_url"]
        _, listing, _, _ = get(base + "/v1/miners")
        examples = {i["intent"]: i["example"] for m in json.loads(listing)["miners"] for i in m["intents"]}
        endpoints, results = {e["path"]: e for e in spec["endpoints"]}, []
        for intent in spec["semantics"]["supported_intents"]:
            mapping = spec["intent_mapping"][intent]
            endpoint = endpoints[mapping["endpoint"]]
            query = {mapping["input"].get(k, {"from": k})["from"]: v for k, v in examples[intent].items()}
            required = [p["name"] for p in endpoint["params"]["query"].get("required", [])]
            absent = [p for p in required if p not in query]
            call = base + endpoint["external_path"] + "?" + urllib.parse.urlencode(query)
            status, body, headers, ms = get(call)
            try:
                reply = json.loads(body)
            except ValueError:
                reply = {}
            empty = [f for f, o in mapping["output"].items() if pick(reply, o["path"]) is None]
            ok = status == 200 and not empty and not absent
            failed += not ok
            print("PASS" if ok else "FAIL", intent, status, f"{ms}ms", headers.get("x-commit", headers.get("X-Commit", ""))[:7],
                  "empty: " + ", ".join(empty) if empty else "", "" if ok else body[:400])
            results.append({"intent": intent, "url": call, "status": status, "ms": ms, "commit": headers.get("X-Commit", headers.get("x-commit")),
                            "answer": {f: pick(reply, o["path"]) for f, o in mapping["output"].items()},
                            "verification": pick(reply, "verification.status"), "served_at": reply.get("served_at"), "passed": ok})
        files.append({"file": name, "url": url, "sha256": digest, "slug": spec["slug"], "intents": results})
    Path(out).write_text(json.dumps({"commit": commit, "failed": failed, "files": files}, indent=1, ensure_ascii=False) + "\n")
    for f in files:
        print("TOTAL", f["file"], sum(r["passed"] for r in f["intents"]), "of", len(f["intents"]), "question types")
    print("EVIDENCE", json.dumps({"files": files}, ensure_ascii=False))
    return 1 if failed or len(files) != len(FILES) else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
