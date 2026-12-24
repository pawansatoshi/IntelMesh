import {catalog,run} from '../web/core.mjs'
import {matches} from '../web/evaluate.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const raw=execFileSync('python3',['tests/reference.py'],{encoding:'utf8'})
assert.equal(raw,readFileSync('web/references.jsonl','utf8'))
const rows=raw.trim().split('\n').map(x=>JSON.parse(x))
assert.equal(new Set(rows.map(x=>JSON.stringify(x.input))).size,300)
const report={}
for(const {tool,input,expected} of rows){
  const t=performance.now(), result=run(tool,input)
  ;(report[tool]??=[]).push((performance.now()-t)*1000)
  assert(matches(expected,result,'numeric'))
  const wrong={...result};wrong[Object.keys(wrong)[0]]+=1e6
  assert(!matches(expected,wrong,'numeric'))
}
for(const [tool,times] of Object.entries(report)){
  times.sort((a,b)=>a-b)
  console.log(tool,'n=60 p50/p95 μs',times[29].toFixed(2),times[56].toFixed(2))
}
for(const p of catalog){
  assert.throws(()=>run(p.id,{}))
  const result=run(p.id,p.sample)
  assert.deepEqual(run(p.id,p.sample),result)
}
const sample=id=>catalog.find(p=>p.id===id).sample
assert.equal(run('temperature',sample('temperature')).value,0)
assert.equal(run('schedule',sample('schedule')).count,3)
assert.equal(run('minimum',sample('minimum')).minimum,-3)
assert.equal(run('gaps',sample('gaps')).missing,3)
assert.deepEqual(run('linear',sample('linear')),{x:2,y:3})
assert.equal(run('angle',{a:[0,1],b:[1,0]}).degrees,90)
assert.equal(run('error',sample('error')).mae,1)
assert.equal(run('chain',sample('chain')).balance_gwei,'1234567890.123456789')
assert.equal(run('sensor',sample('sensor')).within_bounds,true)
assert(matches(['render'],run('suite',sample('suite')).failing_tests,'labels'))
assert(matches(['a','b'],['b','a'],'labels'))
assert(!matches(['a'],['a','a'],'labels'))
assert(!matches({a:1},{a:1,b:0}))
assert(!matches(1,'1','numeric'))
assert.throws(()=>run('trend',{x:[1,1],y:[2,4]}))
assert.throws(()=>run('temperature',{value:-1,from:'K',to:'C'}))
assert.throws(()=>run('chain',{...sample('chain'),second:sample('chain').first}))
assert.throws(()=>run('sensor',{...sample('sensor'),observed_at:'2026-02-31T00:00:00Z'}))
for(const [i,id] of ['chain','suite','sensor'].entries()){
 const v=run(id,sample(id))
 assert.deepEqual(Object.keys(v.answer||v).sort(),JSON.parse(readFileSync('contracts.json')).fields[i].answer.sort())
}
console.log('PASS',catalog.length,'tools',rows.length,'references + mutated controls',createHash('sha256').update(raw).digest('hex'))
