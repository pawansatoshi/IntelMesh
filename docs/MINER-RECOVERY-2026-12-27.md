# Miner recovery — 2026-12-27 (IST)

Anjoman signed-in dashboard confirmed "Miner updated" for the recovery of registration #7152. This is an executed testnet update, not proof of activation or ranking.

- Transaction: https://sepolia.etherscan.io/tx/0x1d1f7aa2b77a188ffbe1d5e6db3115e60bfc84d41c511c150c0354717d3db274
- Manifest: https://raw.githubusercontent.com/pawansatoshi/IntelMesh/refs/heads/audit/three-track-readiness-2026-12-26/docs/registration/intelmesh-v4-recovery.yaml
- SHA-256: 0x12a93fb4abc1a808f30b9cb4546f6d3a89ad8538a7cb374a37aacf81551facc8 (independently computed from GitHub bytes and matched the portal URL-generated hash).
- 19 declared intents; TRAVEL_DISRUPTION_GENERAL removed due to failed validation; noncanonical CVE mappings removed.
- Existing fee address and 0.01 USDC floor unchanged. Portal confirmed no additional bond and sponsored gas. Released bond displayed as 0.07 test USDC, locked for two days. No paid ask or production deployment executed.
- Dashboard explicitly states update creates a new registration ID; indexer may take 2–3 minutes. At initial post-update refresh the old ID was still shown. New ID, official activation, retained evaluations and routed MCP receipt remain unverified.
- Existing hackathon submissions for old miner #7152 and adapter #2156 were observed as submitted; neither was withdrawn. Once new ID is indexed, reconcile miner submission with portal rules and verify actual validation/routing before claiming active. Do not duplicate registrations or submit paid asks blindly.

Record the eventual new ID, validation results and submission reconciliation in a follow-up. Do not replay the successful update.
