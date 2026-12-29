# Balance of one crypto address

The coin or token balance of one address, for payment and treasury checks. On Ethereum and similar networks several independent nodes read the same finalized block and are compared. The reply names the block and its time, gives the exact amount, and says when only one node answered.

Telegraph Intent: `WALLET_BALANCE_CHECK_GENERAL`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`WALLET_BALANCE_CHECK_GENERAL?address=0x00000000219ab540356cBB839Cbe05303d7705Fa&chain=ethereum`](https://intelmesh.pawansatoshi.workers.dev/v1/WALLET_BALANCE_CHECK_GENERAL?address=0x00000000219ab540356cBB839Cbe05303d7705Fa&chain=ethereum)
   Ethereum's staking deposit contract, compared between independent nodes at one block.
2. [`WALLET_BALANCE_CHECK_GENERAL?address=0x4200000000000000000000000000000000000006&chain=base`](https://intelmesh.pawansatoshi.workers.dev/v1/WALLET_BALANCE_CHECK_GENERAL?address=0x4200000000000000000000000000000000000006&chain=base)
   A contract on the Base network.
3. [`WALLET_BALANCE_CHECK_GENERAL?address=zzqxv-blorptang-wuggletron.eth&chain=ethereum`](https://intelmesh.pawansatoshi.workers.dev/v1/WALLET_BALANCE_CHECK_GENERAL?address=zzqxv-blorptang-wuggletron.eth&chain=ethereum)
   An ENS name that nobody set up.
4. [`WALLET_BALANCE_CHECK_GENERAL?address=vitalik.eth&chain=solana`](https://intelmesh.pawansatoshi.workers.dev/v1/WALLET_BALANCE_CHECK_GENERAL?address=vitalik.eth&chain=solana)
   An address that does not fit the network.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

address (or an ENS name on Ethereum) and chain, both required. token (symbol or contract), optional.

You get the balance, the exact amount, the token, the block and its time, how many nodes agree, and every source with its time and content hash.

## In this repository

- Code: [`miners/infrastructure.mjs`](../../../miners/infrastructure.mjs)
- Registration file for Telegraph: [`intelmesh-wallet.yaml`](../../registration/single/intelmesh-wallet.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: public nodes of PublicNode, dRPC, Flashbots, MEV Blocker, Tenderly, Base, Arbitrum, Optimism, BNB Chain and Solana, under their terms. Bitcoin is read from public explorers.

Limits: the balance is that of a recent block, which can be several minutes old. One chain and one asset per request. Public nodes are sometimes busy: then one source answers alone, or the reply is a 503. Four releases on 29 December 2026 each missed one such case. Nobody outside the project has tested the service.
