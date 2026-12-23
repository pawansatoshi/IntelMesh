# Miner openings, ranked · 23 December 2026

The first reading (epoch 258) showed 76 question types with miners but no ranking, or with a best score below 0.5. A second reading one epoch later changed the picture.

**Only 47 of the 76 were still open in epoch 259.** The network ranked 72 types in epoch 258 and 71 in epoch 259, with 38 in both. So a missing ranking mostly means the type was not ranked in that epoch, not that nobody serves it well. 29 of the 76 had a ranked miner at 0.5 or more in the next epoch. Two epochs are still a small sample.

Evidence: [epoch 258](discovery.json), [epoch 259 with live schemas](epoch-259.json). Both are free network reads.

## How the order is set

Value and feasibility are IntelMesh's own judgment from 1 to 5. They are not official scores or revenue forecasts.

- **Value:** would a business pay repeatedly for this answer?
- **Feasible:** 5 means an official source that allows reuse and an answer that can be checked exactly. 3 means a key, a model or more engineering. 1 means private data, paid feeds or no reliable truth.
- **Priority:** value times feasibility, minus 4 if another miner scored 0.5 or more in epoch 259. Ties go to the type with fewer miners.

Source terms were checked on 23 December for [abuse.ch](https://abuse.ch/terms-and-conditions/), [Open-Meteo](https://open-meteo.com/en/terms) and the [USGS change](https://waterdata.usgs.gov/blog/api-waterservices-decom). Check terms for every other new source before building.

## Finish first: already built

These run on `claude/project-thread-fkj1qp`. They need public hosting, then a real routed request.

| # | Intent | Priority | Value | Feasible | Miners | Epoch 258 best | Epoch 259 best | Source and main gap |
|--:|---|--:|--:|--:|--:|--:|--:|---|
| 1 | `REGULATORY_FILING_MONITOR_GENERAL` | 25 | 5 | 5 | 38 | not ranked | not ranked | filings miner. SEC, US public domain |
| 2 | `VENDOR_VERIFY_GENERAL` | 20 | 5 | 4 | 34 | not ranked | not ranked | vendor miner. EU VAT service and GLEIF |
| 3 | `ACADEMIC_SEARCH_GENERAL` | 20 | 4 | 5 | 35 | not ranked | not ranked | papers miner. Crossref, Europe PMC, OpenAlex |
| 4 | `TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL` | 20 | 4 | 5 | 37 | 0.00 | 0.00 | supply miner. Contract read at a finalized block |
| 5 | `WEATHER_FORECAST_GENERAL` | 20 | 4 | 5 | 38 | not ranked | not ranked | weather miner. MET Norway, US National Weather Service |
| 6 | `GRID_POWER_PRICE_GENERAL` | 20 | 5 | 4 | 44 | not ranked | 0.00 | power miner. CAISO and European day-ahead |
| 7 | `MACRO_ECONOMIC_INDICATOR_GENERAL` | 16 | 4 | 5 | 39 | not ranked | 1.00 | macro miner. World Bank, CC BY 4.0 |
| 8 | `MINING_HASHPRICE_VERIFY_GENERAL` | 16 | 4 | 5 | 39 | not ranked | 0.50 | hashprice miner. Calculated from the block |
| 9 | `FX_NOW_EUR` | 8 | 3 | 4 | 41 | not ranked | 1.00 | fx miner. Daily reference rate may lag "now" |

## Build next

| # | Intent | Priority | Value | Feasible | Miners | Epoch 258 best | Epoch 259 best | Source and main gap |
|--:|---|--:|--:|--:|--:|--:|--:|---|
| 1 | `STORM_ALERT_GENERAL` | 20 | 4 | 5 | 24 | not ranked | 0.45 | Extend the weather miner with US National Weather Service alerts and MET Norway gusts |
| 2 | `CODE_PATCH_VERIFY_GENERAL` | 16 | 4 | 4 | 31 | not ranked | not ranked | GitHub check results for public repositories. Reuses the trace checker. Needs a read-only token for volume |
| 3 | `URL_SCAN_VERDICT` | 16 | 4 | 4 | 32 | not ranked | not ranked | Extend the urlcheck miner. Blocklist absence must not be reported as proof of safety |
| 4 | `WEATHER_FORECAST_VERIFY_GENERAL` | 16 | 4 | 4 | 36 | not ranked | not ranked | Extend the weather miner with observed daily values from NOAA. Outside the US needs a second source |
| 5 | `SENSOR_TELEMETRY_VERIFY_GENERAL` | 15 | 3 | 5 | 26 | not ranked | not ranked | USGS river gauges and NOAA buoys. Use the new USGS API, because the old one closes in early 2027 |
| 6 | `DNS_RECORD_LOOKUP_GENERAL` | 15 | 3 | 5 | 43 | not ranked | not ranked | Query several public resolvers and compare. Simple, but 43 miners already serve it |
| 7 | `OPTIMAL_EXECUTION_ROUTE_GENERAL` | 15 | 5 | 3 | 46 | 0.08 | not ranked | On-chain quotes from several exchanges at one block. More engineering, and quotes expire fast |
| 8 | `LOAN_INTEREST_RATE_QUOTE_GENERAL` | 12 | 4 | 4 | 29 | not ranked | 1.00 | Official benchmark rates only (US Treasury, New York Fed, ECB). Lender quotes are not public |
| 9 | `RESEARCH_QUERY_GENERAL` | 12 | 4 | 3 | 59 | not ranked | not ranked | Build on the papers miner. Needs a language model to write a cited answer. 59 miners |
| 10 | `API_HEALTH_CHECK_GENERAL` | 9 | 3 | 3 | 27 | not ranked | not ranked | Same probe and same safety rule as uptime |

The first four mostly extend code that exists, so they are the best use of the remaining time.

## Later or not at all

| # | Intent | Priority | Value | Feasible | Miners | Epoch 258 best | Epoch 259 best | Source and main gap |
|--:|---|--:|--:|--:|--:|--:|--:|---|
| 11 | `SATELLITE_IMAGERY_ANALYSIS_GENERAL` | 8 | 4 | 2 | 15 | 0.00 | 0.24 | Open Landsat and Sentinel images, but real analysis needs heavy compute |
| 12 | `CONTRACT_OBLIGATION_AUDIT_GENERAL` | 8 | 4 | 2 | 18 | 0.01 | not ranked | Needs a language model and legal review |
| 13 | `MALWARE_DETECTION_HASH` | 8 | 4 | 2 | 21 | not ranked | not ranked | Same licence limit as threat intelligence |
| 14 | `DOCUMENT_AUTHENTICITY_GENERAL` | 8 | 4 | 2 | 22 | not ranked | 0.01 | Digital signatures can be checked exactly, but most documents have none |
| 15 | `CODE_REVIEW_GENERAL` | 8 | 4 | 2 | 23 | not ranked | not ranked | Needs a strong language model on every call |
| 16 | `AIR_QUALITY_INDEX_GENERAL` | 8 | 4 | 2 | 27 | 0.39 | not ranked | Free Open-Meteo is non-commercial. Needs a licensed or keyed official source |
| 17 | `THREAT_INTELLIGENCE_INDICATOR` | 8 | 4 | 2 | 28 | not ranked | not ranked | Main free feed (abuse.ch) bars commercial use without a licence |
| 18 | `VALIDATOR_PERFORMANCE_VERIFY_GENERAL` | 8 | 3 | 4 | 35 | not ranked | 1.00 | Beacon chain data from public nodes at a finalized epoch |
| 19 | `ONCHAIN_METRIC_VERIFY_GENERAL` | 8 | 3 | 4 | 52 | not ranked | 1.00 | Code exists in ethereum.mjs. Held because the numeric field can lose exact wei |
| 20 | `TASK_EXECUTION_QUALITY_GENERAL` | 6 | 3 | 2 | 17 | not ranked | not ranked | quality.mjs covers numeric tasks only |
| 21 | `LLM_OUTPUT_EVALUATION_GENERAL` | 6 | 3 | 2 | 18 | not ranked | not ranked | Needs a judge model with measured accuracy |
| 22 | `MEDIA_AUTHENTICITY_CHECK_GENERAL` | 6 | 3 | 2 | 19 | not ranked | not ranked | Content credentials can be checked exactly, but most files carry none |
| 23 | `NEWS_SEARCH_GENERAL` | 6 | 3 | 2 | 26 | not ranked | not ranked | News licences restrict reuse |
| 24 | `TVL_LOOKUP_GENERAL` | 6 | 3 | 2 | 33 | not ranked | not ranked | One dominant aggregator, so a miner would be a thin wrapper unless it reads contracts |
| 25 | `LIVE_PORT_CONGESTION_GENERAL` | 5 | 5 | 1 | 19 | not ranked | 0.00 | Vessel position data is licensed |
| 26 | `REGRESSION_VERIFY_GENERAL` | 5 | 3 | 3 | 24 | not ranked | 1.00 | Trace checker exists, but callers must supply the evidence |
| 27 | `SERVER_UPTIME_MONITOR_GENERAL` | 5 | 3 | 3 | 26 | 0.00 | 1.00 | Real probe needed from several places. Must block private addresses |
| 28 | `CONTENT_EXTRACTION_GENERAL` | 5 | 3 | 3 | 26 | not ranked | 0.84 | Fetches arbitrary pages, so it needs strict safety limits |
| 29 | `EMBEDDING_GENERATION_GENERAL` | 4 | 2 | 2 | 17 | not ranked | not ranked | Commodity model hosting |
| 30 | `SHIPMENT_DELAY_RISK_GENERAL` | 4 | 4 | 1 | 21 | 0.07 | not ranked | Needs carrier or vessel data |
| 31 | `B2B_IDENTITY_ENRICHMENT_GENERAL` | 4 | 4 | 2 | 22 | not ranked | 1.00 | Company part overlaps registry. Contact data raises privacy issues |
| 32 | `SHIP_RATE_ETA_GENERAL` | 4 | 4 | 1 | 22 | not ranked | not ranked | Needs carrier accounts |
| 33 | `INVOICE_LEDGER_RECONCILE_GENERAL` | 4 | 4 | 1 | 22 | not ranked | not ranked | Needs the customer's private ledger. Ruled out by the miners workstream |
| 34 | `TRANSACTION_RISK_GENERAL` | 4 | 4 | 1 | 23 | not ranked | not ranked | Needs private payment history |
| 35 | `SENTIMENT_ANALYSIS_GENERAL` | 4 | 2 | 2 | 24 | not ranked | not ranked | Commodity model hosting |
| 36 | `LIVE_SHELF_PRICE_GENERAL` | 4 | 4 | 1 | 29 | not ranked | not ranked | Retailer terms restrict price collection |
| 37 | `SECURITY_REVIEW_GENERAL` | 4 | 4 | 2 | 45 | not ranked | 1.00 | Needs a strong model or scanner. Already well served |
| 38 | `CREDIT_SCORE_VERIFY_GENERAL` | 3 | 3 | 1 | 14 | not ranked | not ranked | Regulated personal data |
| 39 | `PACKAGE_STATUS_GENERAL` | 3 | 3 | 1 | 14 | not ranked | 0.01 | Needs carrier accounts |
| 40 | `TWITTER_SEARCH_GENERAL` | 3 | 3 | 1 | 15 | 0.05 | not ranked | Needs paid access to X |
| 41 | `IMAGE_VERIFICATION_GENERAL` | 3 | 3 | 1 | 16 | not ranked | not ranked | Needs a trained and measured model |
| 42 | `VIDEO_VERIFICATION_GENERAL` | 3 | 3 | 1 | 16 | not ranked | 0.00 | Needs a trained and measured model |
| 43 | `CLOUD_RESOURCE_USAGE_GENERAL` | 3 | 3 | 1 | 17 | 0.00 | not ranked | Needs the customer's cloud account |
| 44 | `COMMERCE_PURCHASE_VERIFY_GENERAL` | 3 | 3 | 1 | 18 | not ranked | not ranked | Private order records |
| 45 | `TELEGRAPH_KNOWLEDGE_GENERAL` | 3 | 1 | 3 | 18 | not ranked | 0.00 | Small audience. Official documents are the source |
| 46 | `AI_TEXT_DETECTION_GENERAL` | 3 | 3 | 1 | 23 | not ranked | not ranked | No reliable ground truth |
| 47 | `IMAGE_CAPTIONING_GENERAL` | 2 | 2 | 1 | 14 | 0.02 | not ranked | Needs a hosted vision model |
| 48 | `CHATBOT_CONVERSATION_GENERAL` | 2 | 2 | 1 | 15 | not ranked | not ranked | Commodity model hosting |
| 49 | `TEXT_GENERATION_GENERAL` | 2 | 2 | 1 | 19 | not ranked | not ranked | Commodity model hosting |
| 50 | `NEWS_HEADLINES_GENERAL` | 2 | 3 | 2 | 24 | not ranked | 1.00 | News licences restrict reuse |
| 51 | `FLIGHT_AVAILABILITY_GENERAL` | 0 | 4 | 1 | 14 | not ranked | 0.99 | Needs a paid airline feed |
| 52 | `DEEPFAKE_DETECTION_GENERAL` | 0 | 4 | 1 | 14 | 0.15 | 1.00 | Needs a trained and measured model |
| 53 | `HOTEL_AVAILABILITY_GENERAL` | 0 | 4 | 1 | 17 | not ranked | 1.00 | Needs a paid booking feed |
| 54 | `ENTITY_EXTRACTION_GENERAL` | 0 | 2 | 2 | 17 | not ranked | 0.50 | Commodity model hosting |
| 55 | `PURCHASE_ORDER_VERIFY_GENERAL` | 0 | 4 | 1 | 21 | not ranked | 1.00 | Needs the customer's private ledger. Ruled out by the miners workstream |
| 56 | `TEXT_CLASSIFICATION_GENERAL` | 0 | 2 | 2 | 25 | not ranked | 0.98 | Commodity model hosting |
| 57 | `WEB_SEARCH_GENERAL` | 0 | 4 | 1 | 32 | not ranked | 0.94 | Needs a paid search index |
| 58 | `PRODUCT_AUTHENTICITY_GENERAL` | -1 | 3 | 1 | 14 | not ranked | 1.00 | Brand registries are private |
| 59 | `CUSTOMER_TICKET_RESOLUTION_GENERAL` | -1 | 3 | 1 | 15 | not ranked | 1.00 | Needs private support systems |
| 60 | `CODE_GENERATION_GENERAL` | -1 | 3 | 1 | 15 | not ranked | 1.00 | Commodity model hosting, already well served |
| 61 | `WAREHOUSE_INVENTORY_GENERAL` | -1 | 3 | 1 | 18 | not ranked | 1.00 | Private stock systems |
| 62 | `FARE_RULE_VERIFY_GENERAL` | -1 | 3 | 1 | 19 | 0.13 | 1.00 | Needs a paid fare feed |
| 63 | `DELIVERY_WINDOW_VERIFY_GENERAL` | -1 | 3 | 1 | 23 | not ranked | 0.97 | Needs carrier accounts |
| 64 | `LANGUAGE_TRANSLATION_GENERAL` | -1 | 3 | 1 | 30 | not ranked | 1.00 | Commodity model hosting, already well served |
| 65 | `TRAVEL_TRANSIT_LOCK_GENERAL` | -2 | 2 | 1 | 15 | not ranked | 0.99 | Needs booking or operator access |
| 66 | `TEXT_TO_SPEECH_GENERAL` | -2 | 2 | 1 | 16 | not ranked | 0.92 | Commodity model hosting |
| 67 | `CHAT_COMPLETION_GENERAL` | -2 | 2 | 1 | 20 | not ranked | 1.00 | Commodity model hosting |
