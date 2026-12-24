# Register the Miner on Telegraph

> **Corrected files, not yet judged by Telegraph.** Use only the addresses below. See [PROGRESS.md](PROGRESS.md) for the current state.

One miner, `intelmesh`, in two steps on the Ethereum Sepolia testnet. Only free test tokens are used. The owner signs. Nothing is registered until then.

Checked on 24 December 2026 against Telegraph's pages on [registration](https://anjoman.ai/docs/miners/miner-registration), [validation](https://anjoman.ai/docs/miners/miner-validation), the [file format](https://anjoman.ai/docs/miners/yaml-config) and [addresses](https://anjoman.ai/docs/protocol/addresses-and-params).

## What you need

- A wallet on Ethereum Sepolia (chain ID 11155111) with about 0.01 test ETH, or an Anjoman account that shows "gas sponsored", which needs none.
- About 3 test USDC from the [faucet](https://anjoman.ai/dashboard/faucet). The refundable bond is 1.70 for step 1 and 0.87 more for step 2, by the published prices. Go by the amount your wallet shows.
- The same wallet for both steps. Only the wallet that registers can update the miner.

**No API key.** The files say `auth: none`. If the page shows a key field, leave it empty. Never paste a Telegraph API key, private key or recovery phrase there.

## Step 1: register the first file

1. Open the [Earn page](https://anjoman.ai/dashboard/earn) and connect the wallet.
2. Put the YAML URL from the table below in the page's **YAML URL** field. The page reads the file and works out the hash itself. It should match the hash below.
3. Run the page's validation. It should show no schema error, and every endpoint should be reached. The page tries made-up inputs, so a 400 reply is normal there. A 5xx reply, a timeout or any other error is not: stop and report it.
4. Check that the slug is `intelmesh` and that 8 question types are listed. Set the price to 0.01 USDC and use your own wallet as the fee address.
5. Sign, and keep the registration ID.

| Field, if asked | Value |
|---|---|
| YAML URL | `https://intelmesh.pawansatoshi.workers.dev/miner-v1.yaml` |
| YAML hash (SHA-256) | `0xfb29947e80d11e5135925ab71ef9ac7a4206ed58532a27913d2286aed1c492a5` |
| Minimum price | `10000` (0.01 USDC) |
| Question types | `["CVE_LOOKUP_CVSS","VULNERABILITY_TRIAGE_GENERAL","MACRO_ECONOMIC_INDICATOR_GENERAL","WEATHER_CHECK_TEMPERATURE","FX_NOW_EUR","FX_NOW_CAD","FX_NOW_SEK","CURRENCY_EXCHANGE_CONVERT"]` |

**What went wrong before.** On 24 December the portal refused the first version of this file (commit c1903ae, hash `0x6a2e5a93…5865`) because `input_schema` and `output_schema` were missing. Telegraph's [format page](https://anjoman.ai/docs/miners/yaml-config) calls both optional. All 120 of the newest registered files have them, and now ours do. Don't use the old address.

The portal then answered "Link is not publicly downloadable (HTTP 404)". For the short address, our Cloudflare request log shows why: at 05:26:35 and 05:27:31 UTC the portal asked for `/miner-v1.yamlirst.yamlfirst.yaml`. The new address had been pasted in front of pieces of the old one, and the narrow box hides the end. Empty the box before pasting, and check that it ends in `miner-v1.yaml`. We have no log for the same error on the earlier GitHub address, which gave HTTP 200 in every test of ours.

[This run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51516844405) downloaded both files without a token, and every hash matched. A published version never changes. Don't deploy while a registration is waiting: for a few seconds after a release, some requests got a 404.

**The "Build a YAML" form** doesn't avoid the download and leaves out a part we need. If it is ever wanted, the values are in [BUILDER-FALLBACK.md](BUILDER-FALLBACK.md).

**What is and isn't checked.** Telegraph's own validator needs a signed-in account, so we could not run it on the new file. We checked that a test gives the portal's three messages for the old file and none for the new one, and that every kind of field we use appears in files Telegraph accepted.

## Step 2: add the other question types

Wait until the miner is `active`: `https://devnode.telegraphprotocol.com/api/miners/<registration ID>/validation`. Loading takes about 15 minutes, and then the questions wait in a queue. On 24 December one new miner was at place 88.

Then open [My registrations](https://anjoman.ai/dashboard/registrations) with the same wallet, start an update of the miner and give it the values below. The page's own code offers updates and says the update can appear under a new registration ID, so note the ID again. The same call is `updateMiner` on the [Telegraph contract](https://sepolia.etherscan.io/address/0x72a70e949362670Bf8bceAd24eFC5b8f950aa08b#writeProxyContract).

| Field | Value |
|---|---|
| Registration ID | from step 1 |
| YAML URL | `https://intelmesh.pawansatoshi.workers.dev/miner-v3.yaml` |
| YAML hash (SHA-256) | `0xdd90cc1b8f8aac0612adc358be74beaeb813f98388fe65087fd92ed013d19f61` |
| Fee address | your wallet |
| Minimum price | `10000` |
| Question types | `["CVE_LOOKUP_CVSS","VULNERABILITY_TRIAGE_GENERAL","MACRO_ECONOMIC_INDICATOR_GENERAL","WEATHER_CHECK_TEMPERATURE","FX_NOW_EUR","FX_NOW_CAD","FX_NOW_SEK","CURRENCY_EXCHANGE_CONVERT","ACADEMIC_SEARCH_GENERAL","WEATHER_FORECAST_GENERAL","STORM_ALERT_GENERAL","CORPORATE_REGISTRY_LOOKUP_GENERAL","VENDOR_VERIFY_GENERAL","GRID_POWER_PRICE_GENERAL","MINING_HASHPRICE_VERIFY_GENERAL","TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL","WALLET_BALANCE_CHECK_GENERAL","WEATHER_FORECAST_VERIFY_GENERAL","TRAVEL_DISRUPTION_GENERAL","DNS_RECORD_LOOKUP_GENERAL"]` |

**Which file.** `miner-v3.yaml` replaces `miner-v2.yaml`. It has the same 20 question types and inputs. It also says that power prices cover Texas and Great Britain, and that airports can be named by city. Don't use `miner-v2.yaml`.

**Why not all at once.** Telegraph refuses a whole new miner if one question type fails its check. See [MINERS.md](MINERS.md#entered-and-held-back).

## Live endpoints

Base address: `https://intelmesh.pawansatoshi.workers.dev`. Each is a GET request at `/v1/<question type>`. In the [latest check](https://github.com/pawansatoshi/IntelMesh/actions/runs/51515231918), a script that shares no code with the miners read both files from GitHub, matched their hashes, and got a complete answer from every endpoint.

| Question type | Step | Example |
|---|---|---|
| CVE_LOOKUP_CVSS | 1 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=CVE-2021-44228) |
| VULNERABILITY_TRIAGE_GENERAL | 1 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/VULNERABILITY_TRIAGE_GENERAL?cve_id=CVE-2021-44228) |
| MACRO_ECONOMIC_INDICATOR_GENERAL | 1 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/MACRO_ECONOMIC_INDICATOR_GENERAL?indicator=unemployment+rate&country=India) |
| WEATHER_CHECK_TEMPERATURE | 1 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_CHECK_TEMPERATURE?location=London) |
| FX_NOW_EUR | 1 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/FX_NOW_EUR?currency=EUR) |
| FX_NOW_CAD | 1 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/FX_NOW_CAD?currency=CAD) |
| FX_NOW_SEK | 1 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/FX_NOW_SEK?currency=SEK) |
| CURRENCY_EXCHANGE_CONVERT | 1 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/CURRENCY_EXCHANGE_CONVERT?from_currency=USD&to_currency=INR&amount=250) |
| ACADEMIC_SEARCH_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/ACADEMIC_SEARCH_GENERAL?query=peer-reviewed+papers+on+perovskite+solar+cell+stability+since+2023) |
| WEATHER_FORECAST_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_GENERAL?location=Boston%2C+US&window_hours=24) |
| STORM_ALERT_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/STORM_ALERT_GENERAL?location=Miami%2C+Florida) |
| CORPORATE_REGISTRY_LOOKUP_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/CORPORATE_REGISTRY_LOOKUP_GENERAL?company=Equinor+ASA&jurisdiction=Norway) |
| VENDOR_VERIFY_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/VENDOR_VERIFY_GENERAL?vendor=Google+Ireland+Limited&vat_number=IE6388047V) |
| GRID_POWER_PRICE_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/GRID_POWER_PRICE_GENERAL?node_or_zone=SP15&interval_start=2026-12-23T18%3A00%3A00Z) |
| MINING_HASHPRICE_VERIFY_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/MINING_HASHPRICE_VERIFY_GENERAL?block_height=900000) |
| TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL?token=USDC+on+ethereum) |
| WALLET_BALANCE_CHECK_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/WALLET_BALANCE_CHECK_GENERAL?address=vitalik.eth&chain=ethereum) |
| WEATHER_FORECAST_VERIFY_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=Chicago&date=2026-12-18) |
| TRAVEL_DISRUPTION_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/TRAVEL_DISRUPTION_GENERAL?route_or_flight=JFK-LAX) |
| DNS_RECORD_LOOKUP_GENERAL | 2 | [ask](https://intelmesh.pawansatoshi.workers.dev/v1/DNS_RECORD_LOOKUP_GENERAL?name=cloudflare.com&record_type=MX) |

## If it is refused

The validation address above gives the reason for each question type. Send the reason to the project. `updateMiner` on the same ID can fix a file or drop a type.
