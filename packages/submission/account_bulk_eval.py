"""Account-authenticated bulk EVAL submission (organizer-provided API, 2026-12-27).

No token/password on CLI, logs or disk. Dry-run by default. The response schema
is intentionally strict: if the server changes envelopes or pagination, stop
rather than submit an incomplete or duplicate batch. Do not use API keys.
"""
import argparse
import collections
import getpass
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

BASE = "https://anjoman.telegraphprotocol.com"
ROWS = "/api/registrations/evalpool/mine"
SUBMISSIONS = "/api/hackathon/submissions/me"
POST = "/api/hackathon/eval-submissions"
HASH = re.compile(r"(?:0x)?[0-9a-fA-F]{64}")
LIMIT = 200

class Stop(RuntimeError):
    pass

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def key(value):
    if not isinstance(value, str) or not HASH.fullmatch(value):
        raise Stop("Invalid row hash")
    return value.lower().removeprefix("0x")

def array(payload, field):
    if isinstance(payload, list):
        records = payload
    elif isinstance(payload, dict) and isinstance(payload.get(field), list):
        records = payload[field]
        if (payload.get("next") or payload.get("nextCursor") or
            payload.get("hasMore") or payload.get("has_more") or
            any(isinstance(payload.get(k), int) and payload[k] > len(records)
                for k in ("total", "totalCount", "total_count", "count"))):
            raise Stop("Incomplete/paginated response; reconcile explicitly")
    else:
        raise Stop("Unrecognized API response envelope; inspect schema locally")
    if any(not isinstance(r, dict) for r in records):
        raise Stop("Malformed API row")
    return records

def submitted(records):
    # A non-EVAL entry may use a numeric registration ID. Only known EVAL hashes
    # count. Unknown entry schemas are rejected instead of silently ignored.
    result = set()
    for row in records:
        k = row.get("itemKey", row.get("item_key"))
        if isinstance(k, str) and HASH.fullmatch(k):
            result.add(key(k))
        elif isinstance(k, int) or (isinstance(k, str) and k.isdigit()):
            continue
        else:
            raise Stop("Unknown submission item key; reconcile schema")
    return result

def plan(rows, prior):
    counts = collections.Counter(key(r.get("row_hash")) for r in rows)
    output = {}
    for r in rows:
        h = key(r.get("row_hash"))
        if not isinstance(r.get("status"), str):
            raise Stop("Missing row status")
        if r["status"] == "eligible" and counts[h] == 1 and h not in prior:
            output[h] = r["row_hash"]
    return output

def digest(p):
    return hashlib.sha256("\n".join(sorted(p)).encode()).hexdigest()

def client(token):
    opener = urllib.request.build_opener(NoRedirect())
    def call(path, body=None):
        req = urllib.request.Request(BASE + path,
            data=None if body is None else json.dumps(body).encode(),
            headers={"Authorization": "Bearer " + token,
                     "Accept": "application/json", "Content-Type": "application/json",
                     "User-Agent": "IntelMesh-Eval-Bulk/1"})
        try:
            with opener.open(req, timeout=40) as res:
                raw = res.read(50_000_001)
                if len(raw) > 50_000_000:
                    raise Stop("Response too large")
                return json.loads(raw) if raw else None
        except urllib.error.HTTPError as e:
            raise Stop(f"HTTP {e.code} at {path}; no automatic retry") from None
        except (OSError, ValueError):
            raise Stop(f"Uncertain response at {path}; reconcile before retry") from None
    return call

def run(call, approve=None, announce=print):
    rows = array(call(ROWS), "rows")
    old = submitted(array(call(SUBMISSIONS), "submissions"))
    pending = plan(rows, old)
    sha = digest(pending)
    announce(f"Eligible distinct unsubmitted: {len(pending)}; existing hash entries: {len(old)}; plan SHA256: {sha}")
    if approve is None:
        return 0
    if approve != sha:
        raise Stop("Plan changed; run dry-run again")
    ordered = sorted(pending)
    batches = [ordered[:1]] if ordered else []
    batches.extend(ordered[i:i+LIMIT] for i in range(1, len(ordered), LIMIT))
    confirmed = 0
    for batch in batches:
        latest = submitted(array(call(SUBMISSIONS), "submissions"))
        if not old.issubset(latest):
            raise Stop("Previously submitted entries changed")
        if any(h in latest for h in batch):
            raise Stop("Concurrent submission detected; re-plan, do not replay")
        # Server says the entire request rejects if a duplicate is included.
        # One pilot, then at most 200 per batch. Never retry an uncertain POST.
        call(POST, {"items": [{"itemKey": pending[h]} for h in batch]})
        check = submitted(array(call(SUBMISSIONS), "submissions"))
        if not (latest | set(batch)).issubset(check):
            raise Stop("POST not fully visible in read-back; stop and reconcile")
        old = check
        confirmed += len(batch)
        announce(f"Verified {confirmed}/{len(pending)}")
    return confirmed

def self_test():
    hashes = ["0x" + format(i, "064x") for i in range(1, 404)]
    rows = [{"row_hash": h, "status": "eligible"} for h in hashes]
    rows += [{"row_hash": hashes[-1], "status": "eligible"}]
    rows[1]["status"] = "quarantine"
    saved = {key(hashes[0])}
    calls = []
    def mock(path, body=None):
        if path == ROWS: return {"rows": rows, "total": len(rows)}
        if path == SUBMISSIONS: return {"submissions": [{"itemKey": h} for h in saved]}
        assert path == POST
        batch = [key(x["itemKey"]) for x in body["items"]]
        assert 1 <= len(batch) <= 200 and not saved.intersection(batch)
        calls.append(len(batch)); saved.update(batch)
        return {}
    p = plan(rows, saved)
    assert len(p) == 400
    assert run(mock, digest(p), lambda _: None) == 400
    assert calls == [1, 200, 199]
    assert run(mock, None, lambda _: None) == 0
    try: array({"rows": [], "total": 2}, "rows")
    except Stop: pass
    else: raise AssertionError("pagination guard failed")
    print("PASS: duplicate, ineligible, pilot, 200 cap, read-back, resume and pagination guards")

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--apply-plan-sha", help="Explicitly execute the exact dry-run digest")
    p.add_argument("--self-test", action="store_true")
    a = p.parse_args()
    if a.self_test:
        self_test(); return
    token = os.environ.get("ANJOMAN_ACCESS_TOKEN") or getpass.getpass("Official Anjoman account access token (hidden): ")
    if not token or any(c.isspace() for c in token):
        raise Stop("Missing or invalid account access token")
    run(client(token), a.apply_plan_sha)

if __name__ == "__main__":
    try:
        main()
    except Stop as e:
        print("STOP:", e, file=sys.stderr); sys.exit(1)
