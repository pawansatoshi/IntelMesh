# Entry for Miner #7667

Open the [entry form](https://anjoman.ai/dashboard/submit), find **Miners / Providers** and tick registration 7667 (`intelmesh-certificate`). Copy each box with its copy button. The headings are in the same order as the form. After you submit, open My submissions and send us a screenshot. The entry can be edited there until the deadline.

## Project name

```text
IntelMesh certificate: is this website certificate valid?
```

## GitHub repository

```text
https://github.com/pawansatoshi/IntelMesh/tree/main/docs/services/certificate
```

## Working links and reviewer access

```text
https://intelmesh.pawansatoshi.workers.dev/v1/SSL_VERIFICATION_CERT?host=github.com
```

## Demo (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/services/certificate/README.md
```

## Missions

Tick: Consumer Automation.

## Contribution inventory

```text
One Miner, 1 Miner-Intent pair.
Miner: registration 7667, slug intelmesh-certificate, Ethereum Sepolia.
Intent: SSL_VERIFICATION_CERT.
Quality: Telegraph's validation graded 1 question and it passed. Active since 29 December 2026, 10:11 UTC. That is a very small sample. The Miner had no network rank yet at 12:09 UTC that day.
Availability: The service has been live since 29 December 2026, so our scheduled record does not cover it yet. All 9 of its cases were answered as expected in the release run linked below. These are our tests, not use by others.
Serving: public address, no key, price floor 0.01 test USDC.
Version: commit 9e900286fa13bdf8125d951401654126acec17e4 (release of 29 December 2026). The health link shows the current commit, and every release run is listed at https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml.
Missions: Telegraph's mission list does not name this Intent. We ticked Consumer Automation because the form asks for a mission and the service can support it: automated uptime and link checks need to know when a certificate fails.
```

## Consumption claims (optional)

```text
Own use only: the project asked this Miner through Telegraph as listed under MCP usage evidence. We claim no independent users.
29 December 2026, 12:09:48 UTC, receipt 0x5828565effbb829b8f15f9fa2fa600770feb0b3e562432715f7952231bc47628, 0.01 test USDC.
```

## MCP usage evidence

```text
Purpose: whether a payment service can be trusted before connecting a shop to it (Consumer Automation).
Request, 29 December 2026, 12:09:48 UTC, to Miner 7667: intent SSL_VERIFICATION_CERT, host api.stripe.com.
Result: certificate_valid true. The service's own reply adds the issuer, the trusted root and the end date, 19 May 2027.
Receipt: 0x5828565effbb829b8f15f9fa2fa600770feb0b3e562432715f7952231bc47628
Epoch 302. Cost: 0.01 test USDC. Run and raw answer: https://github.com/pawansatoshi/IntelMesh/actions/runs/52517429715
Check: a direct TLS connection from the test runner also found the certificate valid and trusted. A valid certificate shows control of the address, not that a company is honest.

Client: @telegraphprotocol/telegraph-protocol-mcp 2.4.4. Network: Telegraph testnet on Ethereum Sepolia. This is our own use. We chose the Miner by name, so it is not ranked routing.
```

## How to run it

```text
No key or account is needed. Send a GET request:
https://intelmesh.pawansatoshi.workers.dev/v1/SSL_VERIFICATION_CERT?host=github.com
Inputs: host (the public host name of a website), required.
You get yes or no, the reasons, issuer, names covered, dates, days left, the trusted root, and whether an ordinary HTTPS connection agrees.
Through Telegraph: network is the testnet on Ethereum Sepolia. Ask with intent SSL_VERIFICATION_CERT through Telegraph MCP, or name the Miner. The price floor is 0.01 test USDC a call.
Health and deployed commit: https://intelmesh.pawansatoshi.workers.dev/v1/health
To run your own copy: clone https://github.com/pawansatoshi/IntelMesh, then use Node 24. "node server.mjs" starts it at http://127.0.0.1:8765, and "node --test tests/miners/offline.mjs" runs the offline tests. docs/MINERS.md describes the code.
Cost: it runs on Cloudflare's free plan, which allows 100,000 requests a day across the whole account.
```

## Reproduction and test evidence

```text
Release run: https://github.com/pawansatoshi/IntelMesh/actions/runs/52498740326 (29 December 2026). All 111 live cases passed, including 9 for this service. We chose the cases ourselves.
Cases to try, with what each one shows: https://github.com/pawansatoshi/IntelMesh/tree/main/docs/services/certificate
Every call we schedule is kept, good or bad: https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
Sources and licences: the website's own server, and Mozilla's list of trusted authorities (MPL 2.0).
Limits: revocation is not checked, so a revoked certificate is reported as valid, with that note. Port 443 only. For sites on Cloudflare's network the reply is yes or no without issuer or expiry date. A site that can't be reached gets a 503. On 29 December 2026 it agreed with Python's TLS library on all 15 websites that both could judge. Nobody outside the project has tested the service.
```

## Short public summary

```text
Tells you whether a website has a valid TLS certificate, and why not: expired, wrong name, self-signed or not from a trusted authority. It reads the certificate from the site itself and follows it to a root that Mozilla trusts. Useful for uptime checks and renewals. A valid certificate does not mean that a site is honest.
```

## Links to updates, demos, tutorials or evidence of independent testing (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
https://github.com/pawansatoshi/IntelMesh/actions/runs/52498740326
```
