import {overlap,history} from './overlap.mjs'
import {markets} from '../markets.mjs'
import assert from 'node:assert/strict'
const get=async url=>{
  const response=await fetch(url,{signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error('HTTP '+response.status)
  return response.json()
}
const market=markets()
const results=[]
function record(key,value,reference,limit,metadata){
  assert([value,reference].every(x=>Number.isFinite(x)&&x>0))
  const bps=Math.abs(value/reference-1)*10000
  results.push({key,value,reference,bps,limit,within:bps<=limit,...metadata})
}
for(const symbol of ['BTC','ETH','SOL','XRP','BNB']){
  try{
    const url='https://www.bitstamp.net/api/v2/ticker/'+symbol.toLowerCase()+'usd/'
    const [d,r]=await Promise.all([market('/api/price',new URLSearchParams({symbol})),get(url)])
    const diff=Math.abs(Date.parse(d.observed_at)-Number(r.timestamp)*1000)
    assert(diff<=120000,'Time mismatch')
    record(symbol,d.price_usd,Number(r.last),100,{source:url,as_of:d.observed_at,delta_ms:diff})
  }catch(e){results.push({key:symbol,unavailable:e.message})}
}
const url='https://www.bankofcanada.ca/valet/observations/FXUSDCAD,FXEURCAD,FXGBPCAD,FXJPYCAD,FXINRCAD/json?recent=7'
let observations
try{observations=(await get(url)).observations}catch(e){console.log('Bank error',e.message)}
const convert=(provider,key)=>provider('/api/convert',new URLSearchParams({from_currency:'USD',to_currency:key,amount:'100'}))
const latest=(await convert(market,'EUR')).reference_date
const lag=!observations?.some(r=>r.d===latest)
console.log('FX_WINDOW',JSON.stringify({latest,referenceLatest:observations?.map(r=>r.d).sort().at(-1),liveComparisonAvailable:!lag}))
const provider=lag?(await overlap(observations,latest)).market:market
for(const key of ['EUR','GBP','JPY','INR']){
  try{
    const d=await convert(provider,key)
    const r=observations?.find(x=>x.d===d.reference_date)
    assert(r,'No matching date')
    record(key,d.converted_amount,100*Number(r.FXUSDCAD.v)/Number(r['FX'+key+'CAD'].v),50,{source:url,as_of:r.d,mode:lag?"historical replay":"current",ecb:lag?history:d.source})
  }catch(e){results.push({key,unavailable:e.message})}
}
for(const r of results)console.log('PAIR',JSON.stringify(r))
for(const intent of ['WEATHER_FORECAST_GENERAL','ACADEMIC_SEARCH_GENERAL']){
 try{
  const r=await get('https://devnode.telegraphprotocol.com/engine/v1/intents/'+intent)
  console.log('SPEC',JSON.stringify({intent,kind:r.class,request:r.request,response:r.response,adapter:r.adapter_registration}))
 }catch(e){console.log('SPEC unavailable',intent,e.message)}
}
assert(results.some(x=>x.limit===100)&&results.some(x=>x.limit===50),'No independent pairs for a market family')

assert(results.every(x=>!x.limit||x.within),'Matched pair outside tolerance')
