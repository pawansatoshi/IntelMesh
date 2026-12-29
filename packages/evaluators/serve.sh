#!/usr/bin/env bash
# Serve our registered adapters with Telegraph's own runtime, pinned.   serve.sh setup | run   [FAMILIES="A B"], the first is loaded at the start
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
FAMILIES=${FAMILIES:-ACADEMIC_SEARCH VULNERABILITY_TRIAGE EVENT_OUTCOME_RESOLUTION} HOME_DIR=${ADAPTER_HOME:-$HOME/adapter-server} PORT=8080
KIT=5a91ed1fcb0937a257f9f0107ea617a7f2ad221a
ENGINE=95436331aebd81ba5db9c21aa77fdf338cafbe270d574dd1299ab98a82f369bf      # of 28 December 2026. Telegraph compares scores to about 1e-5, so both have to match its own
FIXED=https://intelmesh.pawansatoshi.workers.dev/adapter/runnable
PACKAGES=(); for f in $FAMILIES; do PACKAGES+=("$ROOT/packages/evaluators/adapters/$f/$f.safetensors"); done

intact() { (cd "$HOME_DIR/foundation" && sha256sum --quiet -c SHA256SUMS && echo "$ENGINE  foundation_engine.wasm" | sha256sum --quiet -c -); }

setup() {
  mkdir -p "$HOME_DIR" && cd "$HOME_DIR"
  if [ ! -d kit ]; then git clone -q https://github.com/telegraphprotocol/telegraph-wasm-baseline kit; fi
  git -C kit checkout -q "$KIT" 2>/dev/null || { git -C kit fetch -q; git -C kit checkout -q "$KIT"; }
  (cd kit && CGO_ENABLED=1 go build -o "$HOME_DIR/adapterexec" ./cmd/adapterexec)
  if ! intact 2>/dev/null; then
    dl_out=$(bash kit/scripts/download-foundation.sh foundation 2>&1)
    printf '%s\n' "$dl_out" | grep -v '%' || true
  fi
  intact
  echo "$KIT" > version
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
    echo "Already running."
  else
    [ "$(cat "$HOME_DIR/version" 2>/dev/null)" = "$KIT" ] && intact || setup
    export FOUNDATION_MODEL_PATH=$HOME_DIR/foundation/foundation.json FOUNDATION_ENGINE_WASM_PATH=$HOME_DIR/foundation/foundation_engine.wasm
    export FOUNDATION_MODEL_HASH=$(sha256sum "$FOUNDATION_MODEL_PATH" | cut -d' ' -f1)
    export FOUNDATION_ENGINE_WASM_HASH=$ENGINE
    cd "$HOME_DIR"
    # the relay checks each package against package.json, starts adapterexec and restarts it if it stops
    if [ ! -f relay.pid ] || ! kill -0 "$(cat relay.pid)" 2>/dev/null; then
      nohup python3 "$ROOT/packages/evaluators/relay.py" --listen $PORT --exec ./adapterexec "${PACKAGES[@]}" >> relay.log 2>&1 &
      echo $! > relay.pid
    fi
    echo "Loading the model. This takes a minute or two."
    for _ in $(seq 120); do sleep 3; curl -fs "localhost:$PORT/health" > /dev/null && break; ! grep -q "did not start" relay.log || break; done
    curl -fs "localhost:$PORT/health" > /dev/null || { grep -v "GET /health" "$HOME_DIR/relay.log" | tail -20; echo "The adapter did not start."; exit 1; }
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
