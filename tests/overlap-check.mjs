import assert from 'node:assert/strict'
import {overlap} from './overlap.mjs'
const block=(d,v)=>"<Cube time='2026-12-"+d+"'><Cube currency='USD' rate='"+v+"'/></Cube>"
const feed=async()=>new Response(block(18,2)+block(17,1.25)+block(16,1.2))
const sample=await overlap([{d:'2026-12-17'},{d:'2026-12-16'}],'2026-12-18',feed)
assert.equal(sample.date,'2026-12-17')
const fx=await sample.market('/api/convert',new URLSearchParams('from_currency=USD&to_currency=EUR&amount=100'))
assert.equal(fx.reference_date,sample.date)
assert.equal(fx.converted_amount,80)
await assert.rejects(overlap([], '2026-12-18',feed))
await assert.rejects(overlap([{d:'2026-12-17'}],'2026-12-28',feed))
await assert.rejects(overlap([{d:'2026-12-17'}],'2026-12-18',async()=>new Response(block(17,2)+block(17,3))))
console.log('PASS newest common date, missing, stale and conflicting history')
