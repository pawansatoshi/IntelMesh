# IntelMesh | Submission rehearsal

**Decision on 20 December 2026 · Hold official submission.** The offline demonstration and source are reproducible. No public Miner, delivery receipt, independent pool item or qualifying model improvement is claimed. The owner has not authorized a live release. This record supersedes older readiness summaries.

## Phase 13 · Provider evidence

[Verification](https://github.com/pawansatoshi/IntelMesh/actions/runs/50660040164) and [MCP discovery](https://github.com/pawansatoshi/IntelMesh/actions/runs/50660040059) at [506a0dc](https://github.com/pawansatoshi/IntelMesh/commit/506a0dcdbbe5b97cd5c00b3197f35c44667847c2) ran on 20 December at approximately 17:59 UTC. The [machine-readable record](phase13.json) keeps the schema responses and evidence separately from the private review data.

The objective was to check whether a scientific literature query can return linked titles and DOIs under Telegraph's current contract. IntelMesh discovery client 1.0.0 called telegraph_intent with intent ACADEMIC_SEARCH_GENERAL through official MCP 2.4.2 on https://devnode.telegraphprotocol.com. The response reported 32 miners, required query as a string and specified answer, paper_titles, dois, total_matches and brief. Five other contracts were retrieved. The server passed the six sampled schema checks. Separately, /api/papers?query=solar+cell+efficiency returned HTTP 200 with five title/DOI pairs from Crossref. This second request went to the local service, not a routed Telegraph miner. Discovery is real MCP activity. No delivery or accounting evidence exists for a routed ask.

### Priority and limitations

Local measurements use 30 consecutive identical HTTP requests per route after one warm-up, with synthetic upstreams, cache effects and response parsing. Values are nearest-rank p50 / p95 in milliseconds. All 180 timed responses passed field and example checks. They provide no internet latency, availability or capacity guarantee.

| Candidate in priority order | Local ms | Evidence and remaining decision |
|---|---:|---|
| ACADEMIC_SEARCH_GENERAL | 0.466 / 0.776 | First choice for Mission 18. Five matches in one live sample. Independently grade relevance, validate DOI resolution, measure failures and test a callable endpoint. |
| WEATHER_CHECK_TEMPERATURE | 0.882 / 2.396 | KBOS observation returned 3 °C at 17:15 UTC. Limited station list. Compare matched station observations before expanding. |
| WEATHER_FORECAST_GENERAL | 0.483 / 0.721 | Boston 12-hour request returned 200. Backtest predictions against later observations before claiming accuracy. |
| CURRENCY_EXCHANGE_CONVERT | 0.530 / 0.825 | Four USD conversions against Bank of Canada cross-rates on 18 December. Maximum difference 17.22 basis points under the local limit of 50. Reference rates only. |
| ONCHAIN_METRIC_VERIFY_GENERAL | 1.057 / 2.005 | Two Ethereum RPCs matched at block 26673172. Replaying the exact string through the numeric adapter rejects precision loss with 409. Keep disabled until a lossless compatible contract is available. |
| CRYPTO_PRICE_USD | 0.624 / 0.880 | Five time-aligned exchange comparisons under 100 basis points, maximum 5.994. Hold redistribution pending permission. |

These nine comparisons cover one sample window. The two sources can use different methods. No ranking or future price inference follows. The timestamp, drift and sample limits are local engineering criteria.

### Independent index check

[The follow-up run](https://github.com/pawansatoshi/IntelMesh/actions/runs/50660546525/job/156322107264) queried Crossref and checked the returned identifiers with OpenAlex and Europe PMC. The first lookup took 604 ms before secondary checks. For “solar cell efficiency”, OpenAlex matched four of five DOI and normalized title pairs. The title for 10.1021/acsami.7b01306.s001 differed. Europe PMC returned no matching DOI for those five. Missing coverage does not establish a false citation. The second query, “protein structure prediction”, yielded no usable comparison because source or identifier validation failed. Its cause was not isolated. Both indexes may share source metadata. Do not infer relevance or peer review. Treat the academic route as experimental until a representative evaluation resolves these gaps.

### Rights and access

- [Crossref](https://www.crossref.org/documentation/retrieve-metadata/) distinguishes reusable bibliographic facts from copyrighted abstracts. Keep the title and DOI scope. Confirm production rate limits and attribution.
- [NWS](https://www.weather.gov/documentation/services-web-api) describes open data subject to rate limits. Identify the client, preserve attribution and observation times, and respect caching.
- [ECB](https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html) publishes reuse conditions. Attribute the source, date and transformation and verify applicability to the selected feed before public service.
- [Coinbase](https://www.coinbase.com/legal/market_data) restricts sharing. Do not redistribute the feed without applicable rights. Bitstamp and Bank of Canada were comparison sources only. RPC access, capacity and redistribution rights require separate review with publicnode, dRPC and any fallback.
- No paid MCP calls or wallet operations were used. Production compute, hosting and upstream costs remain unmeasured. Keep all six templates disabled.

## Phase 14 · Reproduce locally

[CI for the standalone demo](https://github.com/pawansatoshi/IntelMesh/actions/runs/50660188212) tested the file with Chromium offline at 360, 390, 768, 1024 and 1440 CSS pixels. Physical Android and Safari testing remain open. The SHA-256 digest of the generated HTML on Linux is 7c47953b28982377a2af87cfacb33c3bfd1e5732440dcfe3818b3fc910779feb.

Use Node 24, Python 3.12 and GNU tar. Start at the repository root on feat/science-workbench. No production keys are required.

```sh
python scripts/verify-release.py
python scripts/offline.py IntelMesh-Demo.html
bash scripts/package.sh
node server.mjs
```

Open the HTML file directly for the network-disabled walkthrough. The separate local server binds to loopback. Stop it with Ctrl+C. Roll back by restoring the previous verified checkout and rebuilding. Do not overwrite the original private panel. The allowlisted runtime archive excludes review packets and is distinct from the source backup.

### Accessible three-minute demonstration

1. Start with Linear trend. Seven synthetic measurements give slope 3.5 and residual RMSE about 2.53. Inspect Calculation record and export the inputs.
2. Clear the first input and run again. The page removes the stale output and displays a validation error. Reset the example.
3. Search for Sample statistics, choose the result and run it. Compare its method with the trend model.
4. Select Checks. Inspect an expected and observed pair. The 300 synthetic references cover five tools. The other ten tools have execution tests. No independent reviews are counted.

### Remaining authorization and evidence

Use [official rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules) and the [campaign](https://anjoman.ai/dashboard/hackathon/season-2/part-2). The website takes the final entry by 1 January 2027 23:59 UTC. GitHub alone does not enter the competition.

For the proposed provider track, obtain owner approval for an isolated service, validate a supported Miner identity and callable endpoint, and record independent quality, latency, availability, licensing and cost. For the MCP objective use an authorized supported account and retain a sanitized mission request, result and receipt. A possible request is to find recent peer-reviewed solar cell efficiency studies with resolvable DOIs. Do not spend or sign automatically. Confirm the entrant details and public showcase preference before the owner submits.

For the optional evaluation tracks, follow the [private panel guide](NUMERICAL-REVIEW.md). The [matched adapter test](QUALITY.md) tied the foundation at 82/144 and failed the local threshold. Keep it research-only. Do not include unreviewed material or the owner ZIP. Independent review of the numerical panel is separate from the proposed provider entry.
