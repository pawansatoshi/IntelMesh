// Opt-in comparison of two secondary indexes. They may share upstream metadata.
import assert from 'node:assert/strict'
import {readText} from '../upstream.mjs'
import {research} from '../research.mjs'
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
function check(doi,title,rows){
  const candidates=rows.filter(([id])=>typeof id==='string'&&id.toLowerCase()===doi)
  if(!candidates.length)return 'missing'
  if(!normalize(title)||!candidates.some(([,s])=>typeof s==='string'&&normalize(s)===normalize(title)))return 'different'
  return 'match'
}
assert.equal(check('10.1/a','A-B.',[['10.1/A','A B']]),'match')
assert.equal(check('10.1/a','A-B.',[['10.1/B','A B']]),'missing')
assert.equal(check('10.1/a','A-B.',[['10.1/A','A C']]),'different')
async function compare(index,ids){
  const open=index==='openalex'
  const url=new URL(open?'https://api.openalex.org/works':'https://www.ebi.ac.uk/europepmc/webservices/rest/search')
  url.search=new URLSearchParams(open?{filter:'doi:'+ids.join('|'),select:'doi,title'}:
    {query:ids.map(x=>'DOI:"'+x+'"').join(' OR '),format:'json',pageSize:'25'})
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error('HTTP '+r.status)
  const data=JSON.parse(await readText(r,300000))
  const results=open?data.results:data.resultList.result
  return results.map(x=>[x.doi?.replace(/^https?:\/\/doi.org\//i,''),x.title])
}
if(process.env.PUBLIC_RESEARCH==='yes'){
  const lookup=research()
  for(const query of ['solar cell efficiency','protein structure prediction']){
    const start=performance.now()
    try{
      const result=await lookup('/api/papers',new URLSearchParams({query}))
      const ms=Math.round(performance.now()-start)
      const ids=result.dois
      assert(ids.length>0&&ids.length<=5&&ids.every(x=>/^10\.\d{4,9}\/[a-z0-9_.()/-]+$/.test(x)))
      const indexes={}
      for(const index of ['openalex','europepmc']){
        try{
          const rows=await compare(index,ids)
          indexes[index]=ids.map((doi,i)=>check(doi,result.paper_titles[i],rows))
        }catch(e){indexes[index]=/^HTTP \d+$/.test(e.message)?e.message:'unavailable'}
      }
      console.log('PAPER_INDEX',JSON.stringify({query,ms,ids,indexes}))
    }catch{console.log('PAPER_INDEX',JSON.stringify({query,status:'source or identifier unavailable'}))}
    await new Promise(resolve=>setTimeout(resolve,1200))
  }
}
