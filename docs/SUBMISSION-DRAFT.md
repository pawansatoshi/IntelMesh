# IntelMesh · Website entry draft

**Owner review required.** This is a draft for the provider track. Do not claim registration or a routed result until the [remaining evidence](RELEASE.md#remaining-authorization-and-evidence) exists.

## Entrant and mission

pawansatoshi · [IntelMesh](https://github.com/pawansatoshi/IntelMesh/tree/feat/science-workbench) · [Mission 18, Science & Engineering](https://github.com/telegraphprotocol/bounties/issues/268) · Proposed intent ACADEMIC_SEARCH_GENERAL.

## What we built

IntelMesh helps researchers check the evidence behind a calculation or a literature search. The offline workspace lets a reviewer run 15 tools, change an input, inspect the result and download the calculation record. Five tools also include independently computed Python references for 300 synthetic examples.

Our proposed literature service accepts a query and returns paired paper titles and DOIs, a result count and a short summary. In a live source test, “solar cell efficiency” produced five title and DOI pairs. We validate the response structure and reject invalid inputs. Four of five normalized title and DOI pairs matched OpenAlex. Europe PMC had no matching records and a second query could not be compared. Search relevance and citation validity still require independent testing. The service currently runs on loopback.

## Evidence and disclosure

[Review guide, costs, limitations and three-minute demo](RELEASE.md) · [MCP requests and results](phase13.json) · [Verification](https://github.com/pawansatoshi/IntelMesh/actions/runs/50660040164).

We used Telegraph MCP 2.4.2 on devnode to check six current intent schemas and exercised their mappings with local fixtures. We have no routed delivery receipt or public Miner identity yet. No paid calls were made. The additional providers, experimental model and private evaluation material are excluded from the requested contribution count.

## Owner checklist before sending

- Confirm the official form, entrant contact, track, mission and showcase consent.
- Supply the verified Miner identity, endpoint, tested revision, access instructions, independent evidence, serving terms and costs.
- Attach the authorized MCP request, delivered result and safe receipt. Include the standalone demo or the accessible guide.
- Remove draft instructions only when the evidence is complete. Keep sensitive material private. Save the website confirmation.
