# ACADEMIC_SEARCH live runnable validation — 26 December 2026

The approved temporary 2-core/8 GB Codespace was opened via GitHub. GitHub Pro billing showed 180 included Codespaces core hours, $0.80 of ~$16.20 included compute discount consumed and $0 billable Codespaces usage before startup. No paid plan or billing setting was changed.

## Live smoke test

- UTC: 2026-12-26 14:50:45 (request; completed ~14:51:59).
- Endpoint: https://intelmesh.pawansatoshi.workers.dev/adapter/runnable
- Package: [pinned ACADEMIC_SEARCH.safetensors](https://github.com/pawansatoshi/IntelMesh/blob/6e19cb32ebe782e140ef2ef4e42263c1fed47916/packages/evaluators/adapters/ACADEMIC_SEARCH/ACADEMIC_SEARCH.safetensors).
- Engine log confirms package family ACADEMIC_SEARCH, judgment class, keccak256 `0x6a2be4dadba8e0afd271e4eb695bba5e4d3e266cb52eb50db980f29102583b07`.
- Official foundation and tokenizer identity values from package metadata were echoed exactly. The port relay and fixed Worker returned READY. The address branch was automatically published by serve.sh.
- One 30-text batch (15 synthetic question/reference/answer pairs). Each uses a dummy scholarly title and a dummy DOI in a reference, with one matching answer and one wrong DOI. These are developer-generated transport smoke fixtures, not real DOI records, the independent HALLMARK benchmark, or Telegraph's hidden validation sample.
- HTTP 200, 73.617577 seconds, 981 response bytes, 30/30 finite scores, 15/15 correctly ordered pairs, all identity checks true. Local assertion PASS.
- A prior Python urllib request got HTTP 403; ordinary curl with the same JSON payload succeeded. This does not establish reachability from every client or upstream network.
- The Codespace's Python lacks pip/venv. A temporary rootless PyPI tokenizers 0.21.4 installation was used with the foundation's tokenizer.json and the kit's documented reference rendering; no source or protected manifests were changed.

## Registration

After the live test passed, Anjoman accepted the approved sponsored $0.10 Sepolia test-USDC adapter bond registration for ACADEMIC_SEARCH. UI showed **Scoring module submitted**, then **Confirmed**. The indexer initially had no module yet. Do not claim a champion, active network validation or final hackathon submission until those records are observed. Keep the temporary server available during initial validation; Codespaces may stop on inactivity and is not a production hosting guarantee.

## Benchmark context

[Evaluator evidence](README.md): 240/240 internal held-out pairs versus foundation 151/240; external HALLMARK benchmark 859/889 (96.6%) versus 744/889 (83.7%), 115 fixed/0 broken on the same data. The test layout/review is by our own team; this is not an independent audit and does not compare against the current live champion.
