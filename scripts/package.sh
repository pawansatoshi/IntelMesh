#!/usr/bin/env bash
set -euo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
files=(server.mjs quality.mjs upstream.mjs research.mjs weather.mjs ethereum.mjs markets.mjs web/{app,core,evaluate,find,plots,live,network}.mjs web/{index.html,style.css,references.jsonl,evidence.json,network.json,icon.svg,instrument-sans.woff2,instrument-sans.LICENSE.txt})
shopt -s nullglob
files+=(miners/*.mjs)
[[ -d miners/data ]] && files+=(miners/data)
tar --sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner -czf "$work/intelmesh.tar.gz" "${files[@]}"
mkdir "$work/test"
tar -xzf "$work/intelmesh.tar.gz" -C "$work/test"
(
  cd "$work/test"
  node --input-type=module <<'JS'
import {server} from './server.mjs'
import assert from 'node:assert/strict'
import {once} from 'node:events'
const app=server().listen(0,'127.0.0.1')
await once(app,'listening')
try {
  const url='http://127.0.0.1:'+app.address().port
  for(const path of ['/','/style.css','/app.mjs','/core.mjs','/evaluate.mjs','/find.mjs','/plots.mjs','/live.mjs','/icon.svg','/instrument-sans.woff2','/evidence.json','/references.jsonl','/api/tools']){
    const r=await fetch(url+path)
    assert(r.ok && (await r.text()).length>0)
  }
  assert.equal((await fetch(url+'/private/')).status,404)
} finally {app.close()}
JS
)
mkdir -p dist
mv "$work/intelmesh.tar.gz" dist/
(cd dist && sha256sum intelmesh.tar.gz > SHA256SUMS && sha256sum -c SHA256SUMS)
