# REGRESSION_VERIFY is advertised by devnode but rejected by the offline builder

Draft for maintainer review, unsent.

On 18 December 2026 the [public intent endpoint](https://devnode.telegraphprotocol.com/engine/v1/intents/REGRESSION_VERIFY_GENERAL) returned judgment, serves_intent true, register_on REGRESSION_VERIFY, request schema 4 and answer version 4. Here is the [captured metadata](regression-contract.json).

The [official participant kit](https://github.com/telegraphprotocol/telegraph-wasm-baseline/tree/702b82c89e62d7811e9764179a8ab7d2333a083a) rejected the family in the offline catalog while running [adapterbuild](https://github.com/pawansatoshi/IntelMesh/actions/runs/50346391964/job/155311987790). The export completed before the rejection. Neither the network nor the participant kit was modified.

Reproduction without any model files, with the pinned participant kit in a subdirectory called kit of the IntelMesh branch and Go 1.25.7 or later installed.

```sh
node tests/regression-intent.mjs
cd kit
go run ../scripts/catalog.go inspect
go run ../scripts/catalog.go require
```

The probe calls the stock [ResolveClass](https://github.com/telegraphprotocol/telegraph-wasm-baseline/blob/702b82c89e62d7811e9764179a8ab7d2333a083a/pkg/adapterbuild/class.go) with both REGRESSION_VERIFY and REGRESSION_VERIFY_GENERAL. Which supported participant-kit revision or official catalog source should be used to validate this family offline? Is the family currently eligible for the evaluator track despite this discrepancy?
