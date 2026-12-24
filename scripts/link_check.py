"""Download the registration files as a stranger would, and compare every byte.

Usage: python scripts/link_check.py [website address]
Sends no account, token or cookie, follows no redirect, and tries GET and HEAD with several kinds of client.
"""
import hashlib, http.client, sys, time, urllib.parse
from pathlib import Path

SITE = sys.argv[1] if len(sys.argv) > 1 else "https://intelmesh.pawansatoshi.workers.dev"
RAW = "https://raw.githubusercontent.com/pawansatoshi/IntelMesh/b13a51fcc580cfaf324298e6435ba6eaa7ec831b/docs/registration/"
# Each public file, and its copy on GitHub at the commit above where there is one.
FILES = {"miner-v1.yaml": "intelmesh-first.yaml", "miner-v2.yaml": "intelmesh-all.yaml", "miner-v3.yaml": None}
CLIENTS = [None, "node", "axios/1.7.9", "Go-http-client/2.0", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36"]


def ask(url, method="GET", agent=None):
    part = urllib.parse.urlsplit(url)
    line = http.client.HTTPSConnection(part.netloc, timeout=20)
    line.request(method, part.path, headers={"User-Agent": agent} if agent else {})
    reply = line.getresponse()
    return reply.status, reply.read(), reply.getheader("Content-Type"), reply.getheader("Content-Length")


def settle():
    """A new release reaches every Cloudflare machine a little later, so wait until 20 downloads in a row succeed."""
    good, began = 0, time.time()
    while good < 20 and time.time() - began < 90:
        replies = [ask(f"{SITE}/{short}", method)[0] for short in FILES for method in ("GET", "HEAD")]
        good = good + 1 if set(replies) == {200} else 0
        time.sleep(0.5)
    print("SETTLED" if good >= 20 else "NOT SETTLED", "after", round(time.time() - began), "s")


def main():
    settle()
    failed = 0
    for short, name in FILES.items():
        want = hashlib.sha256((Path("web") / short).read_bytes()).hexdigest()
        for url in [f"{SITE}/{short}"] + ([RAW + name] if name else []):
            for agent in CLIENTS:
                status, body, kind, _ = ask(url, agent=agent)
                head = ask(url, "HEAD", agent)
                same = hashlib.sha256(body).hexdigest() == want
                good = status == 200 and head[0] == 200 and same
                failed += not good
                print("PASS" if good else "FAIL", url, "GET", status, len(body), "bytes", kind, "HEAD", head[0], "sha256", "0x" + hashlib.sha256(body).hexdigest(), "client", agent or "none given")
    print("TOTAL failed", failed)
    sys.exit(failed > 0)


if __name__ == "__main__":
    main()
