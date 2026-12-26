"""Offline unit tests for scripts/demand_monitor.py (no network calls)."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import demand_monitor as dm

fake_catalog = {
    'GRID_POWER_PRICE_GENERAL': {
        'intent_id': 'GRID_POWER_PRICE_GENERAL',
        'class': 'judgment',
        'miner_count': 48,
        'lifecycle': {'state': 'active'},
        'evaluation': {'adapter': {'registration_id': 901}},
    },
    'TRAVEL_DISRUPTION_GENERAL': {
        'intent_id': 'TRAVEL_DISRUPTION_GENERAL',
        'class': 'judgment',
        'miner_count': 22,
        'lifecycle': {'state': 'active'},
        'evaluation': {},
    },
}

fake_lb = {
    'intents': {
        'GRID_POWER_PRICE_GENERAL': [{'score': 0.0}, {'score': 0.0}],
        'TRAVEL_DISRUPTION_GENERAL': [{'score': 0.0}],
    }
}

rows = dm.summarize_leaderboard(fake_lb, fake_catalog, ['GRID_POWER_PRICE_GENERAL', 'TRAVEL_DISRUPTION_GENERAL'])
assert len(rows) == 2
assert rows[0]['priority'] is True and rows[0]['has_active_adapter'] is True and rows[0]['ranked_gte_0_5'] == 0
assert rows[1]['priority'] is False and rows[1]['has_active_adapter'] is False

val = dm.summarize_validation({
    'registration_id': 7152, 'slug': 'intelmesh', 'activation_status': 'rejected', 'mode': 'enforce',
    'intents': [
        {'intent_id': 'CVE_LOOKUP_CVSS', 'state': 'approved'},
        {'intent_id': 'TRAVEL_DISRUPTION_GENERAL', 'state': 'rejected', 'reason': 'no answer'},
    ],
})
assert val['intent_counts'] == {'approved': 1, 'rejected': 1}
assert len(val['rejected_intents']) == 1

pool_sum = dm.summarize_pool([
    {'intent_id': 'FX_NOW_SEK', 'row_hash': '0x' + '1' * 64, 'status': 'eligible'},
    {'intent_id': 'CURRENCY_EXCHANGE_CONVERT', 'row_hash': '1' * 64, 'status': 'rejected'},
    {'intent_id': 'FACT_CHECK_GENERAL', 'row_hash': '0x' + '2' * 64, 'status': 'eligible'},
])
assert pool_sum['ambiguous_eligible_withheld'] == 1
assert pool_sum['distinct_non_ambiguous_eligible'] == 1

readiness = dm.mainnet_readiness({'status': 'ok'}, val, pool_sum)
assert readiness['gates']['worker_healthy'] is True
assert readiness['gates']['miner_active'] is False
assert readiness['gates']['no_rejected_intents'] is False
assert readiness['gates']['eval_pool_has_eligible'] is True
assert readiness['cost_envelope']['real_usd_spent'] == 0.0

print('demand_monitor: all offline checks passed')
