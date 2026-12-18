// Verify Python labels and references independently using the deployed calculation logic.
import {execFileSync} from 'node:child_process'
import {run} from '../web/core.mjs'
import assert from 'node:assert/strict'

const rows=execFileSync('python3',['tests/regression_pairs.py'],{encoding:'utf8'}).trim().split('\n').map(JSON.parse)
assert.equal(rows.length,120)
let mutations=0
for(const {prompt,chosen,rejected,truth} of rows){
  const [,names,a,b]=/^Tests in order: ([a-z, ]+)\. Pass=1\. Baseline (\[[01, ]+\]), current (\[[01, ]+\])\./.exec(prompt)
  const tests=names.split(', '),before=JSON.parse(a),after=JSON.parse(b)
  const result=run('suite',{tests,before,after})
  const failed=tests.filter((_,i)=>!after[i])
  const indices=items=>'['+items.map(name=>tests.indexOf(name)).join(', ')+']'
  assert.equal(truth,'Newly failing indices (zero-based): '+indices(result.failing_tests)+'. Current failing indices: '+indices(failed)+'.')
  const describe=items=>items.join(', ')||'none'
  const answer=result.failing_tests.length+' new failures. Current failures: '+describe(failed)+'. Regressions: '+describe(result.failing_tests)+'.'
  assert.equal(answer,chosen)
  assert.notEqual(answer,rejected)
  for(let i=0;i<tests.length;i++){
    const changed=after.with(i,1-after[i])
    const next=run('suite',{tests,before,after:changed})
    assert.equal(next.failing_tests.includes(tests[i]),Boolean(before[i]&&after[i]))
    assert.deepEqual(next.failing_tests.filter(t=>t!==tests[i]),result.failing_tests.filter(t=>t!==tests[i]))
    mutations++
  }
}
console.log('PASS',rows.length,'synthetic pairs, independent truth and label checks,',mutations,'single-bit changes')
