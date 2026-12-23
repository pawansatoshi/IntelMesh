// Project the recorded provider evidence into the small file the website reads.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const path=new URL('../web/evidence.json',import.meta.url)
const d=JSON.parse(readFileSync(new URL('../docs/phase13.json',import.meta.url)))
const text=JSON.stringify({at:d.at,mcp:d.mcp,run:d.run,mcpRun:d.mcpRun,
  contracts:d.results.map(r=>{const name=r.params.arguments.intent,{n,p50_ms,p95_ms}=d.loopback.find(x=>x.name===name);return {name,miners:r.miners,n,p50_ms,p95_ms}}),
  pairs:d.pairs.map(({key,bps,limit})=>({key,bps,limit}))})+'\n'
if(process.argv[2]==='--check'){assert.equal(readFileSync(path,'utf8'),text);console.log('PASS website evidence matches the recorded measurements')}
else writeFileSync(path,text)
