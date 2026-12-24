# First paid Telegraph run · 23 December 2026, 23:02 UTC

**Network result**, on the Telegraph testnet. All 5 routed questions and 8 of 10 named-miner questions returned an answer. The balance fell by $0.14 of test USDC, from $5.00 to $4.86. No real money was used.

- [Run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51459229728) of commit `db00011`, official MCP server 2.4.4, node `https://devnode.telegraphprotocol.com`
- [Full record](paid-run-2026-12-23T2302Z.json): every request, answer, raw miner result, receipt and signal hash

## Routed questions, compared with a source outside Telegraph

| Question type | Miner | Answer | Reference | Agrees | Seconds | Receipt |
|---|---|---|---|---|---|---|
| `CRYPTO_PRICE_USD` | Breadwinner | 46905.36 | 46907.71, Coinbase | Yes | 5.3 | `0xd7a3758225…` |
| `CURRENCY_EXCHANGE_CONVERT` | PREFLIGHT Infrastructure Signals | 93.65049635 | 93.6505, European Central Bank | Yes | 6.6 | `0xc4c6e870bd…` |
| `WEATHER_CHECK_TEMPERATURE` | Praman Desk Sovereign Compliance & Spend Guard Miner | 7.9 | 8, US National Weather Service | Yes | 9.0 | `0x67299a9911…` |
| `ONCHAIN_METRIC_VERIFY_GENERAL` | TxLens | 2193740648175162 | 2193740648175162, Two Ethereum nodes | Yes | 30.3 | `0xe211768cbf…` |
| `ACADEMIC_SEARCH_GENERAL` | NCBI PubMed Biomedical Literature Search | 5 papers | Crossref | **No**: gave PubMed links where DOIs belong | 6.4 | `0xb7ec0d1357…` |

Tolerance: 1% for prices and currency, 2 °C for temperature, 1 gwei for the balance. The currency miner used the same central bank rates as our reference, so that row confirms its arithmetic, not an independent rate.

## The same question to two named miners

| Question type | Asked | Miner | Listed rank | Result |
|---|---|---|---|---|
| `ACADEMIC_SEARCH_GENERAL` | A named EMNLP 2025 paper | `bc-s2p2-biomed-pubmed` | 1 | Found nothing |
| `ACADEMIC_SEARCH_GENERAL` | A named EMNLP 2025 paper | `pubmed-paper-search` | 2 | Listed 5 unrelated medical papers |
| `MACRO_ECONOMIC_INDICATOR_GENERAL` | Unemployment, Kenya, 2019 | `truvian-macro` | 1 | 5.014% |
| `MACRO_ECONOMIC_INDICATOR_GENERAL` | Unemployment, Kenya, 2019 | `datawire-macro-economic-indicator` | 2 | Said its source could not be read |
| `VULNERABILITY_TRIAGE_GENERAL` | CVE-2021-44228 | `vuln-cisa-kev` | 3 | Error 503, no answer |
| `VULNERABILITY_TRIAGE_GENERAL` | CVE-2021-44228 | `cve-facts-nvd` | 4 | 10 |
| `VULNERABILITY_TRIAGE_GENERAL` | CVE-2023-4911 | `vuln-cisa-kev` | 3 | Returned a whole catalogue instead of a score |
| `VULNERABILITY_TRIAGE_GENERAL` | CVE-2023-4911 | `cve-facts-nvd` | 4 | 7.8 |
| `VULNERABILITY_TRIAGE_GENERAL` | CVE-2024-3094 | `vuln-cisa-kev` | 3 | Error 503, no answer |
| `VULNERABILITY_TRIAGE_GENERAL` | CVE-2024-3094 | `cve-facts-nvd` | 4 | 10 |

These answers were not checked against an outside source in this run.

## What this shows

- Both top-ranked academic miners search only PubMed, so neither found a computer science paper. A miner covering all fields would be useful here.
- A high rank did not guarantee an answer: the second-ranked unemployment miner returned none.
- One routed question can pay more than one miner. The on-chain balance question paid two, while `cost_usd` showed only $0.01. Use the balance or the `payments` list for true spending.
- The network sent no `fulfillment` status, so `complete` is `null` for every answer. Do not show these as confirmed complete.
