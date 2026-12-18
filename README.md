# IntelMesh
A local scientific workbench with 15 tools, reproducible comparisons and an offline review utility. This branch has no network registration, official evaluator, independent human reviews or competition admissions.

## Run
Use Node 24 and Python 3.12. No runtime packages or API keys are needed.

```sh
node server.mjs
```

Open http://127.0.0.1:8765 on the same computer. Select a tool, edit its inputs and run the analysis. Expand Calculation record to inspect full precision or save JSON. Example data is synthetic. Edited values remain in the browser during UI calculations. Reference checks replays 300 public software fixtures. Do not enter confidential material in shared environments.

## Local HTTP interface
GET /api/tools lists example inputs. Use JSON POST to /api/run or /api/evaluate. The latter compares supplied values using exact structure, numeric tolerance (1e-9 × max(1, absolute reference)), or unordered unique string labels. These policies cannot establish truth by themselves.

```sh
curl -H 'Content-Type: application/json' -d '{"tool":"budget","input":{"cost":[2,3,5],"value":[4,5,7],"capacity":5}}' http://127.0.0.1:8765/api/run
curl -H 'Content-Type: application/json' -d '{"policy":"numeric","reference":9,"candidate":9.1}' http://127.0.0.1:8765/api/evaluate
```

The server binds to loopback only. Requests are capped at 32 KiB. The engine bounds arrays to 512, input keys to the selected example and serialized inputs to 16,384 characters. Results use a 64-entry in-memory cache. Restart to clear it. No user isolation or public serving controls. Use finite, well-scaled inputs. Floating point results are approximate. Sensor timestamps, software pass flags and Ethereum snapshots are supplied evidence. Source authenticity, finality, independence and inclusion are outside these checks.

## Reproduce
```sh
node tests/check.mjs
node tests/http.mjs
python3 -m unittest test_review
python3 tests/reference.py > /tmp/mesh-reference.jsonl
cmp /tmp/mesh-reference.jsonl web/references.jsonl
```

Browser QA uses Playwright 1.55.0 and Chrome on Ubuntu. With the server running, install the test dependency in an isolated virtual environment and run python tests/ui.py. See the [workflow](.github/workflows/verify.yml) for exact steps. Synthetic screenshots are temporary CI artifacts.

## Offline review
Keep drafts outside git. For unsigned preference pairs, run `python3 review.py SENSOR_TELEMETRY_VERIFY_GENERAL < /path/to/private.jsonl`. Use the selected intent from contracts.json. Each line needs prompt, truth, chosen, rejected and provenance with source_kind and source_url. The utility checks presence, normalized collisions and repeated prompts. It cannot verify source rights, signatures, human review or official acceptance.

[Research and scorecard](docs/OFFICIAL-RESEARCH.md) · [Evidence](docs/EVIDENCE.md) · [Master mission](MASTER-MISSION.md) · [Boundaries](AGENTS.md)
