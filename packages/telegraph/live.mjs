// Live checks against the Telegraph test network. Writes one JSON evidence file.
//   node live.mjs free out.json   discovery only, no key
//   node live.mjs schemas out.json  free, adds the request and answer fields of every open intent
//   node live.mjs paid out.json   five routed asks compared with sources outside Telegraph, then five questions
//                                 put to two miners each. At most $0.05 an ask and $0.55 a run
//   node live.mjs ours out.json   our own active miners by name, one question each unless a record in docs/telegraph
//                                 holds an answer from them. At most $0.05 an ask and $0.65 a run
//   node live.mjs rehearse out.json  free, the same questions sent straight to our address
//   node live.mjs judged out.json   one question in words for each registered adapter family of ours, at most $0.10 a run
import assert from 'node:assert/strict'
import {mkdtempSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {connect} from 'node:tls'
import {join} from 'node:path'
import {telegraph,paramProblems} from './client.mjs'
import {markets} from '../../markets.mjs'
import {weather} from '../../weather.mjs'
import {ethereum} from '../../ethereum.mjs'
import {miners} from '../../miners/index.mjs'

const [mode,out]=process.argv.slice(2)
assert(['free','schemas','paid','rehearse','ours','judged'].includes(mode)&&out,'Usage: node live.mjs free|schemas|paid|rehearse|ours|judged out.json')
const NODE='https://devnode.telegraphprotocol.com',WORKER='https://intelmesh.pawansatoshi.workers.dev',WALLET='0x58d1694d46b991d5b57f9675ac966b8db8de8411'
const get=async url=>{
  const r=await fetch(url,{signal:AbortSignal.timeout(30_000)})
  assert(r.ok,`HTTP ${r.status} from ${new URL(url).hostname}`)
  return r.json()
}
const MAX_ASK_USD=.05
const evidence={level:'network',mode,network:'Telegraph testnet, Ethereum Sepolia',started_at:new Date().toISOString(),
  commit:process.env.GITHUB_SHA??null,
  run:process.env.GITHUB_RUN_ID?`https://github.com/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`:null}

async function free(client){
  const names=(await client.findIntents()).data
  // Same node, but read without the MCP server: checks our client and the package, not the network's own claims.
  const direct=(await get(`${NODE}/engine/v1/intents`)).intents
  const board=(await client.ranking(undefined,3)).data
  const raw=await get(`${NODE}/leaderboard/miners?limit=3`)
  const same=board.epoch===raw.epoch
  const leaders=rows=>(rows??[]).map(r=>r.miner??r.miner_slug)
  const ranked=typeof board.intents==='object'?board.intents:{}
  const mismatches=same?Object.keys({...ranked,...raw.intents}).filter(k=>leaders(ranked[k]).join()!==leaders(raw.intents[k]).join()):null
  const samples=[]
  for(const name of ['WEATHER_CHECK_TEMPERATURE','CRYPTO_PRICE_USD','CURRENCY_EXCHANGE_CONVERT','ONCHAIN_METRIC_VERIFY_GENERAL','ACADEMIC_SEARCH_GENERAL','WEATHER_FORECAST_GENERAL']){
    const {data,meta}=await client.intent(name)
    samples.push({intent:name,kind:data.kind,miners:data.miners,params:data.params,answer_fields:data.answer_fields,at:meta.at,latency_ms:meta.latencyMs})
  }
  Object.assign(evidence,{
    checks:{intents_match_direct_read:names.count===direct.length,same_epoch:same,ranking_mismatches:mismatches},
    epoch:board.epoch,next_ranking_in:board.next_ranking_in,samples,
    intents:direct.map(i=>({intent:i.intent_name,kind:i.class??null,miners:i.miner_count,top:ranked[i.intent_name]??[]}))
  })
  if(mode==='schemas'){
    evidence.schemas=[]
    // Open means that miners serve it but none is ranked, or the best score is under 0.5.
    for(const i of evidence.intents.filter(i=>i.miners&&!(i.top[0]?.score>=.5))){
      const d=await get(`${NODE}/engine/v1/intents/${encodeURIComponent(i.intent)}`)
      evidence.schemas.push({intent:i.intent,kind:d.class,description:direct.find(x=>x.intent_name===i.intent)?.description,
        params:(d.request?.params??[]).map(p=>[p.name,p.type,!!p.required]),fields:(d.response?.fields??[]).map(f=>[f.name,f.type]),
        adapter:d.adapter_registration??null})
      await new Promise(r=>setTimeout(r,150))
    }
  }
  assert(evidence.checks.intents_match_direct_read,'Intent count differs from the direct read')
  assert(!mismatches?.length,`Ranking differs from the direct read: ${mismatches}`)
}

const near=(value,reference,tolerance)=>({value,reference,tolerance,difference:Math.abs(value-reference),within:Number.isFinite(value)&&Math.abs(value-reference)<=tolerance})
const price=markets(),observe=weather(),chain=ethereum()
const WETH='0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2'
async function plan(){
  // The block is fixed first, so the network and the reference read the same state.
  const state=await chain({chain:1,address:WETH,block:'finalized',metric:'balance'}).catch(()=>null)
  return [
    {intent:'CRYPTO_PRICE_USD',params:{symbol:'BTC'},check:async a=>{
      const r=await price('/api/price',new URLSearchParams({symbol:'BTC'}))
      return {source:r.source,...near(Number(a.price_usd),r.price_usd,r.price_usd*.01)}}},
    {intent:'CURRENCY_EXCHANGE_CONVERT',params:{from_currency:'USD',to_currency:'EUR',amount:100},check:async a=>{
      const r=await price('/api/convert',new URLSearchParams({from_currency:'USD',to_currency:'EUR',amount:'100'}))
      return {source:r.source,reference_date:r.reference_date,...near(Number(a.converted_amount),r.converted_amount,r.converted_amount*.01)}}},
    {intent:'WEATHER_CHECK_TEMPERATURE',params:{location:'Boston'},check:async a=>{
      const r=await observe('Boston')
      return {source:r.source,observed_at:r.observed_at,...near(Number(a.temperature_c),r.temperature_c,2)}}},
    ...(state?[{intent:'ONCHAIN_METRIC_VERIFY_GENERAL',params:{address:WETH,block:state.block,chain:'ethereum',metric:'balance'},check:async a=>
      ({source:state.sources,...near(Number(a.balance_gwei),Number(state.balance_gwei),1)})}]:[]),
    {intent:'ACADEMIC_SEARCH_GENERAL',params:{query:'CRISPR base editing off-target effects'},check:async a=>{
      const dois=(Array.isArray(a.dois)?a.dois:[]).slice(0,5)
      const found=await Promise.all(dois.map(d=>fetch('https://api.crossref.org/works/'+encodeURIComponent(d),{signal:AbortSignal.timeout(15_000)}).then(r=>r.ok,()=>null)))
      return {source:'https://api.crossref.org',dois,registered:found,within:dois.length>0&&found.every(x=>x===true),note:'Checks that the DOIs exist, not that they are relevant'}}}
  ]
}
// The same question goes to two miners, so evaluators can score real answers side by side.
// A named miner takes only the parameters in the schema, not a written question.
const COMPARED=[
  {intent:'ACADEMIC_SEARCH_GENERAL',params:{query:'Reversible multi-agent reasoning for knowledge-enhanced multi-hop QA, EMNLP 2025. Give the title and DOI.'}},
  {intent:'MACRO_ECONOMIC_INDICATOR_GENERAL',params:{indicator:'unemployment rate',country:'Kenya',year:2019}},
  ...['CVE-2021-44228','CVE-2023-4911','CVE-2024-3094'].map(cve_id=>({intent:'VULNERABILITY_TRIAGE_GENERAL',params:{cve_id}}))
]
async function compareMiners(client){
  evidence.miner_answers=[]
  for(const {intent,params} of COMPARED){
    const group={intent,params,answers:[]}
    evidence.miner_answers.push(group)
    try{
      const {params:schema,answer_fields}=(await client.intent(intent)).data
      const {miners}=(await client.miners({intent,limit:100})).data
      const chosen=miners.filter(m=>m.price_usd<=MAX_ASK_USD).slice(0,2)
      Object.assign(group,{schema,answer_fields,listed:miners.length})
      if(chosen.length<2)group.note=`Only ${chosen.length} miner within the price limit`
      for(const {slug,rank,score,price_usd} of chosen){
        const row={asked_miner:slug,rank,score,price_usd}
        group.answers.push(row)
        try{Object.assign(row,await client.askMiner({miner:slug,intent,params}))}
        catch(error){row.error={code:error.code,message:error.message,may_be_billed:!!error.mayBeBilled}}
      }
    }catch(error){group.error=error.message}
  }
}
async function paid(client){
  evidence.asks=[]
  const before=(await client.account()).data
  const usd=before.balance.spendable_usd
  assert(Number(usd)>=MAX_ASK_USD,`The key works, but the account has $${usd} to spend. Nothing was asked`)
  for(const {intent,params,check} of await plan()){
    const row={intent,params}
    evidence.asks.push(row)
    try{
      const {meta,...result}=await client.ask({intent,params})
      Object.assign(row,result,{at:meta.at,latency_ms:meta.latencyMs})
      try{row.comparison=await check(result.answer&&typeof result.answer==='object'?result.answer:{})}
      catch(error){row.comparison={unavailable:error.message}}
    }catch(error){row.error={code:error.code,message:error.message,may_be_billed:!!error.mayBeBilled}}
  }
  await compareMiners(client)
  const after=(await client.account()).data
  const answered=evidence.asks.filter(a=>!a.error)
  const byMiner=evidence.miner_answers.flatMap(g=>g.answers).filter(a=>!a.error)
  evidence.spend={before_usd:before.balance.spendable_usd,after_usd:after.balance.spendable_usd,reported_cost_usd:[...answered,...byMiner].reduce((s,a)=>s+(a.costUsd??0),0)}
  evidence.summary={asked:evidence.asks.length,answered:answered.length,complete:answered.filter(a=>a.complete).length,
    agreed:answered.filter(a=>a.comparison?.within).length,compared:answered.filter(a=>a.comparison&&!a.comparison.unavailable).length,
    miner_answers:byMiner.length}
  assert(answered.length||byMiner.length,'No ask returned an answer')
}

// True when two answers agree on every field, allowing 2% on numbers that move between the two calls.
const agrees=(a,b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<=Math.abs(b)*.02:
  a&&b&&typeof a==='object'&&typeof b==='object'?[...new Set([...Object.keys(a),...Object.keys(b)])].every(k=>agrees(a[k],b[k])):(a??null)===(b??null)
// One question a business would really ask of each type, with a source to compare with. `mission` is set only where Telegraph's
// mission catalogue lists the type. `same` marks a check that reads the publisher we read, which proves delivery and not the fact.
const past=days=>new Date(Date.now()-days*86400000).toISOString().slice(0,10)
const same='The same publisher that our service reads, so this checks delivery, not the fact'
const nvd=async(id,score)=>{
  const c=(await get('https://services.nvd.nist.gov/rest/json/cves/2.0?cveId='+id)).vulnerabilities[0].cve.metrics
  const m=(c.cvssMetricV31??c.cvssMetricV30).find(x=>x.type==='Primary')??(c.cvssMetricV31??c.cvssMetricV30)[0]
  return {source:'US National Vulnerability Database, read directly',note:same,...near(Number(score),m.cvssData.baseScore,.05)}
}
const usd=async(currency,rate,factor=1)=>({source:'open.er-api.com daily rate',...near(Number(rate),(await get('https://open.er-api.com/v6/latest/USD')).rates[currency]*factor,.01*factor*(await get('https://open.er-api.com/v6/latest/USD')).rates[currency])})
const openMeteo=async(lat,lon)=>(await get(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,wind_gusts_10m&forecast_hours=24`)).hourly
const MISSION={
  MACRO_ECONOMIC_INDICATOR_GENERAL:{mission:'Institutional Markets',why:'Labour market input for a country risk review',params:{indicator:'unemployment rate',country:'Germany',year:2024},check:async a=>{
    const [,rows]=await get('https://api.worldbank.org/v2/country/DEU/indicator/SL.UEM.TOTL.ZS?format=json&date=2024')
    return {source:'World Bank, read directly',note:same,...near(Number(a.rate_pct),rows[0].value,.05)}}},
  WEATHER_FORECAST_VERIFY_GENERAL:{mission:'Commodities',why:'Recorded weather at a grain trading hub, to check an earlier forecast',params:{location:'Chicago',date:past(4)},check:async a=>{
    const [day]=(await get(`https://mesonet.agron.iastate.edu/api/1/daily.json?station=ORD&network=IL_ASOS&date=${past(4)}`)).data
    const c=f=>(f-32)/1.8
    return {source:"Iowa Environmental Mesonet, O'Hare airport",note:'Clock day there, solar day in our answer',high:near(Number(a.temp_max_c),c(day.max_tmpf),2),low:near(Number(a.temp_min_c),c(day.min_tmpf),2)}}},
  CVE_LOOKUP_CVSS:{why:'Severity of a firewall flaw, to set its place in a patch plan',params:{cve_id:'CVE-2024-3400'},words:'What is the CVSS v3 base score of CVE-2024-3400?',check:a=>nvd('CVE-2024-3400',a.cvss_score)},
  VULNERABILITY_TRIAGE_GENERAL:{mission:'Web3 Native & DeFi',why:'Severity of a VPN gateway flaw at a custody provider, to decide whether to patch now',params:{cve_id:'CVE-2024-21762'},check:a=>nvd('CVE-2024-21762',a.cvss_base_score)},
  FX_NOW_EUR:{mission:'Institutional Markets',why:'Euro rate to value a dollar position',params:{currency:'EUR'},check:a=>usd('EUR',a.rate)},
  FX_NOW_SEK:{mission:'Commodities',why:'Krona rate to price a Swedish timber order quoted in dollars',params:{currency:'SEK'},check:a=>usd('SEK',a.rate)},
  CURRENCY_EXCHANGE_CONVERT:{why:'Rupee cost of a 12,500 dollar supplier invoice',params:{from_currency:'USD',to_currency:'INR',amount:12500},check:a=>usd('INR',a.converted_amount,12500)},
  DNS_RECORD_LOOKUP_GENERAL:{why:'Whether a payment provider accepts mail at its domain, before invoices are sent there',params:{name:'stripe.com',record_type:'MX'},check:async a=>{
    const found=((await get('https://dns.google/resolve?name=stripe.com&type=MX')).Answer??[]).some(r=>r.type===15)
    return {source:'Google Public DNS',value:a.has_record,reference:found,within:a.has_record===found}}},
  SSL_VERIFICATION_CERT:{why:'Whether a payment service can be trusted before connecting a shop to it',params:{host:'api.stripe.com'},check:async a=>{
    const trusted=await new Promise(done=>{const c=connect({host:'api.stripe.com',port:443,servername:'api.stripe.com',timeout:15_000},()=>{done(c.authorized);c.end()});c.on('error',()=>done(false));c.on('timeout',()=>{done(null);c.destroy()})})
    return {source:'Direct TLS connection from the test runner',value:a.certificate_valid,reference:trusted,within:a.certificate_valid===trusted}}},
  CORPORATE_REGISTRY_LOOKUP_GENERAL:{mission:'Asset Management',why:'Identity of an issuer before it enters a portfolio',params:{company:'Novo Nordisk A/S',jurisdiction:'Denmark'},check:async a=>{
    const [r]=(await get('https://api.gleif.org/api/v1/lei-records?filter[entity.legalName]=NOVO%20NORDISK%20A%2FS&filter[entity.legalAddress.country]=DK')).data
    return {source:'GLEIF legal entity register',value:[a.legal_name,a.registration_id,a.active],reference:[r.attributes.entity.legalName.name,r.attributes.entity.registeredAs,r.attributes.lei,r.attributes.entity.status]}}},
  VENDOR_VERIFY_GENERAL:{mission:'Business & Commerce',why:'Tax number of a supplier, before its invoice is paid',params:{vendor:'Google Ireland Limited',vat_number:'IE6388047V'},check:async a=>{
    const r=await get('https://ec.europa.eu/taxation_customs/vies/rest-api/ms/IE/vat/6388047V')
    return {source:'European Commission VIES, read directly',note:same,value:[a.valid,a.registered_name],reference:[r.isValid,r.name],within:a.valid===r.isValid}}},
  GRID_POWER_PRICE_GENERAL:{mission:'Mining & Power',why:'Power cost of one evening hour in southern California, for a mining site',params:{node_or_zone:'SP15',interval_start:past(2)+'T02:00:00Z'}},
  STORM_ALERT_GENERAL:{why:'Wind risk at a container port in the next day',params:{location:'Miami, Florida',window_hours:24},check:async a=>
    ({source:'Open-Meteo forecast',note:'Two forecasts can differ, so this is a plausibility check',...near(Number(a.peak_gust_kmh),Math.max(...(await openMeteo(25.77,-80.19)).wind_gusts_10m),15)})},
  WEATHER_FORECAST_GENERAL:{why:'Frost risk for concrete work in the next day',params:{location:'Boston, US',window_hours:24},check:async a=>{
    const t=(await openMeteo(42.36,-71.06)).temperature_2m
    return {source:'Open-Meteo forecast',note:'Two forecasts can differ, so this is a plausibility check',high:near(Number(a.temp_max_c),Math.max(...t),3),low:near(Number(a.temp_min_c),Math.min(...t),3)}}},
  WALLET_BALANCE_CHECK_GENERAL:{why:'Ether held by the staking deposit contract, for a staking report',params:{address:'0x00000000219ab540356cBB839Cbe05303d7705Fa',chain:'ethereum'},check:async a=>{
    const r=await fetch('https://ethereum-rpc.publicnode.com',{method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(30_000),body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_getBalance',params:['0x00000000219ab540356cBB839Cbe05303d7705Fa','latest']})})
    const eth=Number(BigInt((await r.json()).result)/10n**12n)/1e6
    return {source:'A public Ethereum node, read directly',...near(Number(a.balance),eth,eth*.001)}}},
  ACADEMIC_SEARCH_GENERAL:{mission:'Healthcare & Life Sciences',why:'Recent evidence for a review of a weight-loss medicine',params:{query:'semaglutide cardiovascular outcomes in people with obesity without diabetes'},check:async a=>{
    const doi=a.dois?.[0],w=doi&&(await get('https://api.crossref.org/works/'+encodeURIComponent(doi))).message
    return {source:'Crossref, first paper listed',value:[doi??null,a.paper_titles?.[0]??null],reference:[w?.DOI??null,w?.title?.[0]??null]}}}}
// Two questions in words for the families of our adapters. Ranking several flaws does not fit the published input, so words are the only way.
const JUDGED={
  VULNERABILITY_TRIAGE_GENERAL:{why:'Order of work for a security team with one maintenance window',question:'Which of these should we patch first on internet-facing systems, and in what order: CVE-2024-3400, CVE-2023-4863, CVE-2024-3094?'},
  EVENT_OUTCOME_RESOLUTION_GENERAL:{why:'Settling a contract that depends on a central bank decision',question:'Did the US Federal Reserve change the target range for the federal funds rate at its meeting in December 2026?'}}
async function compare(row,check,answer){
  if(!check){row.comparison={unavailable:'No free second source found'};return}
  try{row.comparison=await check(answer??{})}catch(error){row.comparison={unavailable:error.message}}
}
// Free: sends each question straight to our address, and runs the comparison, before any test USDC is spent.
async function rehearse(client){
  evidence.rehearsal=[]
  for(const [intent,{params,check,words,...reason}] of Object.entries(MISSION)){
    const row={intent,...reason,params}
    evidence.rehearsal.push(row)
    try{
      const schema=(await client.intent(intent)).data
      row.param_problems=schema.params.length?paramProblems(schema,params):words?[]:['Telegraph declares no parameters']
      const {answer}=miners.find(x=>Object.hasOwn(x.intents,intent)).intents[intent]
      const full=(await get(`${WORKER}/v1/${intent}?${new URLSearchParams(params)}`)).result
      row.answer=Object.fromEntries(answer.map(k=>[k,full[k]??null]))
      await compare(row,check,row.answer)
    }catch(error){row.error=error.message}
  }
  for(const intent of Object.keys(JUDGED))evidence.rehearsal.push({intent,judged:true,schema_params:(await client.intent(intent)).data.params})
}
// Paid, one routed ask for each adapter family of ours that Telegraph has registered.
async function judged(client){
  evidence.judged=[]
  const all=(await get(`${NODE}/api/wasm`)).intents,before=(await client.account()).data.balance.spendable_usd
  for(const [intent,{why,question}] of Object.entries(JUDGED)){
    const own=(all[intent.replace(/_GENERAL$/,'')]?.entries??[]).filter(e=>e.author_address?.toLowerCase()===WALLET).map(e=>({id:e.registration_id,state:e.activation_status}))
    const row={intent,why,question,our_adapters:own}
    evidence.judged.push(row)
    if(!own.length||done.has('judged '+intent))continue
    try{row.ask=await client.ask({question,intent})}catch(error){row.error={code:error.code,message:error.message,may_be_billed:!!error.mayBeBilled}}
  }
  evidence.spend={before_usd:before,after_usd:(await client.account()).data.balance.spendable_usd}
}
// What earlier records already hold is never asked, or paid for, again.
const RECORDS=new URL('../../docs/telegraph/',import.meta.url)
const done=new Set(readdirSync(RECORDS).filter(f=>/^our-(miners|adapters)-live-.*\.json$/.test(f)).flatMap(f=>{
  const d=JSON.parse(readFileSync(new URL(f,RECORDS)))
  return [...(d.ours??[]).filter(r=>r.ask).map(r=>r.miner),...(d.judged??[]).filter(r=>r.ask).map(r=>'judged '+r.intent)]
}))
// Asks every active Miner of ours by name, one question each, unless a record already holds an answer from it.
async function ours(client){
  evidence.ours=[]
  const list=await get(`${NODE}/api/miners`)
  // The registering wallet decides whose Miner it is; anyone could pick a name like ours.
  const active=(Array.isArray(list)?list:list.miners).filter(m=>m.slug.startsWith('intelmesh')&&m.activation_status==='active'&&m.wallet_address?.toLowerCase()===WALLET)
    .map(m=>({slug:m.slug,id:m.id,supported_intents:m.supported_intents??m.semantics?.supported_intents??[]}))
  assert(active.length,'Telegraph lists no active Miner under our wallet')
  const before=(await client.account()).data.balance.spendable_usd
  for(const m of active)for(const intent of m.supported_intents){
    const {example,answer}=miners.find(x=>Object.hasOwn(x.intents,intent)).intents[intent]
    const {params=example,check,words,...reason}=MISSION[intent]??{}
    // A failed ask may still be billed, so it also ends this Miner's turn.
    if(done.has(m.slug)||evidence.ours.some(r=>r.miner===m.slug&&(r.ask||r.error?.stage==='ask'))){evidence.not_asked=[...(evidence.not_asked??[]),m.slug+' '+intent];continue}
    const row={miner:m.slug,registration:m.id,intent,...reason,params}
    evidence.ours.push(row)
    try{
      const schema=(await client.intent(intent)).data,listed=(await client.miners({intent,limit:100})).data.miners.find(x=>x.slug===m.slug)
      Object.assign(row,{schema_params:schema.params,param_problems:schema.params.length?paramProblems(schema,params):words?[]:['Telegraph declares no parameters'],
        listed:!!listed,rank:listed?.rank??null,score:listed?.score??null,price_usd:listed?.price_usd??null})
    }catch(error){row.error={stage:'discovery',message:error.message};continue}
    if(!row.listed||row.param_problems.length)continue
    try{
      // Telegraph refused intent questions to our Miner with several addresses (503, could not route), so such a Miner is called at the address itself.
      const direct_call=m.supported_intents.length>1?{endpoint:`/v1/${intent}`,payload:params}:null
      row.form=direct_call?'endpoint':'intent'
      row.ask=await client.askMiner({miner:m.slug,intent,...(direct_call??(row.schema_params.length?{params}:{question:words}))})
      // A call to an address returns our whole reply, with the answer inside it.
      let inner=row.ask.answer
      if(typeof inner==='string')try{inner=JSON.parse(inner)}catch{}
      inner=inner?.result
      if(direct_call&&inner&&typeof inner==='object')row.ask={...row.ask,answer:inner,reply:row.ask.answer}
      // The same question straight to our address shows whether Telegraph passed the answer on unchanged. It is not a check of the facts.
      const direct=(await get(`${WORKER}/v1/${intent}?${new URLSearchParams(params)}`)).result
      const pick=o=>Object.fromEntries(answer.map(k=>[k,o?.[k]??null]))
      row.direct=pick(direct)
      row.passed_on_unchanged=agrees(pick(row.ask.answer),row.direct)
    }catch(error){row.error={stage:row.ask?'direct':'ask',code:error.code,message:error.message,may_be_billed:!!error.mayBeBilled}}
    if(row.ask)await compare(row,check,row.ask.answer)
  }
  evidence.spend={before_usd:before,after_usd:(await client.account()).data.balance.spendable_usd}
  const asked=evidence.ours.filter(r=>r.ask)
  evidence.summary={intents:evidence.ours.length,listed:evidence.ours.filter(r=>r.listed).length,params_fit:evidence.ours.filter(r=>r.param_problems?.length===0).length,
    answered:asked.length,passed_on_unchanged:asked.filter(r=>r.passed_on_unchanged).length,
    paid_usd:asked.flatMap(r=>r.ask.payments).reduce((s,p)=>s+Number(p.amount_uusdc??0),0)/1e6}
}

const client=await telegraph(mode==='ours'||mode==='judged'?{paid:true,apiKey:process.env.TELEGRAPH_API_KEY,home:mkdtempSync(join(tmpdir(),'telegraph-ours-')),maxAskUsd:MAX_ASK_USD,dailyLimitUsd:mode==='judged'?.1:.65}:mode==='paid'?{paid:true,apiKey:process.env.TELEGRAPH_API_KEY,home:mkdtempSync(join(tmpdir(),'telegraph-live-')),maxAskUsd:MAX_ASK_USD,dailyLimitUsd:.55}:{})
evidence.server=client.server
try{await ({paid,ours,judged,rehearse}[mode]??free)(client)}
catch(error){evidence.failure=error.message;process.exitCode=1}
finally{
  client.close()
  evidence.finished_at=new Date().toISOString()
  writeFileSync(out,JSON.stringify(evidence,null,1)+'\n')
  console.log('EVIDENCE '+JSON.stringify(evidence))
  console.log(JSON.stringify({checks:evidence.checks,epoch:evidence.epoch,summary:evidence.summary,spend:evidence.spend,failure:evidence.failure}))
}
