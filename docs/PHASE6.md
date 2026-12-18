# Phase 6 · Private studio and provider preflight

The [discovery job](https://github.com/pawansatoshi/IntelMesh/actions/runs/50300434911/job/155152816077) used the official Telegraph MCP package 2.4.2 and IntelMesh discovery client 1.0.0. The six timestamped log entries in mcp-discovery.json record free telegraph_intent calls. Miner counts reflect the network at observation time. They do not count IntelMesh registrations.

## Reproduce with Node 24

Run `node tests/preflight.mjs` at repository root. It starts the loopback HTTP server with synthetic upstreams and exercises the actual parsers and routes. Each request checks required field types and each returned object must include all observed answer fields with compatible primitive types. Selected values have independent expectations. Use `node tests/preflight.mjs discovery.json` with the workflow artifact to replay a new discovery. The opt-in workflow runs on a push containing the literal marker shown in discovery.yml.

| Route | Local scope |
| --- | --- |
| GET /api/temperature | Six US cities, recent NWS station observations |
| POST /api/intent/ethereum | Ethereum only, explicit integer block, balance or tx_count. Defaults to Ethereum and balance locally. Two sources must agree. |
| GET /api/price | Five USD ticker symbols |
| GET /api/convert | Positive supported ECB pairs within local amount and output bounds |
| GET /api/papers | Crossref title and DOI matches |
| GET /api/forecast | Boston, Chicago or Seattle, 1–96 complete future hours |

The Ethereum adapter emits a decimal JSON number only if its decimal round trip preserves every wei. It returns HTTP 409 on precision loss. Downstream consumers should parse decimals losslessly. The evidence route /api/ethereum retains the exact string. Local defaults, enum coverage, optional fields and output semantics still need external validation.

## Private preview

Run `python scripts/preview.py /tmp/mesh-studio` with an empty destination. Only five static assets are emitted. Browser calculations and embedded synthetic examples work with connect-src set to none. CI exercises all 15 tools, reference checks, invalid inputs, theme switching and record downloads at 360, 390, 768, 1024 and 1440 CSS pixels. The 300 numerical cases cover five tools. They are public test fixtures awaiting independent human review. Never treat them as a private evaluation pool.

## Remaining gates

The private studio cannot serve miner requests. Keep the runtime loopback-only pending separate approval for hosting, source use review, provider identifiers and [dashboard validation](https://anjoman.ai/docs/miners/validation-api). Discovery and synthetic tests establish no registration, qualifying usage, payout or [official score](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules). No ask, signed upload or submission is part of this workflow.
