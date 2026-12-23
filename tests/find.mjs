import assert from 'node:assert/strict'
import {catalog,run} from '../web/core.mjs'
import {understand} from '../web/find.mjs'
const first=q=>understand(q,catalog)[0]
const expect=(q,id,input)=>{const r=first(q);assert.equal(r?.id,id,q);assert.deepEqual(r.input,input,q);if(r.kind==='tool'&&input)run(id,input)}
expect('32 F to C','temperature',{value:32,from:'F',to:'C'})
expect('what is -40 celsius in fahrenheit?','temperature',{value:-40,from:'C',to:'F'})
expect('mean of 11, 18, 15, 19, 24','spread',{values:[11,18,15,19,24]})
expect('median -2.5 4 9','spread',{values:[-2.5,4,9]})
expect('average of 1,2,3','spread',{values:[1,2,3]})
expect('trend 12, 18, 15','trend',{x:[1,2,3],y:[12,18,15]})
expect('3x + 2y = 12 and x - y = -1','linear',{a:3,b:2,e:12,c:1,d:-1,f:-1})
expect('angle between 2, 3 and 4, 1','angle',{a:[2,3],b:[4,1]})
// Public facts are the server's to route, so no local tool may claim them.
for(const q of ['100 USD to INR','bitcoin price','temperature in Denver','papers on perovskite solar cells','0x'+'aB'.repeat(20)])assert(!understand(q,catalog)[0]?.input,q)
expect('knapsack','budget',undefined)
for(const q of ['','   ','zzzz','100 USD to USD','0x1234','weather in Paris'])assert(!understand(q,catalog)[0]?.input,q)
assert.equal(first('zzzz'),undefined)
for(const t of catalog)assert(understand(t.title,catalog).some(r=>r.kind==='tool'&&r.id===t.id),t.title)
const began=performance.now();understand('9'.repeat(200)+' x'.repeat(100),catalog);assert(performance.now()-began<100)
console.log('PASS question matching for 15 tools and refusals')
