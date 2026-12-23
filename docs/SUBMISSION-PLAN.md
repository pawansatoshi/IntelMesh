# Submission plan · 23 December 2026

Official facts were read on 23 December 2026 from the [rules page](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules), [bounties at 5c8a1ac](https://github.com/telegraphprotocol/bounties/tree/5c8a1ac5d4873844e20d857914013e1755dfb1ff) and [telegraph-contracts at 6d49335](https://github.com/telegraphprotocol/telegraph-contracts/tree/6d4933514a016707ba2b780b1845247de0886e29). The rules page was read through a text converter, so recheck exact wording before submitting. Rankings and chances below are our judgment, not official scores.

## Fixed facts

- Entries close 1 January 2027, 23:59 UTC (2 January, 05:29 IST).
- Only the signed-in [website form](https://anjoman.ai/dashboard/submit) enters the competition. A GitHub `/submit` comment or approval does not.
- One award per independent group per track. Distinct work can win in several tracks.
- Every counted entry needs 70/100 overall, plus 24/35 on quality (Miners) or 28/40 on validity (adapters, material).
- The three main tracks need a real mission-related Telegraph MCP request with its result, client version and network. Schema discovery alone does not show a delivered result.

## Source conflicts

| Topic | Sources | What we do |
|---|---|---|
| Award count | Rules: 13. Bounties README and REWARDS.md: 8. Same $3,000 total. | Follow the rules page. |
| Security scope | Rules: `a1c5af2`. SECURITY.md: `908b030`. AUDIT_GUIDE.md: `b2c8bae`. `contracts/evm` is identical in the last two and differs from the first in 18 files. | Reproduce a finding on `a1c5af2` and `908b030`. |
| Missions | Rules: 18. The signed submission API guide, in a copy dated 7 December, lists 15 slugs and omits 16 to 18. | Use the website form. |
| Repository docs | `RELEASE.md` tested MCP 2.4.2. Source is now 2.4.4. | Record the version actually used. |

The prize-payment terms that govern eligibility, identity checks and tax were not found.

## Ranking

| Order | Entry | Why | Blocking gap |
|---:|---|---|---|
| 1 | Miners | Six awards, working code exists, and breadth of distinct services counts | Public endpoints, MCP result, independent tests |
| 2 | Evaluation material | Three awards, no fee, and public reference data can be checked by anyone | Independently sourced rows and review evidence |
| 3 | Contract security | Separate award that needs no Miner or MCP evidence | A verified in-scope finding |
| 4 | Evaluator adapter | Three awards, but the existing adapter tied its baseline at 82/144 and failed the 65% gate | A measured improvement and a hosted runnable endpoint |

### Miner candidates

Class and readiness come from the pinned catalogue. Data terms still need confirming for public serving.

| Intent | Class | Basis | Decision |
|---|---|---|---|
| ACADEMIC_SEARCH_GENERAL | judgment | Crossref, existing code | First. Measure relevance and DOI resolution. |
| WEATHER_CHECK_TEMPERATURE | deterministic | NWS, existing code | Second. Coverage is limited to supported US stations. |
| WEATHER_FORECAST_GENERAL | judgment | NWS, existing code | Third. Backtest before claiming accuracy. |
| TASK_EXECUTION_QUALITY_GENERAL | judgment | Local deterministic checker | Fourth. Narrow numerical scope must be stated. |
| CVE_LOOKUP_CVSS | hybrid | New, public vulnerability data | Add if time allows. |
| SSL_VERIFICATION_CERT | deterministic | New, direct certificate check | Add if time allows. Needs protection against requests to private hosts. |
| FX_NOW_CAD, FX_NOW_EUR, FX_NOW_SEK | deterministic | ECB conversion code | Count as one capability. A daily reference rate may not satisfy "now". |
| ONCHAIN_METRIC_VERIFY_GENERAL | judgment | Existing code | Hold until the contract keeps exact values. |
| CURRENCY_EXCHANGE_CONVERT | deterministic | ECB, existing code | Hold. The catalogue marks it not ready on-chain. |
| CRYPTO_PRICE_USD | deterministic | Coinbase, existing code | Hold. Redistribution is restricted. |

## What each entry must contain

All entries: entrant details, track, mission references, contribution inventory, artifacts or endpoints, Intent IDs, version, instructions, network, a 2 to 5 minute demo or accessible equivalent, inputs, results, error cases, costs, limitations, MCP evidence and showcase consent.

- **Miners:** service identity and Miner–Intent pair for each service, access instructions, quality and reliability evidence, licensing and serving costs.
- **Adapter:** versioned artifact, evaluation method, target family, repeatable tests, and a baseline comparison or evidence of new coverage.
- **Material:** batch IDs, item counts, provenance, references and review evidence. Keep row content out of this public repository.
- **Security:** a private [GitHub report](https://github.com/telegraphprotocol/telegraph-contracts/security/advisories/new) with location, impact, one-command proof, Anjoman handle and payout address. Never record a finding here.

## Protocol constraints to plan around

- A registered Miner needs a public endpoint and a stable public YAML whose exact bytes match the on-chain hash. It appears about 10 to 15 minutes after the transaction and is graded by epoch. Two consecutive unreachable epochs disqualify it for that Intent.
- The rules require a genuinely callable, independently tested service. They do not say that on-chain registration is mandatory. Register anyway where possible, because it gives the clearest identity evidence.
- The network uses material for an Intent only when at least three contributors have supplied it. Synthetic or model-generated rows are always classed as unverified.
- Adapters are LoRA packages for judgment or hybrid families. Comparator modules are refused and a rejection is final.

## Status

| Track | State | Next evidence |
|---|---|---|
| Miners | Locally verified. Not public, registered or submitted. | Public endpoint, then MCP request and result |
| Material | Draft. No independent review. | Sourced rows, then a reviewer |
| Adapter | Research only. Not competitive. | Improvement over baseline |
| Security | Review not reported here. | Private report if a finding is verified |

Owner inputs are pending: Part 2 registration, test USDC, an API key stored as a repository secret, wallet signatures, entrant contact details and showcase consent. Nothing has been submitted.
