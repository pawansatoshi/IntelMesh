# Telegraph contract security — authorized audit log

Independent, source-and-local-only review for the Telegraph Season II Part 2
**Smart Contract Security** challenge. Defensive review only: no transaction was
sent to the live Sepolia diamond or any Telegraph service, no funds were moved,
no private data was accessed. Every finding (if any) goes **only** through the
private GitHub advisory channel, never a public issue, commit or page.

## Authorization and scope (verified against primary sources)

- Official rules: <https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules>
  — one $150 award for the strongest independently verified vulnerability.
  Deadline **1 January 2027, 23:59 UTC**.
- Repo policy: `SECURITY.md` and `AUDIT_GUIDE.md` in
  `telegraphprotocol/telegraph-contracts`.
- Disclosure channel (the only one):
  <https://github.com/telegraphprotocol/telegraph-contracts/security/advisories/new>

| | |
|---|---|
| In-scope source | `contracts/evm/**` |
| Scope commits | rules page names **`a1c5af2`**; `SECURITY.md` names **`908b030`** (release tag `season2-part2` = `6d49335`). Code differs between them (`JobFacet`, `LibCallbackFee`, `LibRootAttest`, `ValidatorSeat`), so any report must reproduce on both. |
| Deployment | Sepolia diamond `0x72a70e949362670Bf8bceAd24eFC5b8f950aa08b`; the 20 facets in `deployments/sepolia.json` |
| Out of scope | `contracts/script`, `contracts/tests`, `contracts/lib`, unrouted `evm` code (`Port.sol`, `Proxy.sol`, `ERC20Facet`, `GasFacet`, `SignerFacet`, `CrossChainFacet`, `RewardFacet`), the off-chain node, websites, gas-only issues, anything needing the owner/node/guardian key, and documented known limits |

**Permitted methods** (AUDIT_GUIDE.md §5): source review, static analysis,
Foundry unit/fuzz/invariant tests, and local-fork testing only. No live txns.

## Toolchain (reproducible)

- Foundry **1.10.1** (`forge`/`cast`/`anvil`), Solidity **0.8.30**, `via_ir`, `evm_version = prague`.
- Slither **0.11.6**.
- Clone with `--recursive` (forge-std + OpenZeppelin submodules), then `cd contracts && forge build`.

## What was done

1. **Full build** at `season2-part2` — succeeds.
2. **Baseline test suite** — `forge test`: **1039 passed, 1 skipped, 1 failed**.
   The single failure, `UpgradeDiamondLivePlan.t.sol::test_livePlanReplacesEverythingAndRemovesOnlySetPaused`,
   is an **out-of-scope tooling test**: it compares the *deployment script's* upgrade
   plan against a stored snapshot of live routes and the expectation has drifted
   (plan now yields 3 Removes in one cut). Not a deployed-contract defect.
3. **Static analysis** — `slither . --filter-paths "lib|tests|script|evm/test|evm/examples"`:
   454 results, all informational or in out-of-scope code. The only in-scope hit,
   the `delegatecall` in `EscrowBondFacet.payBondFromEscrow`, is the documented
   pattern guarded by a transient re-entry lock and a post-call balance check.
4. **Manual review** of all 20 deployed facets and their libraries, tracing the money
   paths end to end.

## Security properties reviewed (AUDIT_GUIDE.md §4), outsider-reachable focus

- **Escrow / ledger withdrawal** (`LedgerFacet`, `LibLedgerUserOps`, `LibLedgerProof`):
  `executeWithdraw` / `executeWithdrawFallback` clamp payout to
  `min(request, proven balance, escrowLiability)`; the fallback subtracts the max
  charge across every non-vetoed pending root. `REQUEST_LAG` (30 min) + the activation
  delay stop a withdrawal from settling against a stale active root before newer
  charges are reflected. No over-withdrawal path found for a non-privileged caller.
- **Fraud-proof challenges** (`LedgerChallengeFacet`): checked kinds 1–6 for a
  false positive that would let any unbonded address `halt()` an honest root
  (a protocol-wide DoS). Each predicate (overdrawn, decrease, order, shape, sum,
  limit) is bounded by the node's build rule and the timing locks; no honest-root
  trigger constructed.
- **Entitlement claims** (`EntitlementFacet`): claims are Merkle-proven, bounded by
  per-class committed totals, and totals bounded by collected USDC (`rev.minerIn`/
  `evaluatorIn`); payout always routes to the leaf's own address.
- **Jobs** (`JobFacet`, `LibJobOps`, `LibJobRing`, `LibCallbackFee`): budget is
  conserved across create/settle/cancel/fail; resolution is gated on the settlement
  oracle (out of scope). Ring-slot reuse refunds the superseded job correctly.
- **Bonds** (`LibMinerBond*`, `LibEntityBondOps`): per-miner bond folding, pro-rata
  release and `total` accounting reconcile; release is time-locked.
- **Rescue / treasury** (`TreasuryFacet`): `rescueERC20` refuses the settlement token
  and is bounded by `usdcObligations`; `emergencyWithdraw` is unbounded **by design**
  and owner-only (documented, out of scope).
- **Settlement / validators / BLS**: `submitEpoch` and job resolution share one quorum
  rule (`LibQuorum`); `BLS.sol` is unaudited but unused at launch (bypass on) and
  flagged in scope. Validator staking/unbonding/eviction reviewed; no non-privileged
  fund path.

## Result

**No new independently verifiable in-scope vulnerability found in this pass.** Per the
rules, reporting no valid finding is an acceptable result; no advisory was filed and
nothing was disclosed. The code is heavily defended (extensive adversarial and
invariant suites, many prior audit tags) and the dangerous capabilities are correctly
owner/node/guardian-gated — i.e. out of the challenge's scope.

If a reproducible finding surfaces on further review, it will be filed privately via
the advisory link above with a one-command Foundry PoC, and will **not** appear in this
repository.

_Not legal or financial advice. This log records an authorized good-faith audit attempt._
