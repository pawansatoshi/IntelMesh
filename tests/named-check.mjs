import {execFileSync} from 'node:child_process'
import {run} from '../web/core.mjs'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const hashes={
  train:'8f621d601cae22965b26dc331abfb087e41c5d3d1bd83f3e30d78928e7f1de0d',
  validation:'9feddf3a2c289b345eabe8513b4e56edbe5c58c03baa6a369488bee7f6b6cd97',
  test:'9c1a500bd31f17099d92e98f38cd4a6a6c13c66ccdcdb188056ea3daa46f1d08'
}
const root=mkdtempSync(join(tmpdir(),'intelmesh-pairs-'))
try{
  execFileSync('python3',['tests/named_reports.py',join(root,'pairs')])
  let n=0
  for(const [split,digest] of Object.entries(hashes)){
    const raw=readFileSync(join(root,'pairs',split+'.jsonl'))
    assert.equal(createHash('sha256').update(raw).digest('hex'),digest)
    for(const row of raw.toString().trim().split('\n').map(JSON.parse)){
      const [,a,b]=/^Failures before: ([a-z, ]+)\. Failures now: ([a-z, ]+)\./.exec(row.prompt)
      const old=a.split(', '),now=b.split(', ')
      const tests=[...new Set([...old,...now])].sort()
      const flags=list=>tests.map(t=>Number(!list.includes(t)))
      const newly=run('suite',{tests,before:flags(old),after:flags(now)}).failing_tests
      const persistent=now.filter(t=>!newly.includes(t)).sort()
      assert.equal(row.truth,now.map(t=>t+' previously '+(newly.includes(t)?'passed':'failed')+' and now fails.').join(' '))
      assert.equal(row.chosen,'New failures: '+newly.join(', ')+'. Persistent failures: '+persistent.join(', ')+'.')
      assert.notEqual(row.chosen,row.rejected)
      const tokens=s=>s.match(/[a-z]+/gi).sort()
      assert.deepEqual(tokens(row.chosen),tokens(row.rejected))
      n++
    }
  }
  assert.equal(n,120)
  console.log('PASS',n,'named labels, references, matching token multisets and three frozen split hashes')
}finally{rmSync(root,{recursive:true,force:true})}
