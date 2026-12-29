#!/usr/bin/env bash
# Serve one adapter with Telegraph's own runtime, pinned.   serve.sh setup | run   [FAMILY=ACADEMIC_SEARCH]
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
FAMILY=${FAMILY:-ACADEMIC_SEARCH} HOME_DIR=${ADAPTER_HOME:-$HOME/adapter-server} PORT=8080
KIT=702b82c89e62d7811e9764179a8ab7d2333a083a
FIXED=https://intelmesh.pawansatoshi.workers.dev/adapter/runnable
PACKAGE=$ROOT/packages/evaluators/adapters/$FAMILY/$FAMILY.safetensors

setup() {
  mkdir -p "$HOME_DIR" && cd "$HOME_DIR"
  if [ ! -d kit ]; then git clone -q https://github.com/telegraphprotocol/telegraph-wasm-baseline kit; fi
  git -C kit checkout -q "$KIT"
  (cd kit && CGO_ENABLED=1 go build -o "$HOME_DIR/adapterexec" ./cmd/adapterexec)
  if ! (cd foundation 2>/dev/null && sha256sum --quiet -c SHA256SUMS); then
    dl_out=$(bash kit/scripts/download-foundation.sh foundation 2>&1)
    printf '%s\n' "$dl_out" | grep -v '%' || true
  fi
  (cd foundation && sha256sum --quiet -c SHA256SUMS)
}

# Tells the fixed address (miners/adapter.mjs) where this codespace is. Writes one file on a branch that holds nothing else.
publish() {
  local api=repos/${GITHUB_REPOSITORY:?}/contents/adapter-server.json branch=adapter-server body old tree commit
  body=$(printf '{"url":"%s"}\n' "$1")
  if ! gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/$branch" > /dev/null 2>&1; then
    tree=$(gh api "repos/$GITHUB_REPOSITORY/git/trees" -f 'tree[][path]=adapter-server.json' -f 'tree[][mode]=100644' -f 'tree[][type]=blob' -f "tree[][content]=$body" --jq .sha) &&
    commit=$(gh api "repos/$GITHUB_REPOSITORY/git/commits" -f message="Publish the adapter server's address" -f tree="$tree" --jq .sha) &&
    gh api "repos/$GITHUB_REPOSITORY/git/refs" -f ref="refs/heads/$branch" -f sha="$commit" > /dev/null
    return
  fi
  old=$(gh api "$api?ref=$branch" --jq .content | base64 -d) || return
  [ "$old" = "$body" ] && return
  gh api -X PUT "$api" -f branch="$branch" -f message="Publish the adapter server's address" -f content="$(printf '%s\n' "$body" | base64 -w0)" -f sha="$(gh api "$api?ref=$branch" --jq .sha)" > /dev/null
}

run() {
  if curl -fs "localhost:$PORT/health" > /dev/null; then
    echo "Already running${FAMILY:+ (expected $FAMILY; verify loaded package before registering)}."
  else
    [ -x "$HOME_DIR/adapterexec" ] || setup
    local meta="$ROOT/packages/evaluators/adapters/$FAMILY/package.json"
    if [ -f "$meta" ]; then
      local expected actual
      expected=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["sha256"])' "$meta")
      actual=$(sha256sum "$PACKAGE" | cut -d' ' -f1)
      [ "$actual" = "$expected" ] || { echo "Adapter package SHA-256 mismatch: $actual != $expected" >&2; exit 1; }
    fi
    (cd "$HOME_DIR/foundation" && sha256sum --quiet -c SHA256SUMS)
    export FOUNDATION_MODEL_PATH=$HOME_DIR/foundation/foundation.json FOUNDATION_ENGINE_WASM_PATH=$HOME_DIR/foundation/foundation_engine.wasm
    export FOUNDATION_MODEL_HASH=$(sha256sum "$FOUNDATION_MODEL_PATH" | cut -d' ' -f1)
    export FOUNDATION_ENGINE_WASM_HASH=7927d9c857e575ac21b3f2a7b6d5b2fa0d1af8f2c8dd68ef75078ff56ef9a5e8
    cd "$HOME_DIR"
    # restarted if it stops, so one failure does not end a registration
    nohup bash -c "while true; do ./adapterexec --package '$PACKAGE' --listen 127.0.0.1:8081; sleep 5; done" >> adapter.log 2>&1 &
    if [ ! -f "$HOME_DIR/relay.pid" ] || ! kill -0 "$(cat "$HOME_DIR/relay.pid")" 2>/dev/null; then
      nohup python3 "$ROOT/packages/evaluators/relay.py" --listen $PORT --to 8081 >> relay.log 2>&1 &
      echo $! > "$HOME_DIR/relay.pid"
    fi
    echo "Loading the model. This takes a minute or two."
    for _ in $(seq 120); do sleep 3; curl -fs "localhost:$PORT/health" > /dev/null && break; done
    curl -fs "localhost:$PORT/health" > /dev/null || { tail -5 "$HOME_DIR/adapter.log"; echo "The adapter did not start."; exit 1; }
  fi
  [ -n "${CODESPACE_NAME:-}" ] || return 0
  URL="https://$CODESPACE_NAME-$PORT.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
  gh codespace ports visibility "$PORT:public" -c "$CODESPACE_NAME" > /dev/null || echo "Warning: could not set port $PORT public automatically; set it in the Ports tab." >&2
  for _ in $(seq 100); do
    if [ "$(curl -s -m 20 -X POST -H 'Content-Type: application/json' -d '{}' -o /dev/null -w '%{http_code}' "$URL/runnable")" = 400 ]; then
      echo; echo "The server answers at $URL/runnable"
      publish "$URL/runnable" || { echo "Could not publish this address. Send it to Claude and do not register yet."; break; }
      ready=
      for _ in $(seq 40); do      # GitHub serves an old copy of the file for up to 5 minutes
        # an empty batch: a running server refuses it, and the fixed address says so
        if curl -s -m 30 -X POST -H 'Content-Type: application/json' -d '{}' "$FIXED" | grep -q 'is running but'; then
          echo; echo "READY. Register with this server address:"; echo "$FIXED"; ready=1; break
        fi
        echo "Waiting for the fixed address to find this server."; sleep 15
      done
      [ -n "$ready" ] || echo "NOT READY. The fixed address does not reach this server. Do not register yet, and tell Claude."
      break
    fi
    echo "Port $PORT is not public yet. In the Ports tab, press and hold 8080, then Port Visibility, then Public."; sleep 15
  done
  echo "Keep this page open. The line below shows it is alive."
  while sleep 60; do echo "$(date -u +%H:%MZ) $(curl -s "localhost:$PORT/health") requests: $(grep -c 'POST' "$HOME_DIR/relay.log" || true)"; done
}

"${1:-run}"
