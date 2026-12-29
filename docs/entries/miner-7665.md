# Entry for Miner #7665

Open the [entry form](https://anjoman.ai/dashboard/submit), find **Miners / Providers** and tick registration 7665 (`intelmesh-cve`). Copy each box with its copy button. The headings are in the same order as the form. After you submit, open My submissions and send us a screenshot. The entry can be edited there until the deadline.

## Project name

```text
IntelMesh cve: CVSS score of one vulnerability
```

## GitHub repository

```text
https://github.com/pawansatoshi/IntelMesh/tree/main/docs/services/cve
```

## Working links and reviewer access

```text
https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=CVE-2021-44228
```

## Demo (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/services/cve/README.md
```

## Missions

Tick: Model Economy.

## Contribution inventory

```text
One Miner, 1 Miner-Intent pair.
Miner: registration 7665, slug intelmesh-cve, Ethereum Sepolia.
Intent: CVE_LOOKUP_CVSS.
Quality: Telegraph's validation graded 2 questions and both passed. Active since 29 December 2026, 10:11 UTC. That is a small sample. The Miner had no network rank yet at 12:09 UTC that day.
Availability: 19 of 19 of our own recorded calls to this Intent were answered from 24 to 29 December, 18 of them started by the schedule, median 0.6 seconds, 95 of 100 within 1.7 seconds. These are our tests, not use by others.
Serving: public address, no key, price floor 0.01 test USDC.
Version: commit 9e900286fa13bdf8125d951401654126acec17e4 (release of 29 December 2026). The health link shows the current commit, and every release run is listed at https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml.
Missions: Telegraph's mission list does not name this Intent. We ticked Model Economy because the form asks for a mission and the service can support it: severity data helps to review the software that models and agents run on.
```

## Consumption claims (optional)

```text
Own use only: the project asked this Miner through Telegraph as listed under MCP usage evidence. We claim no independent users.
29 December 2026, 12:09:57 UTC, receipt 0xa70365f8141956a70f7cd7af64aa04d04a4452c02df12689fde897e1f7bc56ee, 0.01 test USDC.
```

## MCP usage evidence

```text
Purpose: the severity of a firewall flaw, to set its place in a patch plan (no official mission names this Intent).
Request, 29 December 2026, 12:09:57 UTC, to Miner 7665: intent CVE_LOOKUP_CVSS, cve_id CVE-2024-3400.
Result: cvss_score 10. Telegraph passed on the score only; the service's own reply also names the affected products, the assessor and both databases.
Receipt: 0xa70365f8141956a70f7cd7af64aa04d04a4452c02df12689fde897e1f7bc56ee
Epoch 302. Cost: 0.01 test USDC. Run and raw answer: https://github.com/pawansatoshi/IntelMesh/actions/runs/52517429715
Check: the US National Vulnerability Database, read directly, also says 10. That is a publisher our service reads, so this proves delivery, not the figure itself.

Client: @telegraphprotocol/telegraph-protocol-mcp 2.4.4. Network: Telegraph testnet on Ethereum Sepolia. This is our own use. We chose the Miner by name, so it is not ranked routing.
```

## How to run it

```text
No key or account is needed. Send a GET request:
https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=CVE-2021-44228
Inputs: cve_id, one CVE identifier, required.
You get the CVSS score, severity, version and vector, who assessed it, the description, references, and every source with its time and content hash.
Through Telegraph: network is the testnet on Ethereum Sepolia. Ask with intent CVE_LOOKUP_CVSS through Telegraph MCP, or name the Miner. The price floor is 0.01 test USDC a call.
Health and deployed commit: https://intelmesh.pawansatoshi.workers.dev/v1/health
To run your own copy: clone https://github.com/pawansatoshi/IntelMesh, then use Node 24. "node server.mjs" starts it at http://127.0.0.1:8765, and "node --test tests/miners/offline.mjs" runs the offline tests. docs/MINERS.md describes the code.
Cost: it runs on Cloudflare's free plan, which allows 100,000 requests a day across the whole account.
```

## Reproduction and test evidence

```text
Release run: https://github.com/pawansatoshi/IntelMesh/actions/runs/52498740326 (29 December 2026). All 111 live cases passed, including 5 for this service. We chose the cases ourselves.
Cases to try, with what each one shows: https://github.com/pawansatoshi/IntelMesh/tree/main/docs/services/cve
Every call we schedule is kept, good or bad: https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
Sources and licences: NIST National Vulnerability Database and its copy by Fraunhofer FKIE (US public domain), CVE Program (its terms of use). This product uses data from the NVD API but is not endorsed or certified by the NVD.
Limits: new CVEs may not have a score yet. One CVE per request. A score is not a patch order; our patch-order service ranks several CVEs. Nobody outside the project has tested the service.
```

## Short public summary

```text
Severity of one known software vulnerability, for teams that decide what to fix. It reads the US National Vulnerability Database and the CVE Program, compares them, and gives the CVSS score, version, vector, description and references. An unknown number, or text without a CVE number, gets a clear refusal, not a guess.
```

## Links to updates, demos, tutorials or evidence of independent testing (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
https://github.com/pawansatoshi/IntelMesh/actions/runs/52498740326
```
