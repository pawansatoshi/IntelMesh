// Turns one live run into a record per miner. Usage: node scripts/miner-evidence.mjs <live.json> [output folder]
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {describe,miners,version} from '../miners/index.mjs'
const [file,out='docs/miners']=process.argv.slice(2),live=JSON.parse(readFileSync(file)),q=(v,p)=>v.length?v[Math.min(v.length-1,Math.ceil(v.length*p)-1)]:null
mkdirSync(out,{recursive:true})
for(const m of miners){
  const mine=live.results.filter(r=>r.miner===m.slug||m.intents[r.miner])
  if(!mine.length)continue
  const served=mine.filter(r=>r.status===200),ms=served.map(r=>r.ms).sort((a,b)=>a-b),valid=mine.filter(r=>!/^HTTP/.test(r.expected))
  const d=describe(m),names=new Set(served.flatMap(r=>r.provenance.map(p=>p.source)))
  writeFileSync(out+'/'+m.slug+'.json',JSON.stringify({miner:m.slug,name:m.name,version,status:live.address?'tested at '+live.address+', not registered':'tested against live sources, not registered and not deployed',missions:m.missions,
    pairs:d.intents.map(i=>({intent:i.intent,endpoint:'/v1/'+i.intent,method:'GET or POST',params:i.params,answer_fields:i.answer,live_cases:served.filter(r=>r.intent===i.intent).length})),
    evidence:{run:live.run,commit:live.commit,at:live.at,cases:mine.length,passed:mine.filter(r=>r.pass).length,valid_requests:valid.length,answered:served.length,
      latency_ms:{samples:ms.length,p50:q(ms,0.5),p95:q(ms,0.95),max:ms.at(-1)??null,note:'Small sample from one GitHub runner. Includes cached answers. Not an uptime measurement.'},
      sources:Object.fromEntries(Object.entries(live.sources).filter(([n])=>names.has(n)))},
    results:served.map(r=>({input:r.input,intent:r.intent,ms:r.ms,result:Object.fromEntries(m.intents[r.intent].answer.map(k=>[k,typeof r.result[k]==='string'?r.result[k].slice(0,400):r.result[k]])),verification:r.verification.status,sources:r.provenance.map(p=>({source:p.source,url:p.url,ok:p.ok,sha256:p.sha256}))})),
    refusals:mine.filter(r=>r.status!==200).map(r=>({input:r.input,status:r.status,error:r.error})),
    data_licences:m.sources,limitations:m.limitations,serving_cost:'No paid upstream. Hosted on the free Cloudflare Workers plan.'},null,1)+'\n')
}
