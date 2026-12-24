# Register the Miner on Telegraph

One miner, `intelmesh`, in two steps on the Ethereum Sepolia testnet. Only free test tokens are used. The owner signs. Nothing is registered until then.

Checked on 24 December 2026 against Telegraph's pages on [registration](https://anjoman.ai/docs/miners/miner-registration), [validation](https://anjoman.ai/docs/miners/miner-validation), the [file format](https://anjoman.ai/docs/miners/yaml-config) and [addresses](https://anjoman.ai/docs/protocol/addresses-and-params).

## What you need

- A wallet on Ethereum Sepolia (chain ID 11155111) with about 0.01 test ETH.
- About 3 test USDC from the [faucet](https://anjoman.ai/dashboard/faucet). The refundable bond is 1.70 for step 1 and 0.87 more for step 2, by the published prices. Go by the amount your wallet shows.
- The same wallet for both steps. Only the wallet that registers can update the miner.

**No API key.** The files say `auth: none`. If the page shows a key field, leave it empty. Never paste a Telegraph API key, private key or recovery phrase there.

## Step 1: register the first file

1. Open the [first file]({FIRST_URL}) and copy all of its text.
2. Open the [Earn page](https://anjoman.ai/dashboard/earn), connect the wallet and paste the text.
3. Run the page's test. Every endpoint should be reached. The page tries made-up inputs, so a 400 reply is normal there. A 5xx reply or a timeout is not: stop and report it.
4. Check that the slug is `intelmesh` and that 8 question types are listed. Set the price to 0.01 USDC and use your own wallet as the fee address.
5. Sign, and keep the registration ID.

| Field, if asked | Value |
|---|---|
| YAML URL | `{FIRST_URL}` |
| YAML hash (SHA-256) | `0x6a2e5a9360e11fce2ce7667d1dc4a812ff7bd25d0453d75a56e3a15e06345865` |
| Minimum price | `10000` (0.01 USDC) |
| Question types | `["CVE_LOOKUP_CVSS","VULNERABILITY_TRIAGE_GENERAL","MACRO_ECONOMIC_INDICATOR_GENERAL","WEATHER_CHECK_TEMPERATURE","FX_NOW_EUR","FX_NOW_CAD","FX_NOW_SEK","CURRENCY_EXCHANGE_CONVERT"]` |

The Earn page stores its own copy of the file and calculates its own hash. If it changes no byte, the hash is the one above.

## Step 2: add the other question types

Wait until the miner is `active`: `https://devnode.telegraphprotocol.com/api/miners/<registration ID>/validation`. Loading takes about 15 minutes, and then the questions wait in a queue. On 24 December one new miner was at place 88.

Then call `updateMiner` from the same wallet on the [Telegraph contract](https://sepolia.etherscan.io/address/0x72a70e949362670Bf8bceAd24eFC5b8f950aa08b#writeProxyContract), after approving 0.87 test USDC for that contract on the [test USDC contract](https://sepolia.etherscan.io/address/0xcc194e1a843B658526D0D5C431f670028582Ae17#writeContract).

| Field | Value |
|---|---|
| Registration ID | from step 1 |
| YAML URL | `{ALL_URL}` |
| YAML hash (SHA-256) | `0x7e1e6e223085e0f29913f83c15882b74414f792117a433e3b4c22138af880e9c` |
| Fee address | your wallet |
| Minimum price | `10000` |
| Question types | `["CVE_LOOKUP_CVSS","VULNERABILITY_TRIAGE_GENERAL","MACRO_ECONOMIC_INDICATOR_GENERAL","WEATHER_CHECK_TEMPERATURE","FX_NOW_EUR","FX_NOW_CAD","FX_NOW_SEK","CURRENCY_EXCHANGE_CONVERT","ACADEMIC_SEARCH_GENERAL","WEATHER_FORECAST_GENERAL","STORM_ALERT_GENERAL","CORPORATE_REGISTRY_LOOKUP_GENERAL","VENDOR_VERIFY_GENERAL","GRID_POWER_PRICE_GENERAL","MINING_HASHPRICE_VERIFY_GENERAL","TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL","WALLET_BALANCE_CHECK_GENERAL","WEATHER_FORECAST_VERIFY_GENERAL","TRAVEL_DISRUPTION_GENERAL","DNS_RECORD_LOOKUP_GENERAL"]` |

**Why not all at once.** Telegraph refuses a whole new miner if one question type fails its check. See [MINERS.md](MINERS.md#entered-and-held-back).

## Live endpoints

Base address: `https://intelmesh.pawansatoshi.workers.dev`. Each is a GET request at `/v1/<question type>`. In the [latest check]({RUN}), a script that shares no code with the miners read both files from the addresses above, matched their hashes, and got a complete answer from every endpoint.

| Question type | Step | Example |
|---|---|---|
{TABLE}

## If it is refused

The validation address above gives the reason for each question type. Send the reason to the project. `updateMiner` on the same ID can fix a file or drop a type.
