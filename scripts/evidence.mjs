// Project recorded evidence into the small file the website reads. Crypto price data stays out: Coinbase restricts sharing it.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const path=new URL('../web/evidence.json',import.meta.url),networkPath=new URL('../web/network.json',import.meta.url)
const read=name=>JSON.parse(readFileSync(new URL('../docs/'+name,import.meta.url)))
const d=read('phase13.json'),t=read('telegraph/discovery.json')
const contracts=d.results.map(r=>r.params.arguments.intent).filter(name=>name!=='CRYPTO_PRICE_USD').map(name=>{
  const {n,p50_ms}=d.loopback.find(x=>x.name===name),now=t.intents.find(x=>x.intent===name),best=now.top.find(x=>x.rank===1)
  return {name,n,p50_ms,miners:now.miners,leader:best?.miner??null,score:best?.score??null}
})
const second=read('telegraph/epoch-259.json'),miners=[]
const at=name=>{const i=miners.indexOf(name);return i<0?miners.push(name)-1:i},top=i=>(i?.top??[]).map(x=>[at(x.miner),x.score])
const network=JSON.stringify({epochs:[t,second].map(e=>({epoch:e.epoch,at:e.started_at,run:e.run})),
  intents:second.intents.map(i=>[i.intent,i.kind,i.miners,top(t.intents.find(x=>x.intent===i.intent)),top(i)]),miners})+'\n'
const text=JSON.stringify({at:d.at,run:d.run,market:{at:t.started_at,epoch:t.epoch,run:t.run},contracts,
  pairs:d.pairs.filter(p=>['EUR','GBP','JPY','INR'].includes(p.key)).map(({key,bps,limit})=>({key,bps,limit}))})+'\n'
if(process.argv[2]==='--check'){assert.equal(readFileSync(path,'utf8'),text);assert.equal(readFileSync(networkPath,'utf8'),network);console.log('PASS website evidence matches the recorded measurements')}
else{writeFileSync(path,text);writeFileSync(networkPath,network)}
