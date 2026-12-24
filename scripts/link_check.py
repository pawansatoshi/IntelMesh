"""Download the registration files as a stranger would, and compare every byte.

Usage: python scripts/link_check.py [website address]
Sends no account, token or cookie, follows no redirect, and tries GET and HEAD with several kinds of client.
"""
import hashlib, http.client, re, sys, urllib.parse
from pathlib import Path

SITE = sys.argv[1] if len(sys.argv) > 1 else "https://intelmesh.pawansatoshi.workers.dev"
RAW = "https://raw.githubusercontent.com/pawansatoshi/IntelMesh/b13a51fcc580cfaf324298e6435ba6eaa7ec831b/docs/registration/"
FILES = {"miner-v1.yaml": "intelmesh-first.yaml", "miner-v2.yaml": "intelmesh-all.yaml"}
CLIENTS = [None, "node", "axios/1.7.9", "Go-http-client/2.0", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36"]


def ask(url, method="GET", agent=None):
    part = urllib.parse.urlsplit(url)
    line = http.client.HTTPSConnection(part.netloc, timeout=20)
    line.request(method, part.path, headers={"User-Agent": agent} if agent else {})
    reply = line.getresponse()
    return reply.status, reply.read(), reply.getheader("Content-Type"), reply.getheader("Content-Length")


def main():
    failed = 0
    for short, name in FILES.items():
        want = hashlib.sha256((Path("docs/registration") / name).read_bytes()).hexdigest()
        for url in (f"{SITE}/{short}", RAW + name):
            for agent in CLIENTS:
                status, body, kind, _ = ask(url, agent=agent)
                head = ask(url, "HEAD", agent)
                same = hashlib.sha256(body).hexdigest() == want
                good = status == 200 and head[0] == 200 and same
                failed += not good
                print("PASS" if good else "FAIL", url, "GET", status, len(body), "bytes", kind, "HEAD", head[0], "sha256", "0x" + hashlib.sha256(body).hexdigest(), "client", agent or "none given")
    # Where the portal's wording comes from. These are its public pages and scripts.
    seen = set()
    for page in ("/dashboard/earn", "/dashboard/registrations", "/dashboard/submit"):
        _, html, _, _ = ask("https://anjoman.ai" + page)
        for src in sorted(set(re.findall(r'(/_next/static/[^"\'\\ ]+?\.js)', html.decode("utf-8", "replace"))) - seen):
            seen.add(src)
            text = ask("https://anjoman.ai" + src)[1].decode("utf-8", "replace")
            for m in re.finditer(r"publicly downloadable|yaml-hash|downloadable", text):
                print("WORDING", page, src.rsplit("/", 1)[-1], "::", text[max(0, m.start() - 500):m.end() + 400].replace("\n", " "))
    print("TOTAL failed", failed)
    sys.exit(failed > 0)


if __name__ == "__main__":
    main()
