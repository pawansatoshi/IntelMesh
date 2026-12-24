#!/usr/bin/env bash
# Serve one adapter with Telegraph's own runtime, pinned.   serve.sh setup | run   [FAMILY=ACADEMIC_SEARCH]
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
FAMILY=${FAMILY:-ACADEMIC_SEARCH} HOME_DIR=${ADAPTER_HOME:-$HOME/adapter-server} PORT=8080
KIT=702b82c89e62d7811e9764179a8ab7d2333a083a
PACKAGE=$ROOT/packages/evaluators/adapters/$FAMILY/$FAMILY.safetensors

setup() {
  mkdir -p "$HOME_DIR" && cd "$HOME_DIR"
  if [ ! -d kit ]; then git clone -q https://github.com/telegraphprotocol/telegraph-wasm-baseline kit; fi
  git -C kit checkout -q "$KIT"
  (cd kit && CGO_ENABLED=1 go build -o "$HOME_DIR/adapterexec" ./cmd/adapterexec)
  (cd foundation 2>/dev/null && sha256sum --quiet -c SHA256SUMS) || bash kit/scripts/download-foundation.sh foundation 2>&1 | grep -v '%' || true
  (cd foundation && sha256sum --quiet -c SHA256SUMS)
}

run() {
  if curl -fs "localhost:$PORT/health" > /dev/null; then echo "Already running."; else
    [ -x "$HOME_DIR/adapterexec" ] || setup
    export FOUNDATION_MODEL_PATH=$HOME_DIR/foundation/foundation.json FOUNDATION_ENGINE_WASM_PATH=$HOME_DIR/foundation/foundation_engine.wasm
    export FOUNDATION_MODEL_HASH=$(sha256sum "$FOUNDATION_MODEL_PATH" | cut -d' ' -f1)
    export FOUNDATION_ENGINE_WASM_HASH=7927d9c857e575ac21b3f2a7b6d5b2fa0d1af8f2c8dd68ef75078ff56ef9a5e8
    cd "$HOME_DIR"
    # restarted if it stops, so one failure does not end a registration
    nohup bash -c "while true; do ./adapterexec --package '$PACKAGE' --listen 127.0.0.1:8081; sleep 5; done" >> adapter.log 2>&1 &
    pgrep -f relay.py > /dev/null || nohup python3 "$ROOT/packages/evaluators/relay.py" --listen $PORT --to 8081 >> relay.log 2>&1 &
    echo "Loading the model. This takes a minute or two."
    for _ in $(seq 120); do sleep 3; curl -fs "localhost:$PORT/health" > /dev/null && break; done
    curl -fs "localhost:$PORT/health" > /dev/null || { tail -5 "$HOME_DIR/adapter.log"; echo "The adapter did not start."; exit 1; }
  fi
  [ -n "${CODESPACE_NAME:-}" ] || return 0
  URL="https://$CODESPACE_NAME-$PORT.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
  gh codespace ports visibility "$PORT:public" -c "$CODESPACE_NAME" > /dev/null 2>&1 || true
  for _ in $(seq 100); do
    if [ "$(curl -s -m 20 -X POST -H 'Content-Type: application/json' -d '{}' -o /dev/null -w '%{http_code}' "$URL/runnable")" = 400 ]; then
      echo; echo "READY. Server address:"; echo "$URL/runnable"; break
    fi
    echo "Port $PORT is not public yet. In the Ports tab, press and hold 8080, then Port Visibility, then Public."; sleep 15
  done
  echo "Keep this page open. The line below shows it is alive."
  while sleep 60; do echo "$(date -u +%H:%MZ) $(curl -s "localhost:$PORT/health") requests: $(grep -c 'POST' "$HOME_DIR/relay.log" || true)"; done
}

"${1:-run}"
