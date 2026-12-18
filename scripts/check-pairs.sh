#!/usr/bin/env bash
set -euo pipefail
# Pass the official participant kit checkout as the only argument.
trainer="${1:?Provide participant kit directory}/float_runtime/train_adapter.py"
test "$(git hash-object "$trainer")" = c9eb3afd651d46ba77a2cfc64fcbccda3c5a6461
data=$(mktemp)
trap 'rm -f "$data"' EXIT
python3 tests/regression_pairs.py > "$data"
python3 review.py REGRESSION_VERIFY_GENERAL < "$data"
python3 -I "$trainer" --intent REGRESSION_VERIFY --data "$data" --check-data
