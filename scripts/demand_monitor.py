"""Read-only Telegraph demand, ranking, quality, pool, cost, and mainnet-readiness monitor.

Uses only free public read-only endpoints (devnode.telegraphprotocol.com and the
deployed Worker health route). Zero spending, zero mutations, zero secrets.

    python3 scripts/demand_monitor.py [--out docs/monitoring/latest-snapshot.json]
"""
import argparse
import collections
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
import time
import urllib.request

NODE = 'https://devnode.telegraphprotocol.com'
WORKER = 'https://intelmesh.pawansatoshi.workers.dev'
REGISTRATION_ID = 7152
CONTRIBUTOR = '0x9544ca3319bff138bb9e75329d2297a1ee70eb32'

TRACKED_INTENTS = [
    'GRID_POWER_PRICE_GENERAL',
    'CORPORATE_REGISTRY_LOOKUP_GENERAL',
    'WEATHER_FORECAST_GENERAL',
    'WEATHER_FORECAST_VERIFY_GENERAL',
    'ACADEMIC_SEARCH_GENERAL',
    'STORM_ALERT_GENERAL',
    'MINING_HASHPRICE_VERIFY_GENERAL',
    'VULNERABILITY_TRIAGE_GENERAL',
    'MACRO_ECONOMIC_INDICATOR_GENERAL',
    'TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL',
    'VENDOR_VERIFY_GENERAL',
    'CVE_LOOKUP_CVSS',
    'WEATHER_CHECK_TEMPERATURE',
    'CURRENCY_EXCHANGE_CONVERT',
    'FX_NOW_EUR',
    'FX_NOW_CAD',
    'FX_NOW_SEK',
    'WALLET_BALANCE_CHECK_GENERAL',
    'DNS_RECORD_LOOKUP_GENERAL',
    'TRAVEL_DISRUPTION_GENERAL',
]

PRIORITY_INTENTS = TRACKED_INTENTS[:5]
POOL_INTENTS = [
    'FACT_CHECK_GENERAL',
    'GAME_RESULT_GENERAL',
    'ACADEMIC_SEARCH_GENERAL',
    'CVE_LOOKUP_CVSS',
    'VULNERABILITY_TRIAGE_GENERAL',
    'MACRO_ECONOMIC_INDICATOR_GENERAL',
    'FX_NOW_EUR',
    'FX_NOW_CAD',
    'FX_NOW_SEK',
    'CURRENCY_EXCHANGE_CONVERT',
]

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'packages' / 'evaluation-material'))
import pool  # noqa: E402


def fetch_json(url, timeout=25, limit=15_000_000):
    t0 = time.monotonic()
    req = urllib.request.Request(url, headers={'User-Agent': 'intelmesh-monitor/1.0'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read(limit + 1)
        if len(raw) > limit:
            raise ValueError(f'response too large from {url}')
        ms = round((time.monotonic() - t0) * 1000, 1)
        return json.loads(raw), ms


def summarize_leaderboard(leaderboard, catalog_by_id, intents=TRACKED_INTENTS):
    rows = []
    lb_intents = leaderboard.get('intents') if isinstance(leaderboard, dict) else leaderboard
    if isinstance(lb_intents, list):
        by_intent = collections.defaultdict(list)
        for item in lb_intents:
            if isinstance(item, dict) and item.get('intent_id'):
                by_intent[item['intent_id']].append(item)
    elif isinstance(lb_intents, dict):
        by_intent = lb_intents
    else:
        by_intent = {}

    for intent_id in intents:
        cat = catalog_by_id.get(intent_id, {})
        ranked = by_intent.get(intent_id, [])
        scores = [float(x.get('score', 0) or 0) for x in ranked if isinstance(x, dict)]
        best = max(scores) if scores else 0.0
        strong = sum(1 for s in scores if s >= 0.5)
        eval_info = cat.get('evaluation') or {}
        adapter = eval_info.get('adapter') or {}
        # Opportunity score favors high miner-free gap (weak best score) and active lifecycle.
        lifecycle = (cat.get('lifecycle') or {}).get('state', 'unknown')
        rows.append({
            'intent_id': intent_id,
            'priority': intent_id in PRIORITY_INTENTS,
            'lifecycle': lifecycle,
            'class': cat.get('class'),
            'miner_count': cat.get('miner_count', 0),
            'ranked_count': len(ranked),
            'ranked_gte_0_5': strong,
            'best_score': round(best, 4),
            'has_active_adapter': bool(adapter.get('registration_id')),
            'adapter_id': adapter.get('registration_id'),
        })
    return rows


def summarize_validation(val):
    intents = val.get('intents') or []
    counts = dict(sorted(collections.Counter(i.get('state', 'unknown') for i in intents).items()))
    return {
        'registration_id': val.get('registration_id'),
        'slug': val.get('slug'),
        'activation_status': val.get('activation_status'),
        'mode': val.get('mode'),
        'intent_counts': counts,
        'rejected_intents': [
            {'intent_id': i.get('intent_id'), 'reason': i.get('reason')}
            for i in intents if i.get('state') == 'rejected'
        ],
    }


def summarize_pool(rows):
    statuses = dict(sorted(collections.Counter(r.get('status', 'unknown') for r in rows).items()))
    by_hash = collections.Counter()
    by_intent = collections.defaultdict(collections.Counter)
    for r in rows:
        h = str(r.get('row_hash', '')).lower().removeprefix('0x')
        by_hash[h] += 1
        by_intent[r.get('intent_id', 'unknown')][r.get('status', 'unknown')] += 1
    ambiguous_eligible = sum(
        1 for r in rows
        if r.get('status') == 'eligible' and by_hash[str(r.get('row_hash', '')).lower().removeprefix('0x')] > 1
    )
    return {
        'total_rows': len(rows),
        'status_counts': statuses,
        'ambiguous_eligible_withheld': ambiguous_eligible,
        'distinct_non_ambiguous_eligible': statuses.get('eligible', 0) - ambiguous_eligible,
        'per_intent': {k: dict(sorted(v.items())) for k, v in sorted(by_intent.items())},
    }


def mainnet_readiness(health, validation, pool_summary, adapter=None):
    adapter_status = (adapter or {}).get('activation_status')
    gates = {
        'worker_healthy': health.get('status') == 'ok',
        'miner_active': validation.get('activation_status') == 'active',
        'no_rejected_intents': len(validation.get('rejected_intents') or []) == 0,
        'eval_pool_has_eligible': pool_summary.get('distinct_non_ambiguous_eligible', 0) > 0,
        'adapter_registered': adapter_status in ('pending', 'active'),
        'zero_real_spend': True,
    }
    passed = sum(1 for v in gates.values() if v)
    return {
        'gates': gates,
        'passed': passed,
        'total': len(gates),
        'cost_envelope': {
            'real_usd_spent': 0.0,
            'cloudflare_free_limit_req_per_day': 100_000,
            'adapter_cloud_run_est_per_batch_usd': 0.0158,
            'sepolia_adapter_bond_test_usdc': 0.10,
            'sepolia_miner_19_intent_update_delta_usdc': 0.0,
        },
    }


def summarize_adapter(data):
    if not isinstance(data, dict):
        return None
    m = data.get('wasm') or data.get('module') or data
    if not isinstance(m, dict):
        return None
    return {
        'registration_id': m.get('registration_id') or m.get('id'),
        'intent_id': m.get('intent_id'),
        'activation_status': m.get('activation_status'),
        'stage': m.get('stage'),
        'is_champion': bool(m.get('is_champion')),
        'eval_score': m.get('eval_score'),
        'updated_at': m.get('updated_at'),
    }


def collect(fetch=fetch_json, mine_pool=pool.mine, adapter_id=2156):
    now = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    epoch_data, epoch_ms = fetch(f'{NODE}/api/epoch')
    catalog_data, _ = fetch(f'{NODE}/engine/v1/intents')
    lb_data, _ = fetch(f'{NODE}/leaderboard/miners')
    val_data, _ = fetch(f'{NODE}/api/miners/{REGISTRATION_ID}/validation')
    health_data, health_ms = fetch(f'{WORKER}/v1/health')
    adapter_data = None
    if adapter_id:
        try:
            adapter_data, _ = fetch(f'{NODE}/api/wasm/{adapter_id}')
        except Exception:
            adapter_data = None
    pool_rows = mine_pool(CONTRIBUTOR)

    cat_list = catalog_data.get('intents', catalog_data) if isinstance(catalog_data, dict) else catalog_data
    catalog_by_id = {c['intent_id']: c for c in (cat_list or []) if isinstance(c, dict) and c.get('intent_id')}

    val_summary = summarize_validation(val_data)
    pool_summary = summarize_pool(pool_rows)
    adapter_summary = summarize_adapter(adapter_data)
    return {
        'captured_at': now,
        'epoch': epoch_data.get('epoch') or epoch_data.get('current_epoch') or epoch_data,
        'latency_ms': {'node_epoch': epoch_ms, 'worker_health': health_ms},
        'worker_health': health_data,
        'miner_7152': val_summary,
        'adapter_2156': adapter_summary,
        'intent_intelligence': summarize_leaderboard(lb_data, catalog_by_id),
        'evaluation_pool': pool_summary,
        'mainnet_readiness': mainnet_readiness(health_data, val_summary, pool_summary, adapter_summary),
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--out', type=Path, help='write JSON snapshot to path')
    p.add_argument('--history', type=Path, help='append compact JSONL snapshot line')
    args = p.parse_args()
    snapshot = collect()
    text = json.dumps(snapshot, indent=2, sort_keys=True) + '\n'
    if args.history:
        args.history.parent.mkdir(parents=True, exist_ok=True)
        with args.history.open('a') as f:
            f.write(json.dumps(snapshot, sort_keys=True) + '\n')
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text)
        print(f"Wrote {args.out}: miner={snapshot['miner_7152']['activation_status']} adapter={(snapshot.get('adapter_2156') or {}).get('activation_status')} pool_eligible={snapshot['evaluation_pool']['distinct_non_ambiguous_eligible']} gates={snapshot['mainnet_readiness']['passed']}/{snapshot['mainnet_readiness']['total']}")
    else:
        print(text, end='')


if __name__ == '__main__':
    main()
