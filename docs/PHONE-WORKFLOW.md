# Register and submit from an Android phone

Every step the owner takes, in order. Chrome on the phone is enough. A computer or browser extension is not needed. All money here is free test USDC on Ethereum Sepolia.

Written 24 December 2026. Nothing is registered or submitted yet. The deadline is 2 January 2027, 5:29 AM India time.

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

## Step 2: register the Miner

1. Open the [Earn page](https://anjoman.ai/dashboard/earn).
2. Empty the **YAML URL** box completely, then paste `https://intelmesh.pawansatoshi.workers.dev/miner-v1.yaml`. Check that the box ends in `miner-v1.yaml`.
3. Run the page's check. A 400 reply is normal. If it shows a schema error, a timeout or a 5xx reply, stop and send a screenshot.
4. Check that the name is `intelmesh` and that 8 question types are listed. Set the price to 0.01 USDC and leave any API key box empty.
5. Confirm, and send us the registration ID.

If the account shows "gas sponsored", you need no test ETH. Details are in [REGISTRATION.md](REGISTRATION.md).

## Step 3: add the other question types

**Wait until we say the Miner is active and the second file is cleared.** One input in that file is still being checked. Then open [My registrations](https://anjoman.ai/dashboard/registrations), choose to update the Miner, and use `https://intelmesh.pawansatoshi.workers.dev/miner-v2.yaml`. Confirm, and send us the registration ID, because it can change.

## Step 4: register the adapter

**Not ready yet.** We still need a free public server for the adapter. It must stay up while Telegraph checks it, which Telegraph estimates at about 3.5 hours.

When the server runs, you register on the [evaluation page](https://anjoman.ai/dashboard/eval) with your normal sign-in. Its form asks for the adapter file's address, the question type and the server's address. We will put the exact values here. The $0.10 bond comes from the "Account wallet" shown on the page. Gas is sponsored for email accounts. We read this in the page's public code and have not tried it.

If no free server is found, this track is not entered.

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
| Evaluator adapters | Step 4 is done and Telegraph has accepted the adapter |

## Contract security

There is no entry and nothing to do. Two reviews found no new vulnerability. If that changes, the report goes privately to Telegraph through GitHub.

## Dates to aim for (India time)

| By | Done |
|---|---|
| 25 December | Steps 1 and 2 |
| 27 December | Step 3, and step 4 if it is possible |
| 30 December | All entries submitted and seen in My submissions |
| 2 January, 5:29 AM | Official deadline. Leave it as a reserve |
