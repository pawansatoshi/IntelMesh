import assert from 'node:assert/strict'
import {server} from '../server.mjs'
import {once} from 'node:events'
const s=server().listen(0,'127.0.0.1')
await once(s,'listening')
try{
  const url='http://127.0.0.1:'+s.address().port
  const post=(path,data)=>fetch(url+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const tools=await (await fetch(url+'/api/tools')).json()
  assert.equal(tools.length,15)
  for(const t of tools)assert.equal((await post('run',{tool:t.id,input:t.sample})).status,200)
  assert.equal((await post('run',{})).status,400)
  assert.equal((await post('run','x'.repeat(35000))).status,413)
  assert.equal((await fetch(url+'/server.mjs')).status,404)
  assert.equal((await post('evaluate',{})).status,400)
  for(const policy of ['exact','numeric','labels']){
    const r=await post('evaluate',{reference:['a','b'],candidate:['b','a'],policy})
    assert.equal((await r.json()).matches,policy==='labels')
  }
  console.log('PASS HTTP catalog, 15 executions, error gates and 3 comparison policies')
}finally{s.close()}
