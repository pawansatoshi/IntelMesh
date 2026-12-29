# Evaluator Adapter Hosting Comparison — 26 December 2026

Measured workload (`ACADEMIC_SEARCH.safetensors`, pinned `telegraph-wasm-baseline` `702b82c89e62d7811e9764179a8ab7d2333a083a`, foundation `ec915083f2861de46875bfafee1a9c93070d81d71a91cb22689a4adb4705b726`):
- **Peak RSS:** `2.98 GB` (`2,978,656 kB` measured locally; `2.7 GB` on GitHub runner)
- **Validator batch runtime:** `144s` (GitHub runner) to `273.1s` (local CPU) for 30 items (15 pairs, max 512 tokens)
- **Model + binary size:** ~435 MB foundation + 40 MB `adapterexec` + 3.16 MB `.safetensors`
- **Container:** [`packages/evaluators/Dockerfile`](../../packages/evaluators/Dockerfile) (built-in SHA-256 verification, non-root user, `PORT=8080`, `relay.py` keepalive streaming)

## Option comparison (prices verified 26 December 2026)

| Host | Specs | Est. Monthly Cost | Idle / Timeout | Card Required | Recommendation |
|---|---|---:|---|---|---|
| **Google Cloud Run** (request-based, scale-to-zero) | 2 vCPU, 4 GiB RAM | **~$0.00** for sporadic checks (free tier: $4.32 CPU + $0.90 RAM + 2M reqs; **~$0.016 per 273s batch** above free tier) | Automatic HTTPS, up to 3600s request timeout, zero idle burn, cold start loads model (~15–30s) | Yes (GCP billing) | **Best low-cost option for validation + production** if billing account exists |
| **Oracle Cloud Always Free** (Ampere A1) | 2 OCPU, 12 GB RAM *(halved from 4/24 in July 2026)* | **$0.00/mo** | Always-on, 4× RAM headroom, no 12h session cap | Yes (verification only) | **Best always-on free option** — *verify `wasmtime-go/v51` builds cleanly on `linux/arm64` before relying on it* |
| **Hetzner CX23** (`linux/amd64`) | 2 vCPU, 4 GB RAM, 40 GB NVMe, 20 TB traffic | **€5.49–€5.99/mo** (~$6.50/mo) | Always-on, 99.9% SLA, native amd64 (add 2 GB swap for headroom over 3 GB RSS) | Yes | **Best simple paid VPS** once mainnet revenue begins |
| **GitHub Codespaces** (2-core) | 2 vCPU, 8 GB RAM | **$0.00** (60h/mo free) | 12h hard cap, 240m idle max, manual restart, ToS prohibits production hosting | No | **Fallback only** for bounded registration window with zero card |
| **Fly.io** (`performance-2x` 4 GB) | 2 dedicated vCPU, 4 GB RAM | **$66.00/mo** | Always-on | Yes | Not recommended (cost) |
| **Cloudflare Workers / Vercel Hobby** | 128 MB / ≤2 GB | — | Insufficient RAM | — | Infeasible for `adapterexec` |

## Cost math — Google Cloud Run
Using Tier 1 US rates (`$0.000024/vCPU-s`, `$0.0000025/GiB-s`, `$0.40/M reqs`):
- Per 273s validation batch (2 vCPU, 4 GiB): `273 × (2 × 0.000024 + 4 × 0.0000025) = $0.0158`
- At 100 validator batches/month: **~$1.58 gross** (fully covered by the free tier allowance).
- *Note:* Always set `--timeout=900` (or `1800`) and `--concurrency=1` so serial `adapterexec` calls never pile up, and keep `relay.py` streaming spaces every 10s. Set a hard GCP budget alert before deploying.

## Pre-registration checklist (owner-approved deploy only)
1. Build and run the container on the chosen host (`intelmesh-adapter`).
2. Confirm `GET /health` returns `200 {"ready": true}` and empty `POST /runnable` returns `400`.
3. Point `miners/adapter.mjs` (or register the HTTPS endpoint directly) and run **one real 15-pair (30-item) batch** via `packages/evaluators/check_server.py` through the public URL to verify streaming does not drop over 273s+.
4. Register on Ethereum Sepolia with the **$0.10 test USDC** refundable bond.
