#!/usr/bin/env python3
"""Subscription-independent PARL-style research ledger and Drive-ready manifest tool.

Implements IntelMesh's persistent experiment memory without external AI or database
dependencies, following AXIOM's shared infrastructure policy:
  - Append-only JSONL ledger (`docs/research/experiments.jsonl`)
  - Deterministic Markdown report (`docs/research/README.md`)
  - Pareto frontier selector (accuracy/corroboration/coverage vs latency/cost)
  - Sanitized backup manifest separating `drive_ready_unverified` from verified remote sync
"""
import argparse
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

STAGES = ('discover', 'hypothesize', 'implement', 'benchmark', 'verify', 'learn', 'preserve', 'improve')
VERDICTS = ('improved', 'neutral', 'regressed', 'failed', 'proposed', 'verified', 'archived')
ROOT = Path(__file__).resolve().parents[1]
DEFAULT_LEDGER = ROOT / 'docs/research/experiments.jsonl'
DEFAULT_REPORT = ROOT / 'docs/research/README.md'


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(65536), b''):
            h.update(chunk)
    return h.hexdigest()


def validate_entry(entry: dict) -> dict:
    if not isinstance(entry, dict):
        raise ValueError('experiment entry must be a JSON object')
    for field in ('id', 'utc', 'stage', 'track', 'hypothesis', 'verdict'):
        if not isinstance(entry.get(field), str) or not entry[field].strip():
            raise ValueError(f'missing or invalid field: {field}')
    if entry['stage'] not in STAGES:
        raise ValueError(f"invalid stage: {entry['stage']}")
    if entry['verdict'] not in VERDICTS:
        raise ValueError(f"invalid verdict: {entry['verdict']}")
    # Ensure no private/secret fields sneak into public experiment memory
    text = json.dumps(entry)
    for bad in ('PRIVATE_KEY', 'ANJOMAN_API_KEY', 'BEGIN PRIVATE KEY', 'ghp_', 'github_pat_'):
        if bad in text:
            raise ValueError(f'refusing to record potential secret marker: {bad}')
    return entry


def load_ledger(path: Path) -> list[dict]:
    if not path.exists():
        return []
    entries, seen = [], set()
    for line_no, raw in enumerate(path.read_text().splitlines(), 1):
        if not raw.strip():
            continue
        entry = validate_entry(json.loads(raw))
        if entry['id'] in seen:
            raise ValueError(f'duplicate experiment id at line {line_no}: {entry["id"]}')
        seen.add(entry['id'])
        entries.append(entry)
    return entries


def append_entry(path: Path, entry: dict) -> None:
    validate_entry(entry)
    existing = load_ledger(path)
    if any(e['id'] == entry['id'] for e in existing):
        raise ValueError(f"duplicate experiment id: {entry['id']}")
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('a') as f:
        f.write(json.dumps(entry, sort_keys=True) + '\n')


def pareto_frontier(candidates: list[dict], maximize: tuple[str, ...], minimize: tuple[str, ...]) -> list[dict]:
    """Return non-dominated candidates across objective metrics (pure Python, exact)."""
    frontier = []
    for i, a in enumerate(candidates):
        dominated = False
        for j, b in enumerate(candidates):
            if i == j:
                continue
            ge_all = all(b[k] >= a[k] for k in maximize) and all(b[k] <= a[k] for k in minimize)
            gt_one = any(b[k] > a[k] for k in maximize) or any(b[k] < a[k] for k in minimize)
            if ge_all and gt_one:
                dominated = True
                break
        if not dominated:
            frontier.append(a)
    return frontier


def ucb1_rank(arms: list[dict], total_pulls: int | None = None, c: float = 1.4142) -> list[dict]:
    """UCB1 multi-armed bandit ranking for adaptive experiment/intent allocation.

    Each arm has {'name', 'reward_sum', 'pulls'}. Unpulled arms receive +inf priority.
    """
    import math
    n_total = max(1, total_pulls if total_pulls is not None else sum(int(a['pulls']) for a in arms))
    scored = []
    for a in arms:
        n = int(a['pulls'])
        if n <= 0:
            ucb, mean = float('inf'), 0.0
        else:
            mean = float(a['reward_sum']) / n
            ucb = mean + c * math.sqrt(math.log(n_total) / n)
        scored.append({**a, 'mean': round(mean, 6), 'ucb1': ucb if math.isinf(ucb) else round(ucb, 6)})
    return sorted(scored, key=lambda x: (-x['ucb1'], x['name']))


def beam_search_configs(param_grid: dict[str, list], score_fn, beam_width: int = 3) -> list[dict]:
    """Beam search over ordered hyperparameter dictionaries using an exact caller-supplied score_fn."""
    if beam_width < 1:
        raise ValueError('beam_width must be >= 1')
    beam = [{}]
    for key, values in param_grid.items():
        expanded = []
        for partial in beam:
            for val in values:
                cand = {**partial, key: val}
                expanded.append((score_fn(cand), cand))
        expanded.sort(key=lambda pair: -pair[0])
        beam = [c for _, c in expanded[:beam_width]]
    ranked = sorted(((score_fn(c), c) for c in beam), key=lambda pair: -pair[0])
    return [{'score': s, 'config': c} for s, c in ranked]


def beta_reliability(successes: int, total: int, alpha: float = 1.0, beta: float = 1.0, z: float = 1.645) -> dict:
    """Beta-Binomial posterior reliability estimate with conservative normal-approx lower bound."""
    import math
    if successes < 0 or total < successes:
        raise ValueError('invalid counts')
    a = alpha + successes
    b = beta + (total - successes)
    mean = a / (a + b)
    var = (a * b) / (((a + b) ** 2) * (a + b + 1))
    lcb = max(0.0, mean - z * math.sqrt(var))
    return {'mean': round(mean, 4), 'std': round(math.sqrt(var), 4), 'lcb': round(lcb, 4), 'samples': total}


def cluster_failures(records: list[dict]) -> list[dict]:
    """Automated root-cause failure clustering by (intent_id, error_code/reason_code, status)."""
    groups: dict[tuple, list] = {}
    for r in records:
        key = (r.get('intent_id', 'unknown'), r.get('code') or r.get('reason_code') or 'unspecified', r.get('status'))
        groups.setdefault(key, []).append(r)
    out = [
        {'intent_id': k[0], 'code': k[1], 'status': k[2], 'count': len(v)}
        for k, v in groups.items()
    ]
    return sorted(out, key=lambda x: (-x['count'], x['intent_id'], str(x['code'])))


def brier_score(probs: list[float], labels: list[int]) -> float:
    """Exact Brier score for probabilistic confidence calibration diagnostics."""
    if not probs or len(probs) != len(labels):
        raise ValueError('probs and labels must be non-empty and equal length')
    return sum((float(p) - int(y)) ** 2 for p, y in zip(probs, labels)) / len(probs)


def champion_challenger(champ_acc: float, chall_acc: float, min_margin: float = 0.02, regressions: int = 0) -> dict:
    """Strict promotion gate preventing noisy or regressive challenger promotions."""
    delta = chall_acc - champ_acc
    promote = regressions == 0 and delta >= min_margin
    return {
        'promote': promote,
        'delta': round(delta, 6),
        'min_margin': min_margin,
        'regressions': regressions,
        'reason': 'promoted' if promote else ('regressions_present' if regressions > 0 else 'insufficient_margin'),
    }


def render_report(entries: list[dict]) -> str:
    lines = [
        '# IntelMesh Autonomous Research Ledger',
        '',
        'Generated deterministically from `docs/research/experiments.jsonl` via `scripts/research_cycle.py report`.',
        'Standalone and subscription-independent (no external AI or Drive credentials required).',
        '',
        f'- Recorded experiments: **{len(entries)}**',
    ]
    if entries:
        by_verdict = {}
        for e in entries:
            by_verdict[e['verdict']] = by_verdict.get(e['verdict'], 0) + 1
        summary = ', '.join(f'{k}: {v}' for k, v in sorted(by_verdict.items()))
        lines.append(f'- Verdicts: {summary}')
        lines.append('')
        lines.append('| ID | UTC | Track | Stage | Verdict | Hypothesis | Metrics |')
        lines.append('|---|---|---|---|---|---|---|')
        for e in entries:
            metrics = e.get('metrics')
            mstr = ', '.join(f'{k}={v}' for k, v in sorted(metrics.items())) if isinstance(metrics, dict) and metrics else '—'
            hyp = e['hypothesis'].replace('|', '/').replace('\n', ' ')
            lines.append(f"| `{e['id']}` | `{e['utc']}` | {e['track']} | {e['stage']} | **{e['verdict']}** | {hyp} | {mstr} |")
    lines.append('')
    lines.append('## Preservation Boundary')
    lines.append('- Local Git & checksummed bundles mark artifacts `drive_ready_unverified`.')
    lines.append('- Remote Google Drive sync is marked verified **only** after an authorized read-back SHA-256 check.')
    lines.append('')
    return '\n'.join(lines)


def build_manifest(files: list[Path], commit: str | None = None) -> dict:
    """Create a Drive-ready manifest cleanly separating local checksums from remote sync."""
    artifacts = []
    for p in files:
        if not p.is_file():
            raise FileNotFoundError(str(p))
        artifacts.append({
            'path': str(p),
            'bytes': p.stat().st_size,
            'sha256': sha256_file(p),
        })
    return {
        'manifest_version': 1,
        'created_utc': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'commit': commit,
        'status': 'drive_ready_unverified',
        'artifacts': artifacts,
        'drive_sync': {
            'verified': False,
            'verified_at': None,
            'verified_by': None,
            'remote_sha256': None,
            'file_id': None,
            'note': 'Google Drive plugin is not connected in this session; no remote upload was performed.',
        },
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='cmd', required=True)

    pa = sub.add_parser('add', help='validate and append one JSON experiment entry')
    pa.add_argument('--ledger', type=Path, default=DEFAULT_LEDGER)
    pa.add_argument('--json', required=True, help='JSON object string')

    pr = sub.add_parser('report', help='render deterministic Markdown report from ledger')
    pr.add_argument('--ledger', type=Path, default=DEFAULT_LEDGER)
    pr.add_argument('--out', type=Path, default=DEFAULT_REPORT)
    pr.add_argument('--check', action='store_true', help='exit 1 if existing report differs')

    pm = sub.add_parser('manifest', help='emit Drive-ready SHA-256 manifest (never claims remote sync)')
    pm.add_argument('--commit', default=None)
    pm.add_argument('files', nargs='+', type=Path)

    args = p.parse_args()
    if args.cmd == 'add':
        append_entry(args.ledger, json.loads(args.json))
        print(f'Appended experiment to {args.ledger}')
    elif args.cmd == 'report':
        rendered = render_report(load_ledger(args.ledger))
        if args.check:
            if not args.out.exists() or args.out.read_text() != rendered:
                print('research report is out of date', file=sys.stderr)
                sys.exit(1)
            print('research report is up to date')
        else:
            args.out.parent.mkdir(parents=True, exist_ok=True)
            args.out.write_text(rendered)
            print(f'Wrote {args.out}')
    elif args.cmd == 'manifest':
        print(json.dumps(build_manifest(args.files, args.commit), indent=2, sort_keys=True))


if __name__ == '__main__':
    main()
