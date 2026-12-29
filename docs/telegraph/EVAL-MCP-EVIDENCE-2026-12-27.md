# IntelMesh — Evaluation pool MCP evidence (27 December 2026)

**Actual network run:** https://github.com/pawansatoshi/IntelMesh/actions/runs/52120569042  
**Client:** IntelMesh stdio client 0.1.0; official `@telegraphprotocol/telegraph-protocol-mcp` 2.4.4; tool `telegraph_ask`; Telegraph testnet (Ethereum Sepolia), node `https://devnode.telegraphprotocol.com`; epoch 289.  
**Started/finished:** 2026-12-27T14:10:06.518Z – 2026-12-27T14:10:38.714Z.  
**Cost:** $0.02 test USDC in escrow (5.86 → 5.84); approved maximum $0.10. No real funds, no credentials included.

This tests actual providers for both evaluation-material intents, not our own miner and not every evaluation row. Both calls returned an answer and a payment receipt, but the network did not provide a completion status.

## FACT_CHECK_GENERAL

- Request: Fact-check this claim using World Bank World Development Indicators: India had a population exceeding 1 billion in 2010. Provide verdict and reference.
- Provider: AsuraProof Primary-Evidence Claim Fact-Checker (id 6974)
- Actual returned answer: `{"claim":"India had a population exceeding 1 billion in 2010","verdict":"True","reasoning":"World Bank World Development Indicators and United Nations Population Division data confirm that India's total population was approximately 1.21 billion in 2010. India surpassed the 1 billion threshold between 1998 and 2000. Therefore, the statement that India had a population exceeding 1 billion in 2010 is factually correct based on authoritative demographic sources.","sources":["https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population","https://en.wikipedia.org/wiki/Demographics_of_India","https://en.wikipedia.org/wiki/Human_population_projections","https://pubmed.ncbi.nlm.nih.gov/36306815/","https://pubmed.ncbi.nlm.nih.gov/22970336/"]}`
- Receipt: `0x500ac97e20c5636f7ee5b92246c26c2c9eea91bfa7b5f784c4cacf57bc0a4a83` ($0.01 test USDC).
- Signal hash: `0x654187fbad06ceedc7dd1c4862c6f940065ab36ffa1bfab88238d83fc2fff0b8`.
- Reference for evaluation: https://data.worldbank.org/indicator/SP.POP.TOTL?locations=IN.
- Observed limitation: The miner returned True and claimed World Bank/UN data; its actual source links do not include the requested World Bank page. The result is not a demonstration of complete source grounding.

## GAME_RESULT_GENERAL

- Request: What was the final score and winner of the FIFA World Cup final on 18 December 2022 between Argentina and France, including the penalty shootout?
- Provider: TxLens (id 6121)
- Actual returned answer: `{"winner":"Argentina","home_team":"Argentina","away_team":"Costa Rica","home_score":7,"away_score":0,"date":"2026-11-17"}`
- Receipt: `0x0a2678353ad52d1e80949f2949c65892937755354456c18dacdbcf488cbb43d3` ($0.01 test USDC).
- Signal hash: `0x38abbaf8131085d2d5a2c720e4625b014ae81f98505a59118f0d9e3fcc92c4ea`.
- Reference for evaluation: https://github.com/openfootball/worldcup.
- Observed limitation: The answer is off-target: it reports Argentina versus Costa Rica in November 2026 rather than Argentina versus France in December 2022. This is a genuine example of why game-result evaluation material matters; it is not a valid answer to the question.

Evaluation-material source and methodology: https://github.com/pawansatoshi/IntelMesh/blob/main/docs/SUBMISSION-ENTRIES.md and https://github.com/pawansatoshi/IntelMesh/tree/main/packages/evaluation-material.

These are two reproducible real requests with accounting evidence, not a blanket accuracy claim or an admission decision for submitted rows.
