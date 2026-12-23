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
get nvd https://github.com/fkie-cad/nvd-json-data-feeds 929161b7fc7a60440c3b5a3f1a142c76e31ababb \
  $(printf 'CVE-2025/CVE-2025-%sxx ' {200..279} {300..309}) $(printf 'CVE-2026/CVE-2026-%sxx ' {10..19} {200..420})
get wdi https://github.com/datasets/world-development-indicators 4ebec5a2273f531ba238a34dbe440394dc5a6c4b
get acl https://github.com/acl-org/acl-anthology 52af33d12cd14ff3fb543df3fd6ff2b00953ffce data/xml
get football https://github.com/openfootball/football.json d2e7f3a19cc33c927bc094a6206e6251475cfa20
get football-second https://github.com/datasets/football-datasets 2163b2400c32ac6ac54f542a804727bdc97c480f
