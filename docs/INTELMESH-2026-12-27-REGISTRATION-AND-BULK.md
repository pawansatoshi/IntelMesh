# 27 Dec 2026 — specialist registry and account bulk submission

## On-chain confirmations (Sepolia; sponsored gas)
All ten registrations were sent within the approved $1.33 test USDC bond ceiling. Registration is not activation. Do not replay these transactions or modify their pinned descriptors.

| Specialist | ID observed | State observed | Bond | Transaction |
|---|---|---|---:|---|
| deterministic | 7327 | rejected (temperature 1/3; needs 2) | 0.42 | 0xafb57c802b864b3ba73f4d5f79edb4db144d5499af95d5260700fa267521b33d |
| power | 7328 | rejected (3/5 unanswered; max 2) | 0.07 | 0x24ff694825c4fed06be055abb5361f97d4fedc0875102f71001acf9e8a4ec92b |
| weather-verify | 7329 | live | 0.07 | 0xda3c4baef000fd782c2d5d4e880c4034e757e1ca4ed91fdae650472d5d6428d3 |
| weather-forecast | 7330 | rejected (storm 1/4; needs 3) | 0.14 | 0x515ef35a4de7cfbb35b7696762449b6489471b4fec9df20eefd13bd3db5e4056 |
| papers | 7331 | rejected (2/5 halfway; needs 3) | 0.07 | 0x7bc188051e7a9904fc920d7401e3780e2dc67c7128cc12552d70a197b9bf3cda |
| triage | 7332 | pending (#58 in queue) | 0.07 | 0x943f9c162e2f0b75fcce2cd96419097f3be63b982e7289a8b08478693885e034 |
| hashprice | 7333 | rejected (1/5 halfway; needs 3) | 0.07 | 0x6b4c1f626de62d7eec6d785c9642031311a82a590896d7c0029ab15e21132a32 |
| macro | awaiting indexing | transaction confirmed | 0.07 | 0x753e31b84340c637e58806430e8a15701574acb88d6bb420e1f641981a16d275 |
| companies | awaiting indexing | transaction confirmed | 0.14 | 0xc2587981c46f42b28812b4bbb8ba52274b68b7631671a29b2b2f156e6aa7ada4 |
| onchain-dns | awaiting indexing | transaction confirmed | 0.21 | 0x9c8a3fa141372e644de3912bff1620685c7ed658e087360bb40d13491cbe2e5a |

Old #7152 unchanged; #2156 has a prior hackathon submission. No real-money spend.

## Descriptor audit
Parsed all ten pinned YAMLs at f660d3f99d76424e9d260062a7d46d09fe5aa636. No global input_schema.required list; all required per-endpoint query params have mappings. Three possible optional-context gaps: DNS_RECORD_LOOKUP_GENERAL expected; VULNERABILITY_TRIAGE_GENERAL internet_facing; WEATHER_FORECAST_VERIFY_GENERAL forecast_precipitation_mm, forecast_temp_max_c, forecast_temp_min_c. Before changing these, compare live canonical schema and test actual requests; optional local parameters may not be supported canonical inputs. Never overwrite pinned YAML. Do not claim they caused a validation failure without evidence.

The organizer examples 7296/7063/7308 concern other participants, not IntelMesh. Lessons: per-endpoint required fields, pass metric/year/question context when canonical schema supports it, prefer narrow capabilities until measured quality improves.

## EVAL pool
Portal showed 1,314 eligible unsubmitted checkboxes, 39 submitted checkboxes (all track types); 7152 and 2156 already submitted. This is a UI snapshot, not a deduplicated API plan. No batch submitted during this check. Organizer-provided new account-token REST route: https://anjoman.telegraphprotocol.com/api/registrations/evalpool/mine, GET /api/hackathon/submissions/me, POST /api/hackathon/eval-submissions with items containing itemKey; cap 200. Existing signed-wallet route remains separate. Organizer's email/password auth example does not establish an official Google OAuth token flow. Do not request a password/token in chat, scrape session credentials, use an API key as account token, or store tokens in repositories/Drive.

New `packages/submission/account_bulk_eval.py` has offline self-test for duplicate/eligible filters, one-row pilot, max 200, read-back, resume and pagination guards. Execute only in a trusted local runtime with an officially obtained account access token; dry-run by default, then exact digest approval. Response envelopes not authenticated-live verified: fails closed on schema mismatch. Local unauthenticated endpoint probe returned HTTP 503. Need official Google-login account-token route or supported bulk UI, then reconcile and submit. With one pilot, 1,314 eligible rows would require eight calls if all are distinct and still eligible; plain 200-row batching would require seven.

Deadline 1 Jan 2027 at 23:59 UTC (2 Jan 05:29 IST).
