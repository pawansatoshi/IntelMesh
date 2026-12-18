import {markets} from '../markets.mjs'
import {server} from '../server.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
let now=Date.UTC(2026,11,18,17),calls=0,status=200
const xml=`<gesmes:Envelope><Cube time='2026-12-18'><Cube currency='USD' rate='1.25'/><Cube currency='INR' rate='100'/></Cube></gesmes:Envelope>`
const tick={price:'12.34',time:new Date(now).toISOString()}
const fake=markets(async url=>{
  calls++
  return new Response(url.endsWith('xml')?xml:JSON.stringify(tick),{status})
},()=>now)
const price=(s='BTC')=>fake('/api/price',new URLSearchParams({symbol:s}))
const fx=(amount='10',from_currency='USD',to_currency='INR')=>fake('/api/convert',new URLSearchParams({amount,from_currency,to_currency}))
await assert.rejects(price('UNKNOWN'))
await assert.rejects(fx('-1'))
assert.equal(calls,0)
await Promise.all([price(),price()])
assert.equal((await price()).price_usd,12.34)
assert.equal(calls,1)
assert.equal((await fx()).converted_amount,800)
assert.equal((await fx('800','INR','USD')).converted_amount,10)
assert.equal((await fx('1','EUR','INR')).converted_amount,100)
assert.equal(calls,2)
await assert.rejects(fx('1','ZZZ'))
now+=121000
await assert.rejects(price())
tick.time=new Date(now).toISOString()
tick.price='-4'
await assert.rejects(price())
status=429
await assert.rejects(price())
await assert.rejects(price('ETH'),{status:429})
status=200
now+=5*86400000
await assert.rejects(fx())
const live=process.env.PUBLIC_MARKETS==='yes'
const s=server(undefined,undefined,live?undefined:markets(async url=>new Response(url.endsWith('xml')?xml:JSON.stringify({...tick,price:'1'})),()=>Date.parse(tick.time)))
s.listen(0,'127.0.0.1')
await once(s,'listening')
try{
 const base='http://127.0.0.1:'+s.address().port
 const results=await Promise.all(['/api/price?symbol=BTC','/api/convert?from_currency=USD&to_currency=INR&amount=100'].map(async path=>{
   const r=await fetch(base+path),data=await r.json()
   console.log(live?'Market live':'Synthetic',path,JSON.stringify(data))
   return data
 }))
 assert(results[0].price_usd>0&&results[1].converted_amount>0)
 if(live){
  for(const query of ['price?symbol=ETH','price?symbol=SOL','price?symbol=XRP','price?symbol=BNB',...['EUR','GBP','JPY'].map(x=>'convert?from_currency=USD&amount=100&to_currency='+x)]){
   const response=await fetch(base+'/api/'+query)
   const payload=await response.json()
   console.log('Coverage',query,response.status,JSON.stringify(payload))
   assert((query.startsWith('price')?payload.price_usd:payload.converted_amount)>0)
   if(!response.ok)process.exitCode=1
  }
 }
}finally{s.close()}
const {readFileSync}=await import('node:fs')
const contracts=JSON.parse(readFileSync('docs/market-contracts.json'))
for(const [i,c] of contracts.entries()){
  const template=JSON.parse(readFileSync('docs/'+(i?'conversion':'price')+'.template.yaml'))
  const mapping=template.intent_mapping[c.intent_id]
  assert.deepEqual(Object.keys(mapping.input),c.request.params.map(p=>p.name))
  assert.deepEqual(Object.keys(mapping.output),c.response.fields.map(p=>p.name))
  assert.equal(mapping.endpoint,template.endpoints[0].path)
}
const converter=markets(async()=>new Response(xml),()=>Date.UTC(2026,11,18,17))
const query=s=>converter('/api/convert',new URLSearchParams('from_currency=USD&to_currency=INR'+s))
assert.equal((await query('')).converted_amount,80)
await assert.rejects(query('&amount=999999999'))
await assert.rejects(query('&amount=0.000001'))
await assert.rejects(query('&amount=1&amount=2'))
