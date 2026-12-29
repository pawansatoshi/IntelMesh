"""Offline tests for scripts/research_cycle.py (ledger, secret rejection, Pareto frontier, Drive manifest)."""
import importlib.util
import json
import tempfile
from pathlib import Path

spec = importlib.util.spec_from_file_location('research_cycle', Path(__file__).resolve().parents[1] / 'scripts/research_cycle.py')
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)

with tempfile.TemporaryDirectory() as tmp:
    ledger = Path(tmp) / 'experiments.jsonl'
    entry = {
        'id': 'exp-001',
        'utc': '2026-12-26T20:00:00Z',
        'stage': 'verify',
        'track': 'MINER',
        'hypothesis': 'GLEIF fulltext fallback recovers non-Latin parent entities',
        'verdict': 'improved',
        'metrics': {'toyota_found': 1, 'tests_passed': 67},
    }
    rc.append_entry(ledger, entry)
    assert len(rc.load_ledger(ledger)) == 1

    # Duplicate ID rejected
    try:
        rc.append_entry(ledger, entry)
        raise AssertionError('duplicate id should fail')
    except ValueError:
        pass

    # Secret marker rejected
    bad = {**entry, 'id': 'exp-002', 'hypothesis': 'leaked ghp_1234567890'}
    try:
        rc.append_entry(ledger, bad)
        raise AssertionError('secret marker should fail')
    except ValueError:
        pass

    # Deterministic report
    r1 = rc.render_report(rc.load_ledger(ledger))
    r2 = rc.render_report(rc.load_ledger(ledger))
    assert r1 == r2 and 'exp-001' in r1 and 'drive_ready_unverified' in r1

    # Pareto frontier (exact multi-objective dominance)
    cands = [
        {'name': 'a', 'acc': 0.90, 'ms': 500},
        {'name': 'b', 'acc': 0.85, 'ms': 800},   # dominated by a
        {'name': 'c', 'acc': 0.95, 'ms': 1200},  # trade-off: higher acc, higher latency
    ]
    front = rc.pareto_frontier(cands, maximize=('acc',), minimize=('ms',))
    assert [x['name'] for x in front] == ['a', 'c'], front

    # Manifest separates drive_ready_unverified from remote sync
    sample = Path(tmp) / 'sample.txt'
    sample.write_text('hello intelmesh\n')
    m = rc.build_manifest([sample], commit='abc123')
    assert m['status'] == 'drive_ready_unverified'
    assert m['drive_sync']['verified'] is False
    assert len(m['artifacts'][0]['sha256']) == 64

    # UCB1 bandit prioritizes unpulled arm, then balances reward vs exploration
    arms = rc.ucb1_rank([
        {'name': 'grid', 'reward_sum': 9.0, 'pulls': 10},
        {'name': 'wfv', 'reward_sum': 0.0, 'pulls': 0},
        {'name': 'macro', 'reward_sum': 1.5, 'pulls': 2},
    ])
    assert arms[0]['name'] == 'wfv' and arms[0]['ucb1'] == float('inf'), arms

    # Beam search finds top configuration
    best = rc.beam_search_configs({'patience': [2000, 4000], 'quorum': [1, 2]}, lambda c: c.get('patience', 0) / 1000 + c.get('quorum', 0), beam_width=2)
    assert best[0]['config'] == {'patience': 4000, 'quorum': 2}, best

    # Beta-Binomial source reliability lower bound
    rel_high = rc.beta_reliability(95, 100)
    rel_low = rc.beta_reliability(2, 2)
    assert rel_high['lcb'] > rel_low['lcb'], (rel_high, rel_low)

    # Failure clustering groups by (intent_id, code, status)
    clusters = rc.cluster_failures([
        {'intent_id': 'VULNERABILITY_TRIAGE_GENERAL', 'code': 'off_intent', 'status': 'rejected'},
        {'intent_id': 'VULNERABILITY_TRIAGE_GENERAL', 'code': 'off_intent', 'status': 'rejected'},
        {'intent_id': 'ACADEMIC_SEARCH_GENERAL', 'code': 'off_intent', 'status': 'rejected'},
    ])
    assert clusters[0]['count'] == 2 and clusters[0]['intent_id'] == 'VULNERABILITY_TRIAGE_GENERAL'

    # Brier score & champion-challenger gate
    assert abs(rc.brier_score([1.0, 0.0], [1, 0])) < 1e-9
    assert rc.champion_challenger(0.80, 0.85, min_margin=0.02, regressions=0)['promote'] is True
    assert rc.champion_challenger(0.80, 0.85, min_margin=0.02, regressions=1)['promote'] is False
    assert rc.champion_challenger(0.80, 0.81, min_margin=0.02, regressions=0)['promote'] is False

print('research_cycle: all offline checks passed')
