# Entry for Miner #7329

Open the [entry form](https://anjoman.ai/dashboard/submit), find **Miners / Providers** and tick registration 7329 (`intelmesh-weather-verify`). Copy each box with its copy button. The headings are in the same order as the form. After you submit, open My submissions and send us a screenshot. The entry can be edited there until the deadline.

## Project name

```text
IntelMesh weather check: did the forecast hold?
```

## GitHub repository

```text
https://github.com/pawansatoshi/IntelMesh/tree/main/docs/services/weather-verify
```

## Working links and reviewer access

```text
https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=Mumbai&date=2005-07-26&forecast_precipitation_mm=0
```

## Demo (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/entries/demo-weather-verify.md
```

## Missions

Tick: Resources & Agriculture, Commodities.

## Contribution inventory

```text
One Miner, one Miner-Intent pair.
Miner: registration 7329, slug intelmesh-weather-verify, Ethereum Sepolia.
Intent: WEATHER_FORECAST_VERIFY_GENERAL.
Quality: Telegraph's validation asked 4 questions. All 4 were answered and 3 passed; 3 were needed. Approved 27 December 2026, 04:51 UTC. Network ranking score: 0 in the readings from 27 and 28 December, then 0.487 (place 20) on 29 December.
Availability: 19 of 19 of our own recorded calls were answered from 24 to 29 December, 18 of them started by the schedule, median 0.5 seconds, 95 of 100 within 8.8 seconds. These are our tests, not use by others.
Serving: public address, no key, price floor 0.01 test USDC.
Version: commit 213454f39ef901ff3a09173a1d46f9b245ae832a (release of 29 December 2026). Later releases change other services at the same address. The health link shows the current commit, and every release run is listed at https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml.
```

## Consumption claims (optional)

```text
Own use only: the project asked this Miner through Telegraph as listed under MCP usage evidence. We claim no independent users.
29 December 2026, receipt 0x3b0577fc1b912a7c61de8d45f860cf7641a20583dbd0ad6e5a8608e4f30b2867, 0.01 test USDC.
```

## MCP usage evidence

```text
Purpose: the recorded weather at a grain trading hub, to check an earlier forecast (Commodities).
Request, 29 December 2026, 01:12:41 UTC, to Miner 7329, intent WEATHER_FORECAST_VERIFY_GENERAL: Chicago, 25 December 2026.
Result: high 2.8 °C, low -6.7 °C, 0.1 mm, dry.
Receipt: 0x3b0577fc1b912a7c61de8d45f860cf7641a20583dbd0ad6e5a8608e4f30b2867
Client: @telegraphprotocol/telegraph-protocol-mcp 2.4.4. Network: Telegraph testnet on Ethereum Sepolia, epoch 299. Cost: 0.01 test USDC, paid from escrow.
Run and raw answer: https://github.com/pawansatoshi/IntelMesh/actions/runs/52423145771
Check: Iowa Environmental Mesonet lists 2.8 and -7.2 °C at O'Hare, with no measurable rain. We read that by hand.
Limit: Telegraph's version of this question has no field for the forecast. Through Telegraph the Miner returns the weather record and no verdict. The verdict works at the direct address.
This is our own use. We chose the Miner by name, so it is not ranked routing.
```

## How to run it

```text
No key or account is needed. Send a GET request:
https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?location=Mumbai&date=2005-07-26&forecast_precipitation_mm=0
Inputs: location (city or latitude,longitude) and date (a past day), both required. Optional: forecast_temp_max_c, forecast_temp_min_c and forecast_precipitation_mm. Send the forecast to get a verdict.
The reply has the observed high, low and rainfall, whether each forecast value held, the rule used, and every source with its licence, time and content hash.
Through Telegraph: network is the testnet on Ethereum Sepolia. Ask with intent WEATHER_FORECAST_VERIFY_GENERAL through Telegraph MCP, or name the Miner. The price floor is 0.01 test USDC a call.
Health and deployed commit: https://intelmesh.pawansatoshi.workers.dev/v1/health
To run your own copy: clone https://github.com/pawansatoshi/IntelMesh, then use Node 24. "node server.mjs" starts it at http://127.0.0.1:8765, and "node --test tests/miners/offline.mjs" runs the offline tests. docs/MINERS.md describes the code.
Cost: it runs on Cloudflare's free plan, which allows 100,000 requests a day across the whole account.
```

## Reproduction and test evidence

```text
Release run: https://github.com/pawansatoshi/IntelMesh/actions/runs/52425461645 (29 December 2026). All 94 live cases passed, including 4 for this service. We chose the cases ourselves. The next release, d2ac49f, passed 92 of 94, so its run is marked failed: https://github.com/pawansatoshi/IntelMesh/actions/runs/52461592070. The two misses were in other services (wallet balance and paper search). All 4 cases for this service passed.
Working cases: Lisbon, 21 December 2026, with a forecast high of 45 °C (a wrong forecast). Chicago, 25 December 2026. Mumbai, 26 July 2005, with a forecast of no rain (the day of the great flood).
Failure case: London on a day that is not over yet returns a 400 that says so.
Every call we schedule is kept, good or bad: https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
Sources and licences: NOAA Aviation Weather Center and US National Weather Service (US public domain), NASA POWER (CC BY 4.0), GeoNames (CC BY 4.0).
How a verdict is made: temperatures hold within 2 °C. Rainfall holds if both are under 1 mm, or within 5 mm or half of the observed amount.
Limits: a forecast can be sent only at the direct address, not through Telegraph. Station readings go back about two weeks. Older days use NASA's analysis only, and its cell is about 50 km wide. The answer can change slightly with the station archive that replies first. On 29 December, for Chicago on 25 December, the main archive gave 2.8 and -6.7 °C and the spare gave 3 and -7 °C. Before a fix the same day, NASA sometimes answered alone and gave 2 and -3.9 °C. After the fix, 9 of 9 repeated requests gave 2.8 and -6.7 °C. The reply names the sources used and says single_source when only one answered. Rainfall amounts appear a few days late, and are empty until then if rain was reported. A day runs midnight to midnight in local solar time. A release on 24 December missed one Chicago question because the National Weather Service did not reply in time. Nobody outside the project has tested the service.
```

## Short public summary

```text
Checks whether a past weather forecast held at a place, for crop, energy and logistics decisions. It compares airport station reports with NASA analysis, gives the observed high, low and rainfall, and says whether each forecast value held and by which rule. Through Telegraph it returns the weather record without the verdict. If the day is not over or data is missing, it says so. Try it without a key at the working link.
```

## Links to updates, demos, tutorials or evidence of independent testing (optional)

```text
https://github.com/pawansatoshi/IntelMesh/blob/main/docs/live-record/README.md
https://github.com/pawansatoshi/IntelMesh/actions/runs/52425461645
```
