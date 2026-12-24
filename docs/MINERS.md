# Miners and missions

23 December 2026. Sixteen miners are built, covering 21 Telegraph intents. Fifteen of them, with 20 intents, are public at https://intelmesh.pawansatoshi.workers.dev. The other, filings, is held back because the SEC refuses requests without a contact. None is registered or ranked on Telegraph yet.

## How an answer is made

1. **Check the input.** Unknown fields, wrong types and out-of-range values get a 400 with a plain reason.
2. **Ask the sources.** Independent sources are asked together. Healthy, fast ones go first. A late source is left out of the answer and listed as late.
3. **Compare.** `corroborated` means separate sources agree. `conflict` means they do not, and the differences are shown. `single_source` means one official source answered.
4. **Show the evidence.** Every answer lists each source with its URL, time, licence and a SHA-256 hash of what it returned.
5. **Recover.** One retry for temporary faults, a pause after three failures in a row, and recent cached data marked `stale` when a source is down. If nothing can answer, the reply is a 503. It is never a guess.

The interface is in `GET /v1/miners`. Each file in [docs/miners](miners) holds one miner's inputs, live results, refusals, latency sample and data licences.

| Miner | Intents | Sources | Why someone would pay |
|---|---|---|---|
| papers | ACADEMIC_SEARCH_GENERAL | Crossref, Europe PMC, OpenAlex, arXiv | Citations that exist, without retracted papers |
| weather | WEATHER_CHECK_TEMPERATURE, WEATHER_FORECAST_GENERAL, STORM_ALERT_GENERAL | MET Norway, NOAA, US National Weather Service | Farming, logistics and site safety planning |
| cve | CVE_LOOKUP_CVSS | NVD, CVE Program | A severity score with any disagreement shown |
| triage | VULNERABILITY_TRIAGE_GENERAL | NVD, CVE Program, FIRST EPSS, CISA | What to patch first, and why |
| registry | CORPORATE_REGISTRY_LOOKUP_GENERAL | GLEIF, Norwegian and French registers | Counterparty checks |
| vendor | VENDOR_VERIFY_GENERAL | VIES, GLEIF | Catches a valid VAT number under the wrong name |
| filings | REGULATORY_FILING_MONITOR_GENERAL | SEC EDGAR | Filing alerts with acceptance times |
| macro | MACRO_ECONOMIC_INDICATOR_GENERAL | World Bank | Reports and models |
| fx | FX_NOW_EUR, FX_NOW_CAD, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT | ECB, Bank of Canada, Norges Bank | Invoicing and accounting rates |
| power | GRID_POWER_PRICE_GENERAL | California ISO, SMARD, Energy-Charts | Scheduling mining, charging and compute |
| hashprice | MINING_HASHPRICE_VERIFY_GENERAL | mempool.space, Blockstream | Mining revenue at any block |
| supply | TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | PublicNode, dRPC and one spare per chain | Supply at one finalized block |
| wallet | WALLET_BALANCE_CHECK_GENERAL | PublicNode, dRPC and one spare per chain | One address or ENS name, read at one finalized block |
| observed | WEATHER_FORECAST_VERIFY_GENERAL | NOAA station reports, NASA POWER | Whether a past forecast held |
| airport | TRAVEL_DISRUPTION_GENERAL | FAA | Travel and delivery replanning |
| dns | DNS_RECORD_LOOKUP_GENERAL | Cloudflare and Google public resolvers | Checking mail, domain and certificate set-up |

## The 18 missions

"Core intent" follows the official [mission map](https://github.com/telegraphprotocol/bounties/blob/main/docs/MISSIONS.md).

| Mission | Covered by | Gap left open |
|---|---|---|
| 01 Exchange | supply | Wash trading and bot detection need private trade data |
| 02 Stablecoin | fx | Reserve attestations have no free, reusable feed |
| 03 Institutional Markets | registry, macro, fx | Sanctions screening |
| 04 Legal | registry, filings | Contract review needs legal judgment |
| 05 Conflict Intelligence | macro | Media forensics and vessel tracking need paid feeds |
| 06 Resources & Agriculture | power, observed | Satellite imagery analysis |
| 07 Consumer Platform | none | Shop prices and stock need retailer feeds |
| 08 Commodities | fx, macro, observed | Port and vessel data are paid |
| 09 Personal Agent | fx | General question answering needs a paid model |
| 10 Model Economy | triage | Code review needs a paid model |
| 11 Autonomous Systems | power, observed | Sensor feeds belong to customers |
| 12 Mining & Power | power, hashprice, macro | Data centre telemetry belongs to customers |
| 13 Asset Management | registry, filings, macro | Stock and crypto prices restrict sharing |
| 14 Web3 Native & DeFi | triage | Contract audits are a separate workstream |
| 15 Consumer Automation | airport | Uptime and delivery feeds |
| 16 Business & Commerce | registry, vendor, filings, macro, fx | Invoices and purchase orders sit in private ledgers |
| 17 Healthcare & Life Sciences | papers | Clinical advice is out of scope |
| 18 Science & Engineering | papers, power | Code generation needs a paid model |

The map links no mission to CVE lookup, wallet balance, DNS records, currency conversion, current weather, weather forecasts or storm alerts. The cve, wallet, dns and weather miners are valid entries, but they add no mission coverage. The fx miner counts only for its FX_NOW question types.

## Built, then dropped

- **Link checker.** One of its two blocklists could not be reached reliably, which left a thin wrapper around the other.
- **Crypto prices.** Coinbase restricts sharing its data. No miner uses that feed, and the public service has no route to it.
- **Invoice matching.** The intent asks about records in a customer's own ledger, which a public miner cannot see.

## Limits at the public address

- The free Workers plan allows [100,000 requests a day](https://developers.cloudflare.com/workers/platform/limits/) for the whole account, so the owner's other Workers share it. It resets at midnight UTC. Past the limit, Workers calls fail until then. Nothing is charged.
- Website files are [free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). Only `/v1` calls and addresses that do not exist count.
- Each caller address can make 300 `/v1` calls a minute, the 5 per second stated in the registration files. After that it gets HTTP 429. The [limiter](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) is approximate and counts separately in each Cloudflare location.
- The limit protects the public sources, not the daily total. A refused call has already reached the Worker, so it still counts. One caller at the full rate could use the whole day's allowance in about five and a half hours.
- Rules that refuse callers before the Worker runs are set per domain zone. This address is on `workers.dev`, so they would need the owner's own domain.

## Run the checks

```sh
node --test tests/miners/offline.mjs
node tests/miners/live.mjs live.json
node scripts/miner-evidence.mjs live.json
node miners/manifest.mjs https://your-host.example out
```

The live check reads public sources, so CI runs it only for commits marked `[live-miners]`. Set `MINER_USER_AGENT` when hosting: MET Norway and the SEC ask automated clients to give a contact.

## Entered and held back

`docs/registration/` holds the files the owner signs, all at `https://intelmesh.pawansatoshi.workers.dev`. Their exact bytes are hashed on-chain, so a test fails if the code and the files differ.

- `intelmesh-records` and `intelmesh-measures`: the first entry, 12 miners and 17 question types. Don't change these files.
- `intelmesh-checks`: the second entry, with wallet balance, DNS records and the past-forecast check.

Held back until it passes at the public address: company filings, because the SEC refuses requests without a contact. Until `MINER_USER_AGENT` is set there, the public address doesn't list that miner and answers 404 for it. The deployment job tests the entered miners first, and the run fails if any of them fails. Held-back miners are tested in a separate job that may fail.
