// Project recorded evidence into the small file the website reads. Crypto price data stays out: Coinbase restricts sharing it.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const path=new URL('../web/evidence.json',import.meta.url),networkPath=new URL('../web/network.json',import.meta.url)
const read=name=>JSON.parse(readFileSync(new URL('../docs/'+name,import.meta.url)))
const d=read('phase13.json'),t=read('telegraph/discovery.json')
const contracts=d.results.map(r=>r.params.arguments.intent).filter(name=>name!=='CRYPTO_PRICE_USD').map(name=>{
  const {n,p50_ms}=d.loopback.find(x=>x.name===name)
  return {name,n,p50_ms}
})
const second=read('telegraph/epoch-259.json'),miners=[]
const at=name=>{const i=miners.indexOf(name);return i<0?miners.push(name)-1:i},top=i=>(i?.top??[]).map(x=>[at(x.miner),x.score])
const network=JSON.stringify({epochs:[t,second].map(e=>({epoch:e.epoch,at:e.started_at,run:e.run})),
  intents:second.intents.map(i=>[i.intent,i.kind,i.miners,top(t.intents.find(x=>x.intent===i.intent)),top(i)]),miners})+'\n'
// Questions paid for with test USDC. The payer is the owner's wallet, so it stays out. So does the crypto price: its reference may not be shown.
const paid=read('telegraph/paid-run-2026-12-23T2302Z.json')
const plain={CRYPTO_PRICE_USD:()=>['Bitcoin price in US dollars','Not shown, because the reference may not be republished','Coinbase, within 1%'],
  CURRENCY_EXCHANGE_CONVERT:a=>[a.params.amount+' '+a.params.from_currency+' in '+a.params.to_currency,a.answer.converted_amount+' '+a.params.to_currency,a.comparison.reference.toFixed(4)+' '+a.params.to_currency+', European Central Bank. The provider used the same rates, so this confirms its arithmetic only'],
  WEATHER_CHECK_TEMPERATURE:a=>['Temperature now in '+a.params.location,a.answer.temperature_c+' °C',a.comparison.reference+' °C, US National Weather Service'],
  ONCHAIN_METRIC_VERIFY_GENERAL:a=>['Ether held by one contract at block '+a.params.block,a.answer.balance_gwei.toLocaleString('en')+' gwei','The same balance from two Ethereum nodes, within 1 gwei'],
  ACADEMIC_SEARCH_GENERAL:a=>['Papers on '+a.params.query,a.answer.paper_titles.length+' papers','Crossref: '+a.comparison.registered.filter(Boolean).length+' of '+a.comparison.registered.length+' DOIs exist, because the answer gave PubMed links instead']}
const receipts={at:paid.started_at,run:paid.run,before:Number(paid.spend.before_usd),after:Number(paid.spend.after_usd),
  asks:paid.asks.map(a=>{const [question,answer,reference]=plain[a.intent](a);return {intent:a.intent,question,answer,reference,agrees:a.comparison.within,miner:a.miner.replace(/ \(id \d+\)$/,''),ms:a.latency_ms,epoch:a.receipt.epoch_id,receipt:a.receipt.receipt_hash,signal:a.signalHash}}),
  named:paid.miner_answers.flatMap(q=>q.answers.map(a=>({intent:q.intent,about:q.params.cve_id??(q.params.country?'Unemployment in '+q.params.country+', '+q.params.year:'One named paper'),miner:a.asked_miner,
    said:typeof a.answer?.rate_pct==='number'?a.answer.rate_pct+'%':typeof a.answer?.cvss_base_score==='number'?a.answer.cvss_base_score+' out of 10':a.answer?.paper_titles?.length?'Other papers, not this one':null})))}
const text=JSON.stringify({receipts,at:d.at,run:d.run,contracts,
  pairs:d.pairs.filter(p=>['EUR','GBP','JPY','INR'].includes(p.key)).map(({key,bps,limit})=>({key,bps,limit}))})+'\n'
if(process.argv[2]==='--check'){assert.equal(readFileSync(path,'utf8'),text);assert.equal(readFileSync(networkPath,'utf8'),network);console.log('PASS website evidence matches the recorded measurements')}
else{writeFileSync(path,text);writeFileSync(networkPath,network)}
