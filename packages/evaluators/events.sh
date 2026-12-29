#!/usr/bin/env bash
# Fetch the records events.py reads, at pinned revisions.   bash packages/evaluators/events.sh SRC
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
get international_results https://github.com/martj42/international_results ca84241bb3eed854a1956a2fab442fe4daad40dd
get data https://github.com/fivethirtyeight/data 4c1ff5e3aef1816ae04af63218015066e186c147 nba-elo
get wdi https://github.com/datasets/world-development-indicators 4ebec5a2273f531ba238a34dbe440394dc5a6c4b
