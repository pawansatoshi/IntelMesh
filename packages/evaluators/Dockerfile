# Multi-stage container for Telegraph's pinned adapterexec + IntelMesh relay.py
# Works on Google Cloud Run (PORT=8080, scale-to-zero), Hetzner VPS, or any Docker host.
# Build from repo root:
#   docker build -f packages/evaluators/Dockerfile -t intelmesh-adapter .
# Run (no secrets required):
#   docker run --rm -p 8080:8080 intelmesh-adapter

FROM golang:1.25-bookworm AS builder
ARG KIT_COMMIT=702b82c89e62d7811e9764179a8ab7d2333a083a
WORKDIR /build
RUN git clone https://github.com/telegraphprotocol/telegraph-wasm-baseline kit \
 && git -C kit checkout "${KIT_COMMIT}" \
 && cd kit && CGO_ENABLED=1 go build -o /build/adapterexec ./cmd/adapterexec \
 && bash scripts/download-foundation.sh /build/foundation \
 && (cd /build/foundation && sha256sum --quiet -c SHA256SUMS)

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --create-home --shell /usr/sbin/nologin adapter
WORKDIR /app
COPY --from=builder /build/adapterexec /app/adapterexec
COPY --from=builder /build/foundation /app/foundation
COPY packages/evaluators/relay.py /app/relay.py
COPY packages/evaluators/adapters/ACADEMIC_SEARCH/ACADEMIC_SEARCH.safetensors /app/ACADEMIC_SEARCH.safetensors
COPY packages/evaluators/adapters/ACADEMIC_SEARCH/package.json /app/package.json

# Verify packaged adapter SHA-256 at build time so corrupted artifacts cannot ship.
RUN python3 -c "import hashlib,json,pathlib; m=json.loads(pathlib.Path('/app/package.json').read_text()); h=hashlib.sha256(pathlib.Path('/app/ACADEMIC_SEARCH.safetensors').read_bytes()).hexdigest(); assert h==m['sha256'], (h,m['sha256'])" \
 && chown -R adapter:adapter /app

USER adapter
ENV PORT=8080
EXPOSE 8080

CMD ["/bin/sh", "-c", "set -eu; \
  export FOUNDATION_MODEL_PATH=/app/foundation/foundation.json; \
  export FOUNDATION_ENGINE_WASM_PATH=/app/foundation/foundation_engine.wasm; \
  export FOUNDATION_MODEL_HASH=$(sha256sum \"$FOUNDATION_MODEL_PATH\" | cut -d' ' -f1); \
  export FOUNDATION_ENGINE_WASM_HASH=$(sha256sum \"$FOUNDATION_ENGINE_WASM_PATH\" | cut -d' ' -f1); \
  /app/adapterexec --package /app/ACADEMIC_SEARCH.safetensors --listen 127.0.0.1:8081 & \
  AD_PID=$!; \
  trap 'kill $AD_PID 2>/dev/null || true' EXIT TERM INT; \
  python3 /app/relay.py --listen \"${PORT}\" --to 8081"]
