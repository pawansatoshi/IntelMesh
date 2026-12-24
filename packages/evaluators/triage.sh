#!/usr/bin/env bash
# Add CISA's catalogue and the NVD records of its 2023 to 2025 entries to a folder made by sources.sh.
#   bash packages/evaluators/triage.sh SRC
set -euo pipefail
cd "$1"
fetch() { # name repository revision
  git init -q "$1"; cd "$1"
  git remote add origin "$2"
  git fetch -q --depth 1 --filter=blob:none origin "$3"
}
fetch kev https://github.com/cisagov/kev-data 2907ab2297f5f3350e92cc0e1359bcc703371a57
git -c advice.detachedHead=false checkout -q FETCH_HEAD
cd ..
python3 - > kev-paths.txt <<'PY'
import json
for v in json.load(open('kev/known_exploited_vulnerabilities.json'))['vulnerabilities']:
    _, year, n = v['cveID'].split('-')
    if year in ('2023', '2024', '2025'):
        print(f'/CVE-{year}/CVE-{year}-{n[:-2]}xx/{v["cveID"]}.json')
PY
fetch nvd-kev https://github.com/fkie-cad/nvd-json-data-feeds 929161b7fc7a60440c3b5a3f1a142c76e31ababb
git sparse-checkout set --no-cone --stdin < ../kev-paths.txt
git -c advice.detachedHead=false checkout -q FETCH_HEAD
