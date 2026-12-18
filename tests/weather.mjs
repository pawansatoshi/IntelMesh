import assert from 'node:assert/strict'
import {weather} from '../weather.mjs'
import {server} from '../server.mjs'
import {once} from 'node:events'
let now=Date.UTC(2026,11,18,11),calls=0,status=200
const properties={station:'https://api.weather.gov/stations/KBOS',timestamp:new Date(now-89*60000).toISOString(),temperature:{value:0,unitCode:'wmoUnit:degC'}}
const observe=weather(async()=>{calls++;return Response.json({properties},{status})},()=>now)
await assert.rejects(observe('unsupported'))
assert.equal(calls,0)
const first=await Promise.all([observe('Boston'),observe('boston')])
assert.equal(first[0].temperature_c,0)
await observe('Boston')
assert.equal(calls,1)
now+=61000
await assert.rejects(observe('Boston'),/recent/)
await assert.rejects(observe('Chicago'),/Unusable/)
properties.timestamp=new Date(now+60000).toISOString()
await assert.rejects(observe('Boston'),/recent/)
properties.timestamp=new Date(now).toISOString()
properties.temperature.value=null
await assert.rejects(observe('Boston'),/Unusable/)
properties.temperature.value=30
properties.temperature.unitCode='F'
await assert.rejects(observe('Boston'),/Unusable/)
properties.temperature.unitCode='wmoUnit:degC'
status=429
await assert.rejects(observe('Boston'))
status=200
await assert.rejects(observe('Boston'),/limited/)
now+=121000
const s=server(process.env.PUBLIC_OBSERVATION==='yes'?undefined:observe).listen(0,'127.0.0.1')
await once(s,'listening')
try{
  const url='http://127.0.0.1:'+s.address().port+'/api/temperature?location='
  assert.equal((await fetch(url+'Boston&location=Denver')).status,400)
  const r=await fetch(url+'Boston'),data=await r.json()
  console.log(process.env.PUBLIC_OBSERVATION==='yes'?'NWS live':'Synthetic',JSON.stringify(data))
  assert.equal(r.status,200)
  assert.equal(data.station,'KBOS')
  assert(Number.isFinite(data.temperature_c))
  if(process.env.PUBLIC_OBSERVATION!=='yes')assert.equal(data.temperature_c,30)
}finally{s.close()}
