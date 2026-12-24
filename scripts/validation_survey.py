"""Read how Telegraph's own registration check has judged recent miners, for our question types.

Usage: python scripts/validation_survey.py <output.json>
Reads public pages only, one a second, and stops when asked to slow down.
"""
import collections, json, sys, time
from pathlib import Path
import yaml
from registration_check import FILES, get

NODE = "https://devnode.telegraphprotocol.com"


def main(out):
    ours = {i for f in FILES for i in yaml.safe_load((Path("docs/registration") / f).read_text())["semantics"]["supported_intents"]}
    status, body, _, _ = get(NODE + "/api/miners")
    print("miners", status, len(body))
    miners = json.loads(body)
    taken = [m["slug"] for m in miners if str(m.get("slug", "")).startswith("intelmesh")]
    print("slugs already starting with intelmesh:", taken)
    top = max(int(m["id"]) for m in miners)
    counts, notes, raw = collections.defaultdict(collections.Counter), collections.defaultdict(list), []
    modes, sizes = collections.Counter(), collections.defaultdict(collections.Counter)
    for miner_id in range(top + 40, top - 260, -1):
        status, body, _, _ = get(f"{NODE}/api/miners/{miner_id}/validation")
        if status == 429:
            print("asked to slow down at", miner_id)
            time.sleep(15)
            continue
        if status == 200:
            data = json.loads(body)
            raw.append({"id": miner_id, "validation": data})
            rows = data.get("intents") or []
            modes[f"{data.get('mode')} {data.get('activation_status')}"] += 1
            sizes[min(len(rows), 9)][data.get("activation_status")] += 1
            for row in rows:
                intent = row.get("intent_id")
                if intent in ours:
                    counts[intent][row.get("state")] += 1
                    if row.get("reason"):
                        notes[intent].append(f"{miner_id}: {row['reason']}"[:260])
        time.sleep(0.8)
    print("read", len(raw), "from", top)
    if raw:
        judged = [r for r in raw if any(i.get("reason") for i in r["validation"].get("intents", []))]
        print("MODES", dict(modes))
        print("SIZES", {k: dict(v) for k, v in sorted(sizes.items())})
        for example in judged[:3]:
            print("EXAMPLE", json.dumps(example)[:1800])
    for intent in sorted(ours):
        print("INTENT", intent, dict(counts[intent]))
        for note in notes[intent][:6]:
            print("   ", note)
    Path(out).write_text(json.dumps({"slugs": taken, "newest": top, "miners": raw}, indent=1) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
