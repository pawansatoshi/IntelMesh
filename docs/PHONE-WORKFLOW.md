# Register and submit from an Android phone

Every step the owner takes, in order. Chrome on the phone is enough. A computer or browser extension is not needed. All money here is free test USDC on Ethereum Sepolia.

Updated December 26, 2026: owner reports registration #7152 with 6/8 passed. Current official status must be verified in the portal. No final entry has been verified. The deadline is 2 January 2027, 5:29 AM India time.

| Step | What you do | Test USDC | What you confirm |
|---|---|---:|---|
| 1 | Claim test USDC | 0 | Nothing |
| 2 | Register the Miner, 8 question types | about 1.70 | One registration |
| 3 | Add the other 12 question types | about 0.87 | One update |
| 4 | Register the academic search adapter | 0.10 | One registration |
| 5 | Submit the evaluation material entry | 0 | One entry |
| 6 | Submit the Miner entry | 0 | One entry |
| 7 | Submit the adapter entry | 0 | One entry |

The total is about 2.67 test USDC. The amounts are refundable bonds, worked out from Telegraph's published prices, so go by what the page shows. Have 3 test USDC ready.

**Before you start:** use the same Anjoman account for everything. An entry can only be sent by the account that registered the Miner or uploaded the pairs. Never type a private key, recovery phrase or API key into a page or a chat.

## Step 1: test USDC

Open the [faucet](https://anjoman.ai/dashboard/faucet), sign in and claim. It allows one claim per account every 24 hours. The page shows the amount only after sign-in. The coins should go to the "Account wallet" that the page fills in, because the bonds are paid from it.

## Step 2: register the Miner (historical; already reported complete for #7152)

1. Open the [Earn page](https://anjoman.ai/dashboard/earn).
2. Empty the **YAML URL** box completely, then paste `https://intelmesh.pawansatoshi.workers.dev/miner-v1.yaml`. Check that the box ends in `miner-v1.yaml`.
3. Run the page's check. A 400 reply is normal. If it shows a schema error, a timeout or a 5xx reply, stop and send a screenshot.
4. Check that the name is `intelmesh` and that 8 question types are listed. Set the price to 0.01 USDC and leave any API key box empty.
5. Confirm, and send us the registration ID.

If the account shows "gas sponsored", you need no test ETH. Details are in [REGISTRATION.md](REGISTRATION.md).

## Step 3: add the other question types

**December 26 Discord confirmation:** Ahmed Ali says miner updates are separate from evaluations, so no need to wait for activation. First confirm the v3 manifest hash and portal validation, then update registration #7152 in place; do not create or deregister a miner. The 23-intent target is a stretch; do not delay the existing 20. Then open [My registrations](https://anjoman.ai/dashboard/registrations), choose to update the Miner, and use `https://intelmesh.pawansatoshi.workers.dev/miner-v3.yaml`. Don't use `miner-v2.yaml`, which it replaces. If the page shows a hash, it should be `0xdd90cc1b8f8aac0612adc358be74beaeb813f98388fe65087fd92ed013d19f61`. Before confirming, check the existing registration, slug, 20 intents, testnet and displayed bond. Send a screenshot before signing if the validator reports an error or asks for a new registration. After signing, record the ID and per-intent states, including previous six passes.

## Step 4: register the adapter

**Start this independently now; it does not wait for the Miner.** First wait for our message that the server works and that every value below has been checked. The step doesn't need the Miner to be active. The server is a free GitHub codespace, and nobody has started it yet, so stop and send a screenshot if something looks different. The details are in [SERVER.md](evaluators/SERVER.md).

Telegraph's queue is long. Its guide says up to about 3.5 hours, but recent decisions took about two days, and an adapter registered on 25 December may be decided around 30 December or still be pending at the deadline. So once it is cleared, register early in the day.

1. In [GitHub's codespaces settings](https://github.com/settings/codespaces), set the default idle timeout to 240 minutes. Do this before you create the codespace.
2. Open [a new codespace](https://codespaces.new/pawansatoshi/IntelMesh/tree/feat/science-workbench?devcontainer_path=.devcontainer%2Fadapter%2Fdevcontainer.json), signed in to GitHub, and choose the 2-core machine. The setup takes about 10 minutes.
3. Wait until the terminal prints `READY. Register with this server address`. **If it prints `NOT READY`, don't register. Send a screenshot.** If it says that port 8080 is not public, open the Ports tab, press and hold 8080, and choose Port Visibility, then Public.
4. Open Anjoman's [evaluation page](https://anjoman.ai/dashboard/eval) and register an adapter with these values:
   - Question type: `ACADEMIC_SEARCH`
   - Adapter file: `https://raw.githubusercontent.com/pawansatoshi/IntelMesh/6e19cb32ebe782e140ef2ef4e42263c1fed47916/packages/evaluators/adapters/ACADEMIC_SEARCH/ACADEMIC_SEARCH.safetensors`
   - Server address: `https://intelmesh.pawansatoshi.workers.dev/adapter/runnable`
   - File hash, only if the page asks or shows one: `0x6a2be4dadba8e0afd271e4eb695bba5e4d3e266cb52eb50db980f29102583b07`
5. Confirm, and send us the registration ID.
6. Keep the same codespace publicly reachable during the validation window as the official guide requires. Check free quota and restart if the platform stops it. Do not rely on an untested stop/restart strategy or exceed a zero-dollar budget. Confirm the portal's actual queue and retry behavior with support if keeping it up is not feasible.

GitHub gives free accounts 120 core-hours of codespaces a month. Without a payment method on the account, it stops at the limit and cannot charge. If a payment method is on file, first set the codespaces budget to $0 at [github.com/settings/billing/budgets](https://github.com/settings/billing/budgets), with usage stopped at the limit.

**Stop without confirming, and send a screenshot, if:**

- the form has no field for the server address. Telegraph's [guide](https://anjoman.ai/docs/scoring/build-a-scoring-module) says the form doesn't ask for it, while the site's current code has the field. Without that address the adapter would be refused.
- the network shown isn't Ethereum Sepolia, the amount isn't 0.10 test USDC, or anything asks for real money or a card.

**What it costs.** Nothing real. Telegraph's [parameters page](https://anjoman.ai/docs/protocol/addresses-and-params) sets the bond at $0.10 in test USDC on Ethereum Sepolia. It comes back in full if you deregister, and is never taken as a penalty. It is paid from the "Account wallet" shown on the page. Gas is sponsored for email accounts, as far as the site's code shows.

Telegraph can still refuse the adapter after its own test. Then this track is not entered. Don't deregister the adapter to get the bond back before the judging ends, because the entry depends on the registration.

## Steps 5 to 7: submit the entries

We finish each text first and tell you when it is complete. Never submit a text that still contains `[[ ]]`.

1. Open the [submission page](https://anjoman.ai/dashboard/submit) and sign in.
2. Choose the track and the registered item.
3. Paste the answers from [FORM-TEXT.md](FORM-TEXT.md). Type your name, email and Discord username yourself.
4. Read it once, then submit.
5. Open My submissions and send us a screenshot of the entry.

No wallet signature is needed here. We can't send the entry for you: Telegraph's [submission API](https://anjoman.ai/docs/using/hackathon-submission-api) needs a signed message, and an email account's wallet works only inside Anjoman's website.

| Entry | Can be submitted when |
|---|---|
| Evaluation material | Telegraph has checked enough pairs, and the counts are filled in |
| Miners | The Miner is active, and one Telegraph request has been answered by it |
| Evaluator adapters | Step 4 is done. If Telegraph has not decided by 30 December, submit it as pending |

**A pending adapter.** The live [official rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules), read on 24 December, say: "Material and adapter work can qualify before canonical activation if reviewers can independently establish compatibility and value." The [submission guide](https://anjoman.ai/docs/using/hackathon-submission-api) asks for a registered adapter and names no required status. So registering while undecided breaks no rule we found, but nothing promises that a pending adapter will qualify. Submit it before the deadline either way.

## Contract security

There is no entry and nothing to do. Two reviews found no new vulnerability. If that changes, the report goes privately to Telegraph through GitHub.

## Dates to aim for (India time; December 26 revision)

| By | Done |
|---|---|
| 26 December | Verify existing #7152, clear the 20-intent update and start adapter server independently |
| 27 December | Step 3 |
| 30 December | All entries submitted and seen in My submissions |
| 2 January, 5:29 AM | Official deadline. Leave it as a reserve |
