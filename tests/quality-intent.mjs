import assert from 'node:assert/strict'
import {readText} from '../upstream.mjs'
const family='TASK_EXECUTION_QUALITY'
const source='https://devnode.telegraphprotocol.com/engine/v1/intents/'+family+'_GENERAL'
const response=await fetch(source,{redirect:'error',signal:AbortSignal.timeout(12000)})
assert.equal(response.status,200)
const {request,response:answer,adapter_registration:adapter,class:kind}=JSON.parse(await readText(response,262144))
console.log('QUALITY',JSON.stringify({source,checked:new Date().toISOString(),kind,request,answer,adapter}))
assert.equal(kind,'judgment')
assert.equal(adapter.register_on,family)
assert.equal(adapter.tested_as,kind)
assert.equal(adapter.serves_intent,true)
assert.deepEqual(request.params.map(x=>x.name).sort(),['result','task'])
assert.deepEqual(answer.fields.map(x=>x.name).sort(),['reason','score','verdict'])
assert.ok(request.params.every(x=>x.required && x.type==='string'))
const fields=Object.fromEntries(answer.fields.map(x=>[x.name,x]))
assert.deepEqual(fields.verdict.allowed.slice().sort(),['fails','partially_satisfies','satisfies'])
assert.equal(fields.reason.type,'string')
assert.equal(fields.score.type,'number')
assert.deepEqual(fields.score.range,[0,10])
