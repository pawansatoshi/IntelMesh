import {markets} from '../markets.mjs'
import assert from 'node:assert/strict'
import {readText} from '../upstream.mjs'
export const history='https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml'
// Historical replay uses the same parser and conversion code, never the live cache.
export async function overlap(observations,latest,request=fetch){
  assert(Array.isArray(observations))
  const response=await request(history,{redirect:'error',signal:AbortSignal.timeout(10000)})
  assert(response.ok,'ECB archive unavailable')
  const xml=await readText(response,1000000)
  const blocks=new Map()
  for(const match of xml.matchAll(/<Cube\s+time=['"](\d{4}-\d\d-\d\d)['"]\s*>[\s\S]*?<\/Cube>/g)){
    assert(!blocks.has(match[1]),'Duplicate date')
    blocks.set(match[1],match[0])
  }
  const date=observations.map(r=>r.d).filter(d=>blocks.has(d)&&d<latest).sort().at(-1)
  assert(date&&Date.parse(latest)-Date.parse(date)<=7*86400000,'No recent common FX date')
  const body='<gesmes:Envelope>'+blocks.get(date)+'</gesmes:Envelope>'
  return {date,market:markets(async()=>new Response(body),()=>Date.parse(date)+43200000)}
}
