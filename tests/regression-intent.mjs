// Public metadata GET only, no queries to miners.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readText} from '../upstream.mjs'
const family='REGRESSION_VERIFY'
const intent=family+'_GENERAL'
const fields=JSON.parse(readFileSync('contracts.json')).fields.find(v=>v.name===intent)
const source='https://devnode.telegraphprotocol.com/engine/v1/intents/'+intent
const response=await fetch(source,{redirect:'error',signal:AbortSignal.timeout(12000)})
assert.equal(response.status,200)
const {request,response:answer,adapter_registration:adapter,class:kind}=JSON.parse(await readText(response,262144))
console.log('METADATA',JSON.stringify({source,checked:new Date().toISOString(),kind,request,answer,adapter}))
assert.equal(kind,'judgment')
assert.equal(adapter.register_on,family)
assert.equal(adapter.tested_as,kind)
assert.equal(adapter.serves_intent,true)
assert.deepEqual(request.params.map(x=>x.name).sort(),fields.params.sort())
assert.deepEqual(answer.fields.map(x=>x.name).sort(),fields.answer.sort())
