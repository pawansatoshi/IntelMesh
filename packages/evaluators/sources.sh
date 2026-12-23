#!/usr/bin/env bash
# Fetch the licensed primary records at the revisions every reported result used.
#   bash packages/evaluators/sources.sh DEST
set -euo pipefail
mkdir -p "$1"; cd "$1"
get() { # name repository revision [sparse paths...]
  local name=$1 url=$2 rev=$3; shift 3
  git init -q "$name"; cd "$name"
  git remote add origin "$url"
  [ $# = 0 ] || git sparse-checkout set "$@"
  git fetch -q --depth 1 --filter=blob:none origin "$rev"
  git -c advice.detachedHead=false checkout -q FETCH_HEAD
  cd ..
}
get cve https://github.com/CVEProject/cvelistV5 a96f769ea8470d5e9ed5bb82859796bf48cf061f cves/2025/20xxx cves/2025/24xxx cves/2025/30xxx cves/2026/1xxx cves/2026/20xxx cves/2026/25xxx
get ds-inflation https://github.com/datasets/inflation aa936469b14cb9827e6d6bc2a37ffe39bb3403b1
get acl https://github.com/acl-org/acl-anthology 52af33d12cd14ff3fb543df3fd6ff2b00953ffce data/xml
