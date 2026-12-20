import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {server} from '../server.mjs'
import {ethereum,ethereumIntent} from '../ethereum.mjs'
import {markets} from '../markets.mjs'
import {weather} from '../weather.mjs'
import {research} from '../research.mjs'

const snapshot=JSON.parse(readFileSync(process.argv[2]||'docs/mcp-discovery.json'))
const now=Date.UTC(2026,11,18,10),iso=new Date(now).toISOString()
const address='0x'+'a'.repeat(40)
const services={
 WEATHER_CHECK_TEMPERATURE:['temperature',{location:'Boston'},{temperature_c:0}],
 ONCHAIN_METRIC_VERIFY_GENERAL:['intent/ethereum',{address,block:10},{balance_gwei:1e-9,tx_count:0,chain:'ethereum',block:'10',address}],
 CRYPTO_PRICE_USD:['price',{symbol:'BTC'},{price_usd:12.34}],
 CURRENCY_EXCHANGE_CONVERT:['convert',{from_currency:'USD',to_currency:'EUR'},{converted_amount:0.8}],
 ACADEMIC_SEARCH_GENERAL:['papers',{query:'example'},{dois:['10.1000/abc'],paper_titles:['Example'],total_matches:1}],
 WEATHER_FORECAST_GENERAL:['forecast',{location:'Boston',window_hours:1},{temp_max_c:0,temp_min_c:0,condition:'Clear',precipitation_probability_pct:20}]
}
const clock=()=>now
const observe=weather(async()=>Response.json({properties:{station:'https://api.weather.gov/stations/KBOS',
 timestamp:iso,temperature:{value:0,unitCode:'wmoUnit:degC'}}}),clock)
const verify=ethereum(async(url,opts)=>{
 const {id,method}=JSON.parse(opts.body)
 const result={eth_chainId:'0x1',eth_getBlockByNumber:{number:'0xa',hash:'0x'+'a'.repeat(64)},
  eth_getBalance:'0x1',eth_getTransactionCount:'0x0'}[method]
 return Response.json({id,jsonrpc:'2.0',result})
},clock)
const market=markets(async url=>url.endsWith('xml')?
 new Response("<gesmes:Envelope><Cube time='2026-12-18'><Cube currency='USD' rate='1.25'/></Cube></gesmes:Envelope>"):
 Response.json({price:'12.34',time:iso}),clock)
let requests=0
const lookup=research(async url=>{
 requests++
 if(url.includes('crossref'))return Response.json({message:{'total-results':1,items:[{title:['Example'],DOI:'10.1000/ABC'}]}})
 return Response.json({properties:url.includes('/points/')?{forecastHourly:'https://api.weather.gov/gridpoints/BOX/71,90/forecast/hourly'}:
 {updateTime:iso,periods:[{temperature:32,temperatureUnit:'F',startTime:new Date(now+3600000).toISOString(),
 endTime:new Date(now+7200000).toISOString(),shortForecast:'Clear',probabilityOfPrecipitation:{value:20}}]}})
},()=>now+requests*1100)
const app=server(observe,verify,market,lookup).listen(0,'127.0.0.1')
await once(app,'listening')
const base='http://127.0.0.1:'+app.address().port+'/api/'
const post=body=>fetch(base+'intent/ethereum',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
const types={number:Number.isFinite,integer:Number.isSafeInteger,list:Array.isArray,string:x=>typeof x==='string'&&x.length>0}
try{
 assert.deepEqual(snapshot.results.map(x=>x.params.arguments.intent).sort(),Object.keys(services).sort())
 for(const {params,input,output} of snapshot.results){
  const name=params.arguments.intent
  const [route,q,expected]=services[name]
  const slug=({convert:'conversion',temperature:'weather','intent/ethereum':'ethereum'})[route]??route
  const draft=JSON.parse(readFileSync('docs/'+slug+'.template.yaml'))
  assert.equal(draft.base_url,'https://intelmesh.invalid')
  assert.equal(draft.id,'REPLACE_WITH_UNUSED_INTEGER')
  const mapping=draft.intent_mapping[name],endpoint=draft.endpoints[0]
  assert.equal(mapping.endpoint,'/api/'+route)
  assert.equal(endpoint.path,mapping.endpoint)
  assert.equal(endpoint.external_path,mapping.endpoint)
  assert.equal(endpoint.method,slug==='ethereum'?'POST':'GET')
  const fields=endpoint.params[slug==='ethereum'?'body':'query']
  assert.deepEqual(Object.keys(mapping.input).sort(),input.map(x=>x[0]).sort())
  for(const [key,type,required] of input){
    assert.equal(mapping.input[key].from,key)
    const field=fields[required?'required':'optional'].find(x=>x.name===key)
    assert.equal(field.type,type==='enum'?'string':type)
  }
  for(const [key] of output)assert.equal(mapping.output[key].path,key)
  for(const [k,t,required] of input)if(required||k in q)assert(types[t]?.(q[k]),name+' input '+k)
  for(const k in q)assert(input.some(([key])=>key===k))
  // Each route was injected with a fixture above. Never repeat a public call.
  const timings=[]
  for(let i=0;i<=30;i++){
   const start=performance.now()
   const res=route==='intent/ethereum'?await post(q):await fetch(base+route+'?'+new URLSearchParams(q))
   const data=await res.json()
   assert.equal(res.status,200,JSON.stringify(data))
   for(const [k,t] of output)assert(types[t]?.(data[k]),name+' output '+k)
   for(const k in expected)assert.deepEqual(data[k],expected[k])
   if(i) timings.push(performance.now()-start)
  }
  timings.sort((a,b)=>a-b)
  console.log('LOOPBACK',JSON.stringify({name,n:timings.length,
    p50_ms:+timings[14].toFixed(3),p95_ms:+timings[28].toFixed(3)}))
  console.log('PASS',name,output.length,'fields')
 }
 for(const extra of [{chain:'polygon'},{metric:'other'},{block:'finalized'},{extra:true}]){
  assert.equal((await post({address,block:10,...extra})).status,400)
 }
 const adapt=balance_gwei=>ethereumIntent({address,block:10,chain:'ethereum',metric:'tx_count'},
  async()=>({address,block:10,chain:1,tx_count:0,balance_gwei}))
 await assert.rejects(adapt('1000000000.000000001'),{status:409})
 assert.match(JSON.stringify(await adapt('1.200000000')),/"balance_gwei":1\.200000000,/)
 assert.equal(JSON.parse(JSON.stringify(await adapt('0.000000000'))).balance_gwei,0)
}finally{app.close()}
