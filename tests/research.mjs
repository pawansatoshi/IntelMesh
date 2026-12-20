import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {server} from '../server.mjs'
import {research} from '../research.mjs'
const specs=JSON.parse(readFileSync('docs/research-contracts.json'))
let t=Date.UTC(2026,11,18,9,30),calls=0
const iso=h=>new Date(Date.UTC(2026,11,18,h)).toISOString()
const periods=[32,50].map((temperature,i)=>({temperature,temperatureUnit:'F',startTime:iso(10+i),endTime:iso(11+i),shortForecast:'Clear',probabilityOfPrecipitation:{value:i*20}}))
const feed='https://api.weather.gov/gridpoints/BOX/71,90/forecast/hourly'
const mock=async url=>{
  calls++
  if(url.includes('crossref'))return Response.json({message:{'total-results':2,items:[{title:['Sample'],DOI:'10.1000/ABC'},{title:['Sample'],DOI:'10.1000/abc'}]}})
  return Response.json({properties:url===feed?{updateTime:iso(8),periods}:{forecastHourly:feed}})
}
const lookup=research(mock,()=>t+(calls*1100))
const search=()=>lookup('/api/papers',new URLSearchParams({query:'example'}))
const forecast=hours=>lookup('/api/forecast',new URLSearchParams({location:'Boston',window_hours:hours}))
await assert.rejects(forecast('0'))
assert.equal(calls,0)
await Promise.all([search(),search()])
assert.deepEqual((await search()).dois,['10.1000/abc'])
assert.equal(calls,1)
const result=await forecast(2)
assert.deepEqual([result.temp_min_c,result.temp_max_c,result.precipitation_probability_pct],[0,10,20])
await assert.rejects(forecast(3),{status:502})
const untrusted=research(async()=>Response.json({properties:{forecastHourly:'https://example.org'}}))
await assert.rejects(untrusted('/api/forecast',new URLSearchParams('location=Boston')))
if(process.env.PUBLIC_RESEARCH==='yes'){
 const s=server().listen(0,'127.0.0.1')
 await once(s,'listening')
 try{
  for(const [i,path] of ['/api/forecast?location=Boston&window_hours=12','/api/papers?query=solar+cell+efficiency'].entries()){
    const r=await fetch('http://127.0.0.1:'+s.address().port+path),a=await r.json()
    console.log('LIVE5',path,r.status,a.retrieved_at,a.temp_max_c,a.total_matches,a.dois?.length,a.source)
    if(!r.ok){process.exitCode=1;continue}
    for(const f of specs[i].response.fields){
      assert(Object.hasOwn(a,f.name))
      if(f.range)assert(a[f.name]>=f.range[0]&&a[f.name]<=f.range[1])
    }
    if(i)assert(a.dois.length>0&&a.dois.length===a.paper_titles.length&&a.brief.length<=80)
  }
 }finally{s.close()}
}
await import('./paper-index.mjs')
