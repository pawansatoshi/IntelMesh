import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {run} from '../web/core.mjs'
const trials=JSON.parse(readFileSync(0,'utf8'))
console.log(JSON.stringify(trials.map(({tool,input,altered,field,expected,bad})=>{
  const values=[run(tool,input)[field],run(tool,altered)[field]]
  for(const [i,target] of [expected,bad].entries())
    assert(Math.abs(values[i]-target)<=1e-9*Math.max(1,Math.abs(target)))
  return values
})))
