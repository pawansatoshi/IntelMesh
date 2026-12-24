import {readText} from '../upstream.mjs'
import {research} from '../research.mjs'
import assert from 'node:assert/strict'
const bytes=new TextEncoder().encode('20°C')
const stream=new ReadableStream({start(c){
  c.enqueue(bytes.slice(0,3))
  c.enqueue(bytes.slice(3))
  c.close()
}})
assert.equal(await readText(new Response(stream),5),'20°C')
await assert.rejects(readText(new Response(bytes),4),{status:502})
await assert.rejects(readText(new Response(bytes.slice(0,3)),5),{status:502})
await assert.rejects(readText(new Response(null),1),{status:502})
let cancelled=false
const tooLarge=new ReadableStream({pull(c){c.enqueue(bytes)},cancel(){cancelled=true}})
await assert.rejects(readText(new Response(tooLarge,{headers:{'Content-Length':'1'}}),8),{status:502})
assert(cancelled)
const source=research(async()=>Response.json({message:{'total-results':0,items:[{title:['Wrong'],DOI:'10.1000/test'}]}}))
await assert.rejects(source('/api/papers',new URLSearchParams({query:'example'})),{status:502})
console.log('PASS bounded source reads, cancellation, UTF-8 and inconsistent search counts')
