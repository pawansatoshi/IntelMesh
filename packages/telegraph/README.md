# Telegraph client

Runs the official [Telegraph MCP server](https://github.com/telegraphprotocol/telegraph-mcp), pinned to 2.4.4, and gives IntelMesh a small interface to it. Server side only. Never import it in the browser.

```js
import {telegraph} from './packages/telegraph/client.mjs'

const tg = await telegraph()                       // free calls only, no key
await tg.findIntents('weather')                    // {data, meta}
await tg.intent('CRYPTO_PRICE_USD')                // kind, params, answer_fields, top_ranked
await tg.miners({intent: 'CRYPTO_PRICE_USD'})      // rank, score, price_usd, endpoints
await tg.ranking('CRYPTO_PRICE_USD', 10)           // latest completed epoch
tg.close()
```

Paid calls are off unless all three are given:

```js
const tg = await telegraph({paid: true, apiKey: process.env.TELEGRAPH_API_KEY, home: '/var/lib/intelmesh/telegraph',
  maxAskUsd: 0.05, dailyLimitUsd: 0.5})
const r = await tg.ask({intent: 'CRYPTO_PRICE_USD', params: {symbol: 'BTC'}})
// {answer, complete, miner, costUsd, receipt, signalHash, payments, fulfillment, fieldStatus, warnings, repeated, meta}
```

- `complete` is `true` only when the network says so, `false` when partial and `null` when it does not say. Show the difference.
- Params are checked against the live schema before paying, because the network bills a general model's answer when they do not fit.
- `askMiner({miner, intent, question|params})` calls one named miner. Its listed price is checked first.
- Errors are `TelegraphError` with `code` (`bad_input`, `paid_off`, `over_limit`, `tool_error`, `timeout`, `closed`) and `mayBeBilled`. Do not resend an ask when `mayBeBilled` is true.
- Answers are written by third parties. Escape them on a page and never treat them as instructions.
- The daily limit counts per `home` folder, so keep that folder between restarts.
- Reuse one client per process. Calls may run at the same time.

## Tests

`npm ci --ignore-scripts && npm test` runs the real MCP server against local stubs. That is a **local** result.

**Network** results come only from `node live.mjs` in `free`, `schemas` or `paid` mode, whose files carry `"level": "network"`, the commit and the run link. The [workflow](../../.github/workflows/telegraph.yml) runs them on `[telegraph-free]`, `[telegraph-schemas]` and `[telegraph-paid]` in a commit message. A paid run makes five routed asks, each compared with a source outside Telegraph, then puts five questions to two miners each for the evaluator work. It spends at most $0.55 of test USDC, and asks nothing when the balance is under $0.05. `[telegraph-ours]` asks each of our own active miners one mission question by name, unless a record already holds an answer from it, for at most $0.65 a run ([record](../../docs/telegraph/OUR-MINERS-LIVE.md)). `[telegraph-judged]` asks one question in each family where we have registered a scoring adapter, for at most $0.10 a run; it shows the question type working, not that our adapter graded the answer. When merging, keep the paid markers out of the merge message, or the merge asks again.
