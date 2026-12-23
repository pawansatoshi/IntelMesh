# Entry drafts · 23 December 2026

Text for the [official form](https://anjoman.ai/dashboard/submit). **PENDING** marks evidence that does not exist yet. Do not submit a section that still contains it. The form's exact fields are behind sign-in, so match these to it once it is open. Contact details are given in the form only and never stored here.

## What each entry still lacks

In the order they can be finished. Submit each track once its rows are done, without waiting for the others.

| Entry | Missing step | Who |
|---|---|---|
| All main tracks | Part 2 registration, test USDC, `TELEGRAPH_API_KEY` secret, contact details, showcase choice | Owner |
| All main tracks | Routed MCP request with result and receipt, one per claimed mission where possible | Telegraph workstream, after the key |
| Miners | Passing live run of the final revision, per-service latency and licences | Miners workstream |
| Miners | Approve the public host | Owner, once the miners workstream proposes it |
| Miners | Deploy, test from outside, dry-run registrations | Miners and testing workstreams |
| Miners | Sign registrations | Owner |
| Material | Repeat source check, freeze batches, prepare the upload message | Evaluator workstream |
| Material | Sign the upload. It costs nothing and needs no test ETH. | Owner |
| Material | Record eligible and rejected counts and review evidence | Evaluator workstream |
| Adapters | Beat the foundation model on untouched pairs, pass the official builder, host the runnable endpoint | Evaluator workstream |
| All main tracks | Demo of the submitted revision, final check, form text | Rules workstream |
| All entries | Press Submit on the signed-in form, or approve another supported route | Owner |

**Competition seen on GitHub.** In copies of the mission pages from 20 December, other entrants reported four or five live Miners each, and one reported 1,770 eligible evaluation rows. These are their own claims and we have not checked them. They suggest that 13 distinct Miner capabilities would be a strong count, while 360 pairs would be a small one.

## Shared answers

- **Project:** IntelMesh, https://github.com/pawansatoshi/IntelMesh
- **Network:** Telegraph testnet, Ethereum Sepolia
- **MCP client:** official Telegraph MCP server 2.4.4 through [packages/telegraph](https://github.com/pawansatoshi/IntelMesh/tree/feat/science-workbench/packages/telegraph)
- **MCP evidence so far:** a free [discovery run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51364563122) on epoch 258. It reads intents, miners and rankings. It is not a routed request, so it does not meet the MCP requirement by itself.
- **Routed request, result and receipt:** PENDING. The paid run stopped before sending because the key is not set.
- **Demo, 2 to 5 minutes or accessible equivalent:** PENDING. The [existing three-minute guide](RELEASE.md#accessible-three-minute-demonstration) covers the older workbench only.
- **Showcase consent:** PENDING, owner's choice.

## Track 1 · Miners

**Summary.** IntelMesh answers business questions from official and openly available records. Where more than one source exists, it compares them and shows any conflict. Each answer lists its sources, times, licences and content hashes. When no source can answer, it returns an error instead of a guess.

**Inventory.** 13 distinct capabilities, 18 Miner–Intent pairs.

| Service | Canonical Intents | Main mission |
|---|---|---|
| papers | ACADEMIC_SEARCH_GENERAL | 18 Science & Engineering |
| weather | WEATHER_CHECK_TEMPERATURE, WEATHER_FORECAST_GENERAL, STORM_ALERT_GENERAL | 06 Resources & Agriculture |
| cve | CVE_LOOKUP_CVSS | 10 Model Economy |
| triage | VULNERABILITY_TRIAGE_GENERAL | 10 Model Economy |
| registry | CORPORATE_REGISTRY_LOOKUP_GENERAL | 16 Business & Commerce |
| vendor | VENDOR_VERIFY_GENERAL | 16 Business & Commerce |
| filings | REGULATORY_FILING_MONITOR_GENERAL | 04 Legal |
| macro | MACRO_ECONOMIC_INDICATOR_GENERAL | 03 Institutional Markets |
| fx | FX_NOW_EUR, FX_NOW_CAD, FX_NOW_SEK, CURRENCY_EXCHANGE_CONVERT | 02 Stablecoin |
| power | GRID_POWER_PRICE_GENERAL | 12 Mining & Power |
| hashprice | MINING_HASHPRICE_VERIFY_GENERAL | 12 Mining & Power |
| supply | TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 01 Exchange |
| airport | TRAVEL_DISRUPTION_GENERAL | 15 Consumer Automation |

**Evidence.** [Live run at f735c21](https://github.com/pawansatoshi/IntelMesh/actions/runs/51403209030) passed. A [later run at c9e53b1](https://github.com/pawansatoshi/IntelMesh/actions/runs/51404564661) failed because a paper search for "Attention is all you need" did not return the expected paper. Cite only a passing run of the submitted revision. These runs call the source APIs directly and do not pass through Telegraph.

**Known limits to disclose.** FX answers use daily central bank reference rates, which can lag a market rate. Airport status does not track single flights. Several services rest on one official source, and their answers say so.

**Still needed**

- PENDING: public endpoint, registration IDs and access instructions
- PENDING: passing live run and per-service latency and reliability for the submitted revision
- PENDING: test by someone outside the project
- PENDING: serving cost, and data terms for each source

## Track 2 · Evaluator adapters

**Summary.** Adapters for ACADEMIC_SEARCH, MACRO_ECONOMIC_INDICATOR and VULNERABILITY_TRIAGE. They target a weakness measured in early tests: the foundation model often preferred a long wrong answer to a short correct one.

**Evidence.** Exploratory only, reported by the evaluator workstream. The foundation model scored 118 of 160 academic pairs and 142 of 160 inflation pairs. Those pairs have since been reworded, so do not quote these as final baselines.

**Decision rule.** Enter only adapters that beat the foundation model on untouched test pairs and pass the official builder. The earlier TASK_EXECUTION_QUALITY adapter tied its baseline and is excluded.

**Still needed**

- PENDING: trained artifacts with hashes, baseline comparison and repeatability check
- PENDING: official engine check
- PENDING: public artifact address, runnable endpoint and registration IDs

## Track 3 · Evaluation material

**Summary.** Truth sources for Intents scored against a reference value, and question pairs built from primary records (CVE List, World Bank, ACL Anthology).

**Evidence.** The [truth source check](https://github.com/pawansatoshi/IntelMesh/actions/runs/51402375662) covers 23 documents and 36 questions. All 36 agreed with the comparison values within the stated tolerance on one day. FX sources partly share central bank data, so they are not fully independent. The evaluator workstream reports 360 private pairs, each checked against its source record. Row content stays private.

**Decision rule.** Leave out the four crypto price documents until the owner has read the exchanges' terms. That leaves 19 truth source documents.

**Still needed**

- PENDING: independent review evidence. Our own scripts do not count as review.
- PENDING: upload with the owner's wallet signature, batch IDs, and eligible and rejected counts
- PENDING: repeat of the truth source check on another day

## Track 4 · Contract security

No entry. One review pass found no new in-scope vulnerability. If a finding is verified later, it goes only through the [private report](https://github.com/telegraphprotocol/telegraph-contracts/security/advisories/new) and is never described here.

## Final check before the owner submits

1. No PENDING text remains in the section.
2. Every run, address, registration ID and count opens and matches the submitted revision.
3. The routed MCP request belongs to a mission named in the entry.
4. Limits, costs and licences are stated.
5. The owner has confirmed contact details and showcase consent.
6. After sending, save the confirmation and check My Submissions.
