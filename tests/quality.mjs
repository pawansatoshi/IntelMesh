import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {quality} from '../quality.mjs'
import {server} from '../server.mjs'

const request = (task,result) => ({task:JSON.stringify(task),result:JSON.stringify(result)})
const parts = JSON.parse(execFileSync('python',['-c',
  'import sys,json;sys.path.insert(0,"tests");from quality_pairs import pairs;print(json.dumps(dict(pairs())))'
],{encoding:'utf8'}))
const seen = new Set()
for (const [name,n] of Object.entries({train:72,validation:18,test:48})) {
  assert.equal(parts[name].length,n)
  const ops = new Set()
  for (const {provenance:p} of parts[name]) {
    assert(!seen.has(p.task.operation))
    ops.add(p.task.operation)
    const {verdict,score,reason} = quality(request(p.task,p.result))
    assert.equal(verdict,p.verdict)
    assert.equal(score,p.score)
    assert.ok(reason.length)
    const exact = request({...p.task,tolerance:0},{value:p.expected,unit:p.task.unit})
    assert.equal(quality(exact).score,10)
  }
  for (const op of ops) seen.add(op)
}
assert.equal(seen.size,6)
const task = {operation:'mean',values:[-1,0,0],unit:'m',tolerance:0.000001}
const answer = {value:-0.333333,unit:'m'}
const check = (t,r) => quality(request({...task,...t},{...answer,...r})).score
assert.equal(check({},{}),10)
assert.equal(check({},{value:-0.333335}),0)
assert.equal(check({values:[0]},{value:-0.000001}),10)
assert.equal(check({operation:'median',values:[4,-7,3]},{value:3}),10)
assert.equal(check({operation:'sum',values:Array(512).fill(1000000)},{value:512000000}),10)
for (const t of [{values:[]},{values:[1.2]},{values:Array(513).fill(0)},{values:[1000001]},
  {values:['1']},{operation:'constructor'},{tolerance:-1},{tolerance:1e-7},{unit:'litre'},{extra:1}])
  assert.throws(()=>check(t,{}))
for (const r of [{value:'1'},{value:null},{value:1e10},{value:1e-7},{unit:null},{score:10}])
  assert.throws(()=>check({},r))
const app = server().listen(0,'127.0.0.1')
await once(app,'listening')
try {
  const post = data => fetch('http://127.0.0.1:'+app.address().port+'/api/quality',
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const body = request(task,answer)
  const response = await post(body)
  assert.equal(response.status,200)
  assert.deepEqual(await response.json(),quality(body))
  for (const invalid of [{...body,result:'{'},{...body,task},{...body,verdict:'fails'},{}])
    assert.equal((await post(invalid)).status,400)
} finally {app.close()}
console.log('138 Python/JS judgments and exact targets agree, boundary and HTTP checks passed')
