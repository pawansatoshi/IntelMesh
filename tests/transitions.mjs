// Public synthetic input-loss experiments. Neither execution is a historical build.
import {readFileSync} from 'node:fs'
import {run} from '../web/core.mjs'
import assert from 'node:assert/strict'

for(const line of readFileSync(0,'utf8').trim().split('\n')){
  const {id,tool,input,expected}=JSON.parse(line)
  const field={spread:'mean',trend:'slope',poly:'value',budget:'maximum',area:'area'}[tool]
  // Simulate dropping the final record (or constant coefficient) during import.
  const shortened=Object.fromEntries(Object.entries(input).map(([k,v])=>[k,Array.isArray(v)?v.slice(0,-1):v]))
  const reference=expected[field],clean=run(tool,input)[field],altered=run(tool,shortened)[field]
  const agrees=x=>Math.abs(x-reference)<=1e-9*Math.max(1,Math.abs(reference))
  assert(agrees(clean))
  console.log(JSON.stringify({id,tool,field,reference,clean,altered,changed:!agrees(altered)}))
}
