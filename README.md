# IntelMesh

Answers you can check. IntelMesh answers business and research questions from official public records, compares independent sources where they exist, and returns the evidence with every answer.

**Try it:** [website](https://intelmesh.pawansatoshi.workers.dev) · [four-minute demo](docs/DEMO.md) · [list of services](https://intelmesh.pawansatoshi.workers.dev/v1/miners)

```sh
curl 'https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=CVE-2021-44228'
```

- **15 public services** answer 20 Telegraph question types, including currency, company registers, vulnerabilities, power prices, weather and research papers. No key is needed. See [services and missions](docs/MINERS.md).
- **15 calculation tools** run in the browser. Five are checked against 300 answers computed separately in Python.
- **Every service answer** lists its sources, times, licences and a hash of what each source returned. When sources disagree, it says so. When none can answer, it returns an error instead of a guess.
- **Telegraph:** a [paid testnet run](docs/telegraph/PAID-RUN.md) through the official MCP server, and [evaluation work](docs/evaluators/README.md).

**Status, 24 December 2026.** The site and services are public. Our own checks passed [72 of 72 live cases](https://github.com/pawansatoshi/IntelMesh/actions/runs/51510415978). IntelMesh is not registered on Telegraph yet, no Telegraph question has been routed to it, and nobody outside the project has reviewed it.

[Progress](docs/PROGRESS.md) · [Design](docs/DESIGN.md) · [Submission entries](docs/SUBMISSION-ENTRIES.md) · [Backup and recovery](docs/RECOVERY.md) · [Earlier handoff](START-HERE.md) · [Development history](docs/HISTORY.md) · [Boundaries](AGENTS.md)

The rest of this page covers running the code locally.

## Run
Use Node 24 and Python 3.12. No runtime packages or API keys are needed.

```sh
node server.mjs
```

Open http://127.0.0.1:8765 on the same computer. Ask a question such as “mean of 11, 18, 15” or “100 USD to INR”, or open Tools and choose one. Calculations are matched by fixed rules in web/find.mjs and run in the browser. A question that needs public data goes to the server's fixed-rule router at /v1/route. Results update as you edit. Copy link shares a tool with its inputs. Expand Calculation record to inspect full precision or save JSON. Example data is synthetic. Edited values remain in the browser during UI calculations. Evidence replays 300 public software fixtures and shows recorded provider measurements. After editing docs/phase13.json or the readings and paid run in docs/telegraph/, run `node scripts/evidence.mjs` to refresh the page data. Do not enter confidential material in shared environments.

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

## Opt-in public observation
Start the Node server and call /api/temperature with a city. The website's Live pages use the miners under /v1 instead ([docs/MINERS.md](docs/MINERS.md)). Only a direct call to the temperature route requests NWS data. The browser sends the city to localhost. The server sends a mapped station ID to the [NWS public API](https://www.weather.gov/documentation/services-web-api). No key, wallet or Telegraph request is involved.

```sh
curl 'http://127.0.0.1:8765/api/temperature?location=Boston'
node tests/weather.mjs
PUBLIC_OBSERVATION=yes node tests/weather.mjs
```

The last command explicitly opts into a single Boston observation. CI uses fixtures unless the push head message contains the bracketed check-nws marker. Only Boston, Chicago, Denver, New York, San Francisco and Seattle are supported. Readings are station measurements, possibly outside city centers. Observe the displayed timestamp. A 90-minute freshness gate, a five-minute cache bounded by the freshness window, coalesced requests and a two-minute cooldown after HTTP 429 limit traffic. Errors never substitute sample values. No availability or suitability for safety-critical use is claimed.

The [draft miner mapping](docs/weather.template.yaml) follows the [published YAML format](https://github.com/telegraphprotocol/telegraph-docs/blob/main/miners/yaml-config.md) for WEATHER_CHECK_TEMPERATURE. This deterministic capability is a local candidate only. It requires live schema validation, coverage and accuracy checks, an unused numeric ID and authorized hosting before any registration. Do not expose the loopback server publicly.

## Ethereum cross-check
Ethereum balance under Live makes a read-only request on demand. It appears only when the site runs on this computer and no wallet miner is present. Use public data only. Two remote providers receive the address and height. The default is the WETH contract. No wallet connection is used.

```sh
node tests/ethereum.mjs
curl -H 'Content-Type: application/json' -d '{"chain":1,"address":"0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2","block":"finalized","metric":"balance"}' http://127.0.0.1:8765/api/ethereum
```

Use a nonnegative integer height or finalized. Both balance and tx_count requests return the account nonce and exact decimal Gwei string. Nonce is not a count of all transfers. The service checks chain ID 1, chooses the lower finalized height unless a specific earlier block was requested, then compares hash, native balance and nonce at that height. It uses PublicNode and dRPC, with LlamaRPC as a fallback during head discovery. Disagreement fails closed. A 30-second single-result cache and a five-second query interval bound traffic. Public RPCs may lack archive state, lag or share infrastructure. Agreement does not prove state inclusion or endpoint independence. Avoid use for financial decisions.

The local route targets the published ONCHAIN_METRIC_VERIFY_GENERAL fields. Live type, mapping and registration checks remain pending. See [Ethereum JSON-RPC methods](https://ethereum.org/en/developers/docs/apis/json-rpc/). Set PUBLIC_ETH=yes for the optional network test. CI only opts in for push subjects containing the bracketed check-eth marker.

## Markets
The website converts currency through the fx miner. It does not show crypto prices, because Coinbase restricts sharing its market data. The local price route below remains for development only. Prices use the [Coinbase Exchange ticker](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-ticker). Conversions use the [ECB daily reference table](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html). The server sends the asset pair to Coinbase. It downloads an ECB table and calculates the currency amount locally. No credentials, orders or signing operations.

- GET /api/price?symbol=BTC accepts BTC, ETH, SOL, XRP and BNB. Quotes expire after 15 seconds in cache or at 120 seconds since the trade, whichever comes first.
- GET /api/convert?from_currency=USD&to_currency=INR&amount=100 converts through EUR. Amount defaults to 1. Use up to nine whole digits and six decimals, positive only. The supported output interval is 0.01 through 100 million. The daily table is cached for 15 minutes and rejected at five days of age. Check reference_date before use. ECB rates can deviate from intraday quotes.
- Run `node tests/markets.mjs` offline. `PUBLIC_MARKETS=yes node tests/markets.mjs` explicitly fetches market samples. `node tests/catalog.mjs` reads public metadata. The check-markets push marker opts into both in CI.

[Field snapshots](docs/market-contracts.json) were recorded on 18 December 2026 from devnode engine/v1/intents for CRYPTO_PRICE_USD and CURRENCY_EXCHANGE_CONVERT. [Price](docs/price.template.yaml) and [conversion](docs/conversion.template.yaml) drafts use JSON syntax valid in YAML. They deliberately contain unusable registration placeholders. Tests check field mapping only. Currency inputs are a bounded subset of the published numeric domain. No claim of validation by the protocol. Both families have built-in deterministic scoring and do not accept new evaluator adapters. See [release rehearsal and paired accuracy checks](docs/OPERATIONS.md).

## Research
Call /api/papers or /api/forecast to look up Crossref records or inspect hourly NWS forecasts. The local server forwards the terms to Crossref. Use public queries only. No API key is required. Output includes source URLs and retrieval times.

- GET /api/papers?query=solar+cell+efficiency returns up to five bibliographic matches with DOI and title. Counts are Crossref's search totals. Search results are metadata, with no assessment of article validity or peer review.
- GET /api/forecast?location=Boston&window_hours=12 accepts Boston, Seattle or Chicago. The default is 24 hours. The service supports 1–96 complete future hours within the published 1–240 hour domain. It uses UTC from the next whole hour and reports the highest hourly precipitation probability. Incomplete grids and forecasts issued over 12 hours ago are rejected. This is a research tool and should not guide safety decisions.
- Requests use fixed origins, single-flight caching, a one-second upstream interval and cooldown after rate limits. Cached searches last five minutes. Forecasts also expire at their start hour.
- Run node tests/research.mjs locally. PUBLIC_RESEARCH=yes enables two public HTTP checks. The bracketed research push marker opts in to CI. The benchmark marker triggers tests/benchmark.mjs. Both are off by default.
- [Phase 5 evidence and evaluator instructions](docs/PHASE5.md) · [Published field snapshots](docs/research-contracts.json)

## Phase 6

[Private studio build and local verification](docs/PHASE6.md) · [Evidence ledger](docs/phase6-ledger.json) · [MCP discovery snapshot](docs/mcp-discovery.json)

Run `node tests/preflight.mjs` with Node 24 for an offline HTTP rehearsal. The synthetic studio build is separate from the full local runtime. Never expose the local server as a public service.

## Phase 7

See [regression scoring and provider evidence](docs/PHASE7.md) and the [machine-readable checkpoint](docs/phase7-ledger.json). The CPU experiment is opt-in. Routine verification runs synthetic checks without downloading model weights.

## Phase 8

[Controlled regression experiments](docs/PHASE8.md) cover numerical transitions, paired model comparisons, real workflow history and offline review. Both experiments tied the foundation on held-out accuracy. [Catalog compatibility](docs/CATALOG-QUESTION.md) remains unresolved. No adapter was promoted.

## Structured CI comparison

The [offline report checker](docs/TRACE.md) ranks two candidate reports from explicit pass/fail evidence or abstains when the comparison is ambiguous. It is a local evidence tool. The participant kit catalog blocker remains open.

## Numerical task quality
POST JSON to `/api/quality` on the local server. Both fields are strings containing JSON. For example, this request earns partial credit because the answer omits metres.

```json
{"task":"{\"operation\":\"mean\",\"values\":[1,2,3],\"unit\":\"m\",\"tolerance\":0}","result":"{\"value\":2}"}
```

Supported operations are sum, mean, median, minimum, maximum and range of 1–512 integers of magnitude at most 1,000,000. Units are m, kg or s. Supply a nonnegative absolute tolerance. Result value and tolerance must be finite numbers of magnitude at most 1 billion with up to six decimal places after JSON parsing. The service uses integer cross products to include the exact tolerance boundary. A value in tolerance with matching unit earns 10, a missing unit with correct value earns 5, and an incorrect value or mismatched supported unit earns 0. Unsupported inputs return HTTP 400. No unit conversion or arbitrary natural-language judging is attempted.

Run `node tests/quality.mjs` and `python tests/quality_stress.py` from the repository root. This deterministic route runs independently of the experimental model. The synthetic examples are developer tests and have no human review credit.

[Task quality measurements and limitations](docs/QUALITY.md) include the stock WASM smoke result, frozen model comparison, and a harder challenge where both models failed the evaluation gate. The adapter remains research-only.

## Website

Plain HTML, CSS and JavaScript modules in web/, with no build step or runtime packages. Views follow the address hash, so the phone back button and shared links work. The Live list, forms and results are built from /v1/miners, so a new miner needs no website change. Static files are compressed and revalidated by ETag. Text uses a Latin subset of Instrument Sans under the [SIL Open Font License](web/instrument-sans.LICENSE.txt). Run `node tests/find.mjs` for question matching and `python tests/ui.py` with the server running for the rendered checks. `python tests/perf.py` loads each page as a low-end phone on a slow network and enforces page size and layout shift. Design rules, measurements and the licence review are in [docs/DESIGN.md](docs/DESIGN.md).
