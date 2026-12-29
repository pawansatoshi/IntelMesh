# Real requests to our own Miners

On 2026-12-29 we asked each of our two active Miners one question through the Telegraph MCP server, by name. Both answered. This is our own use, not outside demand.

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
