# What can run without the owner on Telegraph and Anjoman

Checked on 24 December 2026 with the project's existing Anjoman API key, using free calls that read or check. Nothing was registered, uploaded, submitted, signed or paid.

**In short:** reading, checking, preparing and paid test questions run without the owner. Registering, uploading and submitting need the owner's sign-in. The project's account is an email account, so these are buttons on the Anjoman website. No wallet app and no signature prompt is involved, and an Android browser is enough by the website's own code. We have not pressed those buttons ourselves.

## By operation

| Operation | Runs without the owner? | What it accepts | Evidence |
|---|---|---|---|
| Find question types, Miners, rankings, epochs, adapters and demand | Yes, no key | Public reads | Live replies 200 from the node's `/leaderboard/miners`, `/api/epochs`, `/api/miners`, `/api/wasm`, `/engine/v1/intents` and Anjoman's `/api/demand` |
| Ask questions through Telegraph (test USDC) | Yes, within the approved limit | API key | [Paid run](PAID-RUN.md), [key documentation](https://anjoman.ai/docs/using/api-keys) |
| Account balance and spending | Yes | API key | 200 for `/engine/escrow/balance` and `/agent/payment-methods` ([run][a]) |
| Track accepted, held and rejected evaluation material | Yes, no key | Public reads by contributor address | [Documentation](https://anjoman.ai/docs/scoring/contribute-evaluation-data), used by `packages/evaluation-material/pool_status.py` |
| Upload evaluation material, or corrected rows | No. Files are prepared and checked for the owner | A signature over each file. For an email account, Anjoman's server signs after sign-in | Node: 401 `signature_required`, with and without the key ([run][a]) |
| Check a Miner file before registering | No | Sign-in | 403 with the key, 401 without. The public validator answers 405, and [its page](https://anjoman.ai/docs/miners/validation-api) says so ([run][a]) |
| Register or update a Miner | No | Sign-in for an email account, or a transaction from the owner's wallet | Website code: email accounts use `POST /registrations/miner` ([run][b]) |
| Follow a Miner's validation after registration | Yes, no key | Public read | 200 for `/api/miners/<id>/validation` |
| Register an evaluator adapter | No | Same as a Miner | Website code: `POST /registrations/wasm`, which includes the runnable server address ([run][b]) |
| Claim faucet test USDC | No | Sign-in | [Addresses page](https://anjoman.ai/docs/protocol/addresses-and-params) |
| Submit, edit or withdraw a Part 2 entry | No. Text is prepared for the owner | Sign-in, or a message signed by the wallet that registered the item | 403 with the key ([run][a]), [submission API](https://anjoman.ai/docs/using/hackathon-submission-api) |

For every refused call, the reply with the key was: `This endpoint cannot be called with an API key. Sign in to use it.` Telegraph's documentation lists the ten calls a key may make, and none of them registers, uploads or submits.

## Who signs

- **The account type is `email`**, read live with the key ([run][c]).
- **Miners and adapters** are registered from the "Account wallet" on the website, with gas sponsored. That wallet must hold the test USDC for the bond. The faucet page fills in this address by default.
- **Evaluation files** are signed by a second address that Anjoman holds for the account. Its signing call accepts only the question type, the file hash and a one-time number, not free text.
- **Any other message:** we found no function on the website that signs text of our choosing or exports the key. So this account can't use the signed submission API. Its page also says that the receiving account must have signed in with a wallet at least once. The website form needs no signature.

## Can signing be approved in advance?

- **For this account: no.** We found no such setting on the website or in the documentation.
- **For a wallet the owner controls: partly.** The contract accepts a signed registration or update that someone else sends before a deadline (`registerMinerFor`, `updateMinerFor`, `registerWasmFor`). Each signature covers one exact request.
- **With a separate wallet for scripts: supported by Telegraph, but not usable for this account as far as we can show.** The [submission API][d] "lets each wallet submit its own items to one Anjoman account", so script wallets do not need accounts of their own. The receiving account "must have signed in to anjoman.ai with a wallet at least once", and this project's is an email account. Whether the wallet built into an email account counts is unclear. Uploaded rows are credited to the wallet that signed them. Nothing of the kind has been set up.
- **Linking an outside wallet to an email account, or naming a delegate to sign for it: not found.** Neither the documentation nor the website's sign-in and account code has such a function ([run][e]). Wallet sign-in is a separate route.

An earlier version of this page said a script wallet would split the project over two accounts. The submission API page shows that is not so.

## What this does not show

The website's behaviour after sign-in was read from its public code, not tried. The code can change. Telegraph's server may add checks that the code does not show.

`packages/telegraph/audit.mjs` repeats these checks when a commit message contains `[telegraph-audit]`.

[a]: https://github.com/pawansatoshi/IntelMesh/actions/runs/51520889066
[b]: https://github.com/pawansatoshi/IntelMesh/actions/runs/51551213133
[d]: https://anjoman.ai/docs/using/hackathon-submission-api
[e]: https://github.com/pawansatoshi/IntelMesh/actions/runs/51603886013
[c]: https://github.com/pawansatoshi/IntelMesh/actions/runs/51551807413
