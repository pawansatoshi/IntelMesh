# Real requests to our own Miners

We ask each of our active Miners one question through the Telegraph MCP server, by name. All four asked so far answered. This is our own use, not outside demand.

## 29 December 2026, 12:09 UTC

| | intelmesh-certificate (7667) | intelmesh-cve (7665) |
| --- | --- | --- |
| Purpose | Whether a payment service can be trusted before connecting a shop to it | Severity of a firewall flaw, to set its place in a patch plan |
| Request | host api.stripe.com | CVE-2024-3400 |
| Answer | certificate valid: true | CVSS score 10 |
| Asked (UTC) | 12:09:48, 6.5 s | 12:09:57, 17.9 s |
| Cost | $0.01 test USDC | $0.01 test USDC |
| Receipt | `0x5828565effbb829b8f15f9fa2fa600770feb0b3e562432715f7952231bc47628` | `0xa70365f8141956a70f7cd7af64aa04d04a4452c02df12689fde897e1f7bc56ee` |
| Signal | `0x50623643b3149336dbc43c86bd9fd345104f46a4734f308f0d4fd703296a895c` | `0x4dedb121d446839bb91a960766037ed67546fac73e2f51b30930556857d2fbf2` |
| Checked against | A direct TLS connection from the test runner: valid and trusted | US National Vulnerability Database, read directly: 10. Our service reads the same publisher, so this proves delivery, not the figure |
| Rank when asked | none yet | none yet |

- [Run](https://github.com/pawansatoshi/IntelMesh/actions/runs/52517429715), commit `3573119`, epoch 302, same network and client as below. The account went from $9.82 to $9.80.
- Telegraph's mission catalogue does not list either question type.
- For the CVE, Telegraph passed on only the score, the one field it declares. Our own address also returns severity, description, date and references.
- Everything returned: [our-miners-live-2026-12-29-1209.json](our-miners-live-2026-12-29-1209.json).

## 29 December 2026, 01:12 UTC

| | intelmesh-macro (7337) | intelmesh-weather-verify (7329) |
| --- | --- | --- |
| Mission | Institutional Markets | Commodities |
| Purpose | Labour market input for a country risk review | Recorded weather at a grain trading hub, to check an earlier forecast |
| Request | unemployment rate, Germany, 2024 | Chicago, 2026-12-25 |
| Answer | 3.4% | high 2.8 °C, low -6.7 °C, 0.1 mm, dry |
| Asked (UTC) | 01:12:31, 6.8 s | 01:12:41, 4.6 s |
| Cost | $0.01 test USDC | $0.01 test USDC |
| Receipt | `0x223e937baa5cf698bced0420e525069b605371bcad4c1832761eaca0a7316cf8` | `0x3b0577fc1b912a7c61de8d45f860cf7641a20583dbd0ad6e5a8608e4f30b2867` |
| Signal | `0x385140ed0a0bf1d1b13743b36b24c4e878cfbe1645465a47326ae42d44570b74` | `0x8ec21bcd6f9b279cb5bf3c2d2a866eb98f4fdc0cf1208cf7c850a532ad8c9457` |
| Checked against | World Bank, read directly: 3.4%. Our service reads the same publisher, so this proves delivery, not the figure | Iowa Environmental Mesonet, O'Hare: high 2.8 °C, low -7.2 °C, no measurable rain. Within 0.6 °C |
| Rank when asked | 6th, score 0.50 | 20th, score 0.4867 |

- [Run](https://github.com/pawansatoshi/IntelMesh/actions/runs/52423145771), commit `bcafe17`, Telegraph testnet (Ethereum Sepolia), epoch 299, `@telegraphprotocol/telegraph-protocol-mcp` 2.4.4, server protocol 2025-06-18.
- The account went from $5.84 to $5.82. Both answers match what our address returns when asked directly.
- Telegraph's weather question has no field for the forecast itself, so this answer gives the recorded weather and no verdict. The buyer compares it with their forecast.
- The run could not reach the Iowa source ("fetch failed"). It was read by hand afterwards.
- Everything returned: [our-miners-live-2026-12-29.json](our-miners-live-2026-12-29.json). To repeat: `node live.mjs ours out.json` in `packages/telegraph`, with `TELEGRAPH_API_KEY` set.
