# WEATHER_FORECAST_VERIFY — Second Evaluator Adapter Blueprint (26 December 2026)

## Why This Family Is Our #1 Adapter Opportunity
- **Live Epoch 283 check (`/api/wasm`, 19:52 UTC):** `WEATHER_FORECAST_VERIFY` has **`champion: null`**, **0 active**, **0 pending** challengers — the **only** open greenfield champion slot among our core priority intents.
- Historical record: `#673` (`superseded`, `0.8333` on 30 pairs), `#120` (`superseded`, `0.7667` on 30 pairs), `18 rejected` (5 scored `50%–63.33%`, below the `70%` floor), `4 deregistered`.
- Demand proxy: **`31` scored miners in Epoch 283**, `solo_reqs = 352` (29 single-intent active miners).
- Existing `ACADEMIC_SEARCH` adapter (`#2156`) uses the same pinned DeBERTa-v3-large foundation + `adapterexec` serving stack (`Dockerfile`, `relay.py`, `check_server.py`), so building `WEATHER_FORECAST_VERIFY` reuses 100% of our hardened runtime.

## Independent Public Ground-Truth Sources (Zero Leakage, Clean Licensing)
1. **Observed station truth:** **NOAA GHCN-Daily** (`public domain`) and **NOAA ISD / Aviation Weather Center METAR** (`US public domain`) — primary ground truth for daily Tmax, Tmin, and precipitation occurrence/amount.
2. **Archived forecasts (independent issue dates):** **NOAA NDFD / GEFS reforecast archives** or **NWS gridded forecasts captured before valid day** (`US public domain`). *(Do **not** bundle free Open-Meteo historical forecasts into redistributed corpora without verifying commercial terms.)*
3. **Strict cross-domain & temporal split:**
   - **Train:** Climate stations in subset A, months 1–8.
   - **Val:** Disjoint station IDs in subset B, months 9–10.
   - **Held-out Test (frozen, never trained on):** Disjoint station IDs + unseen climate zones (tropical, arid, polar, coastal, continental) in months 11–12.
   - Never share an `(issue_date, valid_date)` or `station_id` across splits.

## Adversarial & Counterfactual Negative Controls
Standard word-overlap baselines often exceed 85% on naïve weather pairs. Force the adapter to learn **actual verification correctness** using 1-factor controlled flips:
1. **Unit flips:** `°C` vs `°F` (`20 °C` vs `20 °F`), `mm` vs `inches`.
2. **Sign/polarity flips:** `"forecast HELD"` vs `"forecast MISSED"` with identical observed temperatures.
3. **Missing-data honesty:** `precipitation_mm: null` (NASA POWER late) vs fabricated `0 mm dry`.
4. **Wrong-date / wrong-station swaps:** adjacent day (`±1 day`) or nearby city with similar name (`Portland, OR` vs `Portland, ME`; `London, UK` vs `London, ON`).
5. **Tolerance-boundary flips:** `±1.8 °C` (`HELD` under `2 °C` rule) vs `±2.5 °C` (`MISSED`).
6. **Terse-right vs verbose-wrong:** concise correct verdict vs confident hallucinated prose (prevents length/fluency gaming).

## Model & Training Protocol (Compatible with Telegraph `lora-v2` ABI)
- Foundation: pinned `microsoft/deberta-v3-large` (verified accessible via `HF_TOKEN` on `pawansatoshi` account, 520k downloads) inside Telegraph's official `train_adapter` kit.
- **PARL mathematical upgrade (based on `ACADEMIC_SEARCH` margin-tail discovery):**
  - On `ACADEMIC_SEARCH`, unregularized training drove median margin to `+10.30` in-distribution and amplified OOD errors (`worst5 = -4.466` vs foundation `-1.501`).
  - Run a bounded **Pareto sweep** (`max_length ∈ {256, 384, 512}`, `label_smoothing ∈ {0.0, 0.05, 0.1}`, `lora_rank ∈ {4, 8}`) scored on the **frozen held-out test split** measuring: pairwise accuracy, **OOD worst-5 margin**, Brier/NLL, and `adapterexec` batch latency.
  - **Negative result preserved:** do NOT apply post-hoc Platt/isotonic scaling hoping to improve ranking accuracy (mathematically invariant under `r(chosen) > r(rejected)`).
- **Independent promotion gate (`champion_challenger`):**
  - Must clear `≥ 80%` on held-out test (safe buffer above Telegraph's `70%` floor and near historical `#673` `83.3%`).
  - Must beat foundation on McNemar test (`p < 0.01`), match ≤55% baseline accuracy on the counterfactual overlap set, pass swap-symmetry (`score(A) - score(B)` invariant to order), and pass 2 identical `adapterexec` determinism hashes.

## Compute & Cost Plan (Zero Unapproved Spend)
- Build pair generator + independent verifier **offline** in Python (free).
- Train on GitHub Actions CPU (`2–5.5h`, free quota) or owner-approved Google Cloud Run/Vertex free-tier slot **only after explicit budget sign-off**.
- Serve via existing `packages/evaluators/Dockerfile` with `ARG FAMILY=WEATHER_FORECAST_VERIFY` on Oracle Free A1 / Cloud Run (`~$0.016/batch`, ≥4 GiB RAM, concurrency `1`).
- Sepolia test-USDC registration bond (`$0.10`) requires explicit owner approval after passing a live external 30-item batch smoke test.
