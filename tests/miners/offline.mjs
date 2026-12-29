import {createHash,X509Certificate} from 'node:crypto'
// Deterministic tests with fixed upstream replies. No network.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {deflateRawSync} from 'node:zlib'
import {agree,kernel,MinerError} from '../../miners/kernel.mjs'
import {service,miners,route,describe} from '../../miners/index.mjs'
import {readQuery,findPlace,outlook,rainChance} from '../../miners/science.mjs'
import {indicatorOf} from '../../miners/macro.mjs'
import {countryCode,companyWords,nameScore} from '../../miners/text.mjs'
import {unzip,readStatus} from '../../miners/infrastructure.mjs'
import {greeting,judge,presented} from '../../miners/certificate.mjs'
import {keccak256,namehash} from '../../miners/keccak.mjs'
const T=Date.parse('2026-12-23T12:00:00Z')
const json=(v,status=200,headers={})=>new Response(typeof v==='string'?v:JSON.stringify(v),{status,headers})
// A fake network. Each entry is [substring, reply or function]. Unlisted hosts fail like a dead host.
function network(table){
  const calls=[]
  const request=async(url,init)=>{
    calls.push(url)
    const hit=table.find(([part])=>url.includes(part))
    if(!hit)throw new TypeError('fetch failed')
    const r=typeof hit[1]==='function'?await hit[1](init,url):hit[1]
    return r instanceof Response?r.clone():json(r)
  }
  let now=T
  return {calls,options:{request,clock:()=>now,sleep:async ms=>{now+=ms}},advance:ms=>{now+=ms}}
}
const rpc=answer=>init=>JSON.parse(init.body).map(({id,method,params})=>({id,result:answer(method,params)}))
const post=(app,slug,input)=>app.handle(new Request('http://x/v1/'+slug,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}))
const ecb=(usd,cad,date='2026-12-23')=>`<gesmes:Envelope><Cube time='${date}'><Cube currency='USD' rate='${usd}'/><Cube currency='CAD' rate='${cad}'/></Cube></gesmes:Envelope>`
const boc=(usd,eur,d='2026-12-22')=>({observations:[{d,FXUSDCAD:{v:String(usd)},FXEURCAD:{v:String(eur)}}]})
const norges=(usd,eur,cad,d='2026-12-23')=>['BASE_CUR;UNIT_MULT;TIME_PERIOD;OBS_VALUE',`USD;0;${d};${usd}`,`EUR;0;${d};${eur}`,`CAD;0;${d};${cad}`,'JPY;2;'+d+';6.5','DEM;2;1998-12-30;450'].join('\n')

test('retries a transient failure once, then answers',async()=>{
  let n=0
  const net=network([['a.test',()=>++n===1?json('',503):json({v:1})]]),s=kernel(net.options).session()
  assert.deepEqual(await s.get('A','https://a.test/x'),{v:1});assert.equal(n,2);assert.equal(s.provenance[0].sha256.length,64)
})
test('does not retry a client error',async()=>{
  const net=network([['a.test',json('',400)]])
  await assert.rejects(kernel(net.options).session().get('A','https://a.test/x'),e=>e instanceof MinerError&&e.code==='source_http_400');assert.equal(net.calls.length,1)
})
test('an empty 204 reply means nothing is held, not that the source failed',async()=>{
  const k=kernel(network([['a.test',()=>new Response(null,{status:204})]]).options),s=k.session()
  assert.equal(await s.get('A','https://a.test/x',{absent:[204]}),null);assert.equal(k.report().A.succeeded,1)
  await assert.rejects(s.get('A','https://a.test/y'))
})
test('a cap on the whole search shortens the wait for late sources',async()=>{
  const s=kernel({clock:Date.now}).session(),began=Date.now()
  const {answers,failures}=await s.consult([{source:'A',read:()=>new Promise(r=>setTimeout(r,60,1))},{source:'B',read:()=>new Promise(r=>setTimeout(r,1500,2))}],{patience:1000,within:150})
  assert.equal(answers.length,1);assert.equal(failures[0].source,'B');assert.ok(Date.now()-began<700)
})
test('never follows a redirect',async()=>{
  const net=network([['a.test',()=>new Response(null,{status:302,headers:{location:'http://169.254.169.254/'}})]])
  await assert.rejects(kernel(net.options).session().get('A','https://a.test/x'),e=>e.code==='source_http_302');assert.equal(net.calls.length,1)
})
test('caches, expires, then serves marked stale data while a source is down',async()=>{
  let up=true
  const net=network([['a.test',()=>up?json({v:1}):json('',500)]]),k=kernel(net.options),o={ttl:1000,stale:10000}
  await k.session().get('A','https://a.test/x',o)
  let s=k.session();await s.get('A','https://a.test/x',o);assert.equal(s.provenance[0].cache,'hit');assert.equal(net.calls.length,1)
  up=false;net.advance(2000);s=k.session();assert.deepEqual(await s.get('A','https://a.test/x',o),{v:1});assert.equal(s.provenance[0].cache,'stale')
  net.advance(60000);await assert.rejects(k.session().get('A','https://a.test/x',o))
})
test('pauses a source after three failures and recovers',async()=>{
  let up=false
  const net=network([['a.test',()=>up?json({v:1}):json('',500)]]),k=kernel(net.options),get=()=>k.session().get('A','https://a.test/x',{retries:0})
  for(let i=0;i<3;i++)await assert.rejects(get())
  const n=net.calls.length;await assert.rejects(get(),e=>e.code==='source_paused');assert.equal(net.calls.length,n);assert.equal(k.report().A.paused,true)
  up=true;net.advance(31000);await get();assert.equal(k.report().A.paused,false)
})
test('merges identical concurrent requests',async()=>{
  const net=network([['a.test',{v:1}]]),k=kernel(net.options)
  await Promise.all([1,2,3].map(()=>k.session().get('A','https://a.test/x')));assert.equal(net.calls.length,1)
})
test('answers without a source that is too slow',async()=>{
  const s=kernel({}).session(),r=await s.consult([{source:'fast',read:async()=>1},{source:'slow',read:()=>new Promise(r=>setTimeout(r,400,2))}],{patience:20})
  assert.deepEqual(r.answers,[{source:'fast',value:1}]);assert.equal(r.failures[0].error.code,'source_slow');assert.equal(s.provenance[0].ok,false)
})
test('waits longer while fewer sources than wanted have answered',async()=>{
  const later=(ms,v)=>()=>new Promise(r=>setTimeout(r,ms,v)),r=await kernel({}).session().consult([{source:'a',read:later(1,1)},{source:'b',read:later(60,2)},{source:'c',read:later(400,3)}],{patience:40,quorum:2})
  assert.deepEqual(r.answers.map(a=>a.source),['a','b'])
})
test('waits for a source the answer needs',async()=>{
  const r=await kernel({}).session().consult([{source:'fast',read:async()=>1},{source:'must',read:()=>new Promise(r=>setTimeout(r,60,2))}],{patience:10,needs:'must'})
  assert.equal(r.answers.length,2)
})
test('stops waiting once an answer is settled',async()=>{
  const s=kernel({}).session(),began=Date.now()
  const r=await s.consult([{source:'a',read:async()=>1},{source:'b',read:()=>new Promise(d=>setTimeout(d,3000))}],{settled:list=>list[0].value===1})
  assert.equal(r.answers.length,1);assert.equal(r.failures.length,0);assert.ok(Date.now()-began<500);assert.equal(s.close().at(-1).error,'not_needed')
})
test('agreement keeps the middle value and reports conflict',()=>{
  const v=(...x)=>agree(x.map((value,i)=>({source:'s'+i,value})),0.01)
  assert.equal(v(1,1.001).verification.status,'corroborated');assert.equal(v(1,2).verification.status,'conflict');assert.equal(v(1).verification.status,'single_source')
  const odd=v(1,1.001,9);assert.equal(odd.value,1.001);assert.equal(odd.verification.status,'corroborated');assert.equal(odd.verification.checks[2].agrees,false)
})
test('fx agrees across banks, survives an outage and flags disagreement',async()=>{
  const full=[['ecb.europa',json(ecb(1.1,1.5))],['bankofcanada',boc(1.3636,1.5)],['norges-bank',json(norges(10,11,7.3333))]]
  let app=service(network(full).options),r=await app.run('fx',{currency:'EUR'})
  assert.ok(Math.abs(r.result.rate-1/1.1)<1e-6);assert.equal(r.verification.status,'corroborated');assert.equal(r.intent,'FX_NOW_EUR')
  r=await app.run('fx',{from_currency:'usd',to_currency:'cad',amount:200});assert.ok(Math.abs(r.result.converted_amount-272.727)<0.01)
  app=service(network(full.slice(0,1)).options);r=await app.run('fx',{currency:'EUR'})
  assert.equal(r.verification.status,'single_source');assert.equal(r.provenance.filter(p=>!p.ok).length,2)
  app=service(network([['ecb.europa',json(ecb(1.1,1.5))],['norges-bank',json(norges(10,14,7))]]).options);assert.equal((await app.run('fx',{currency:'EUR'})).verification.status,'conflict')
  app=service(network([['ecb.europa',json(ecb(1.1,1.5,'2026-12-01'))]]).options);await assert.rejects(app.run('fx',{currency:'EUR'}),e=>e.status>=500)
})
const nvd=(id,score,by='nvd@nist.gov')=>({vulnerabilities:[{cve:{id,vulnStatus:'Analyzed',published:'2021-01-01',descriptions:[{lang:'en',value:'d'}],references:[],metrics:{cvssMetricV31:[{type:'Primary',source:by,cvssData:{version:'3.1',baseScore:score,baseSeverity:'HIGH',vectorString:'v'}}]}}}]})
const cveRecord=(id,score,{kev,state='PUBLISHED'}={})=>({cveMetadata:{cveId:id,state,datePublished:'2021-01-01'},containers:{cna:{providerMetadata:{shortName:'acme'},descriptions:[{lang:'en',value:'d'}],metrics:[{cvssV3_1:{version:'3.1',baseScore:score,baseSeverity:'HIGH',vectorString:'v'}}]},adp:kev?[{metrics:[{other:{type:'kev',content:{dateAdded:kev}}}]}]:[]}})
test('cve reports disagreement between assessors instead of hiding it',async()=>{
  const id='CVE-2021-1234',make=(a,b)=>service(network([['nvd.nist',nvd(id,a)],['cveawg',cveRecord(id,b)]]).options).run('cve',{cve_id:id})
  assert.equal((await make(8.1,8.1)).verification.status,'corroborated');const r=await make(8.1,6);assert.equal(r.verification.status,'conflict');assert.equal(r.result.cvss_score,8.1)
  await assert.rejects(service(network([['nvd.nist',{vulnerabilities:[]}],['cveawg',cveRecord(id,5,{state:'REJECTED'})]]).options).run('cve',{cve_id:id}),e=>e.status===404)
})
test('triage puts known exploitation above a higher score',async()=>{
  const net=network([['cveId=CVE-2020-0001',nvd('CVE-2020-0001',9.8)],['cveId=CVE-2020-0002',nvd('CVE-2020-0002',6.5)],['cve/CVE-2020-0001',cveRecord('CVE-2020-0001',9.8)],['cve/CVE-2020-0002',cveRecord('CVE-2020-0002',6.5,{kev:'2022-01-01'})],
    ['first.org',{data:[{cve:'CVE-2020-0001',epss:'0.01',percentile:'0.5'},{cve:'CVE-2020-0002',epss:'0.3',percentile:'0.9'}]}]])
  const r=(await service(net.options).run('triage',{cve_id:'CVE-2020-0001 CVE-2020-0002'})).result
  assert.deepEqual(r.ranking.map(x=>x.cve_id),['CVE-2020-0002','CVE-2020-0001']);assert.equal(r.cvss_base_score,9.8);assert.equal(r.ranking[0].action,'Fix now')
})
const lei=(name,number,country='NO',status='ACTIVE')=>({attributes:{lei:'5493001KJTIIGC8Y1R12',entity:{legalName:{name},otherNames:[],registeredAs:number,status,jurisdiction:country,creationDate:'1972-01-01T00:00:00Z',legalAddress:{addressLines:['A 1'],city:'B',postalCode:'1',country}},registration:{}}})
const brreg=(navn,organisasjonsnummer,konkurs=false)=>({_embedded:{enheter:[{navn,organisasjonsnummer,konkurs}]}})
test('registry matches on number, prefers the national register and exposes a status conflict',async()=>{
  const go=(b)=>service(network([['gleif',{data:[lei('EQUINOR ASA','923609016')]}],['brreg',b]]).options).run('registry',{company:'Equinor',jurisdiction:'Norway'})
  let r=await go(brreg('EQUINOR ASA','923609016'));assert.equal(r.verification.status,'corroborated');assert.equal(r.result.registration_id,'923609016')
  r=await go(brreg('EQUINOR ASA','923609016',true));assert.equal(r.verification.status,'conflict');assert.equal(r.result.active,false)
  r=await service(network([['gleif',{data:[lei('TOTALLY OTHER GMBH','1','DE')]}]]).options).run('registry',{company:'Equinor',jurisdiction:'DE'});assert.equal(r.result.found,false);assert.equal(r.result.active,null);assert.match(r.result.answer,/does not prove/)
  await assert.rejects(service(network([]).options).run('registry',{company:'Equinor',jurisdiction:'DE'}),{status:503})
})
test('vendor treats a silent VAT register as unavailable, not invalid',async()=>{
  const go=v=>service(network([['vies',v],['gleif',{data:[]}]]).options).run('vendor',{vendor:'Acme GmbH',vat_number:'DE 123456789'})
  await assert.rejects(go({valid:false,userError:'MS_UNAVAILABLE'}),e=>e.status===503);assert.equal((await go({valid:false,userError:'INVALID',name:'---'})).result.decision,'reject')
  assert.equal((await go({valid:true,userError:'VALID',name:'---',address:'---'})).result.decision,'review');assert.equal((await go({valid:true,userError:'VALID',name:'ACME GMBH'})).result.decision,'pass')
})
const work=(doi,title,year=2024)=>({DOI:doi,title:[title],issued:{'date-parts':[[year]]},type:'journal-article'}),pmc=(doi,title,pubType)=>({doi,title,pubYear:'2024',pubType})
test('papers confirms a lone DOI in a second index and puts an exact title first',async()=>{
  const net=network([['filter=doi',{message:{items:[work('10.1000/x','Deep nets'),work('10.1000/y','Deep nets for trees')]}}],['europepmc',{hitCount:2,resultList:{result:[pmc('10.1000/y','Deep nets for trees'),pmc('10.1000/x','Deep nets')]}}]])
  const r=await service(net.options).run('papers',{query:'Deep nets'});assert.equal(r.result.dois[0],'10.1000/x');assert.ok(r.result.brief.length<=80);assert.equal(r.verification.status,'corroborated')
})
test('papers merges indexes, drops retractions and off-topic hits',async()=>{
  const net=network([['crossref',{message:{'total-results':9,items:[work('10.1000/a','Solar cell stability'),work('10.1000/b','Solar cell ageing'),work('10.1000/c','Medieval poetry'),work('10.1000/old','Solar cell',2001)]}}],
    ['europepmc',{hitCount:2,resultList:{result:[pmc('10.1000/A','Solar cell stability.'),pmc('10.1000/b','Solar cell ageing','retracted publication')]}}]])
  const r=await service(net.options).run('papers',{query:'papers on solar cell stability since 2020'})
  assert.deepEqual(r.result.dois,['10.1000/a']);assert.equal(r.result.retracted_removed,1);assert.equal(r.verification.status,'corroborated')
})
test('reads dates out of a question',()=>{
  const read=q=>{const {terms,from,reviewed,held}=readQuery(q,T);return {terms,from,reviewed,held}}
  assert.deepEqual(read('peer-reviewed papers on CRISPR published in the last two years'),{terms:['crispr'],from:2024,reviewed:true,held:null})
  assert.equal(readQuery('Effects of COVID 2019 on sleep',T).held,null)
  const named=readQuery('Reversible multi-agent reasoning for multi-hop QA, EMNLP 2025. Give the title and DOI.',T)
  assert.equal(named.title,'Reversible multi-agent reasoning for multi-hop QA');assert.equal(named.held,2025);assert.ok(!named.terms.some(t=>/emnlp|2025|give|title|doi/.test(t)))
  assert.equal(readQuery('graphene since 2019',T).from,2019)
})
test('weather uses the middle of stations and model, and says when they conflict',async()=>{
  const metar=t=>[{icaoId:'EGLC',lat:51.5,lon:0.05,temp:t,obsTime:T/1000-600},{icaoId:'OLD',lat:51.5,lon:0,temp:40,obsTime:T/1000-90000}]
  const met=t=>({properties:{meta:{units:{air_temperature:'celsius'},updated_at:'x'},timeseries:[0,1,2].map(h=>({time:new Date(T+h*3600000).toISOString(),data:{instant:{details:{air_temperature:t}},next_1_hours:{summary:{symbol_code:'rain'},details:{probability_of_precipitation:60}}}}))}})
  const go=(a,b,q={})=>service(network([['aviationweather',metar(a)],['met.no',met(b)]]).options).run('weather',{location:'London',...q})
  let r=await go(8,9);assert.equal(r.result.temperature_c,8.5);assert.equal(r.verification.status,'corroborated');assert.equal(r.verification.checks.length,2)
  assert.equal((await go(8,20)).verification.status,'conflict');r=await go(8,9,{window_hours:2});assert.equal(r.intent,'WEATHER_FORECAST_GENERAL');assert.equal(r.result.precipitation_probability_pct,60)
})
test('finds places without guessing',()=>{
  assert.match(findPlace('New York').name,/New York City/);assert.match(findPlace('Portland, Maine').name,/ME, US/);assert.match(findPlace('London, Canada').name,/CA$/);assert.equal(findPlace('51.5, -0.1').lat,51.5)
  assert.throws(()=>findPlace('Paris, Japan'),e=>e.status===404);assert.throws(()=>findPlace('95,10'),e=>e.status===400)
})
test('hashprice follows the published formula',async()=>{
  const h=840000,blocks=Array.from({length:15},(_,i)=>({height:h-i,id:'h'+i,difficulty:86388558925171,timestamp:T/1000,extras:{totalFees:1e8,reward:312500000+1e8}}))
  const r=await service(network([['mempool',blocks],['blockstream',[{height:h,id:'h0',difficulty:86388558925171}]]]).options).run('hashprice',{block_height:h})
  assert.ok(Math.abs(r.result.hashprice_sats_per_ph_day-412500000*86400*1e15/(86388558925171*2**32))<0.01);assert.equal(r.verification.status,'corroborated')
})
function zip(text){
  const data=deflateRawSync(Buffer.from(text)),name=Buffer.from('a.csv'),l=Buffer.alloc(30),c=Buffer.alloc(46),e=Buffer.alloc(22)
  l.writeUInt32LE(0x04034b50);l.writeUInt16LE(8,8);l.writeUInt16LE(name.length,26);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(8,10);c.writeUInt32LE(data.length,20);c.writeUInt16LE(name.length,28)
  e.writeUInt32LE(0x06054b50);e.writeUInt32LE(30+name.length+data.length,16);return new Uint8Array(Buffer.concat([l,name,data,c,name,e]))
}
test('power reads the CAISO archive and compares two European sources',async()=>{
  const csv='INTERVALSTARTTIME_GMT,NODE,LMP_TYPE,MW\n'+[['LMP',40.5],['MCE',38],['MCC',2],['MCL',0.5],['MGHG',0]].map(([t,v])=>'2026-12-22T20:00:00-00:00,TH_SP15_GEN-APND,'+t+','+v).join('\n')
  assert.equal(unzip(zip('hi')),'hi')
  const H=Date.parse('2026-12-22T20:00:00Z'),eur=[['index_hour',{timestamps:[H-86400000]}],['4169_DE_hour',{series:[[H,55],[H+3600000,99]]}],['ecb.europa',json(ecb(1.1,1.5))]]
  const charts=(p,l='CC BY 4.0')=>['energy-charts',{license_info:l,unit:'EUR / MWh',unix_seconds:[H/1000,H/1000+1800],price:[p-1,p+1]}]
  const app=service(network([['oasis',()=>new Response(zip(csv))],...eur,charts(55)]).options),q={interval_start:'2026-12-22T20:30:00Z'}
  let r=await app.run('power',{node_or_zone:'sp15',...q});assert.equal(r.result.lmp_usd_per_mwh,40.5);assert.equal(r.verification.checks[0].agrees,true)
  r=await app.run('power',{node_or_zone:'germany',...q});assert.ok(Math.abs(r.result.lmp_usd_per_mwh-60.5)<1e-6);assert.equal(r.verification.status,'corroborated')
  assert.equal((await service(network([...eur,charts(80)]).options).run('power',{node_or_zone:'DE',...q})).verification.status,'conflict')
  assert.equal((await service(network([...eur,charts(55,'private use only')]).options).run('power',{node_or_zone:'DE',...q})).verification.status,'single_source')
})
test('airport reads FAA programmes and ignores partial closures',()=>{
  const s=readStatus('<X><Update_Time>now</Update_Time><Ground_Delay><ARPT>JFK</ARPT><Reason>wind</Reason><Avg>1 hour and 5 minutes</Avg><Max>2 hours</Max></Ground_Delay><Airport_Closure_List><Airport><ARPT>LAS</ARPT><Reason>closed to NON-SKED traffic</Reason></Airport></Airport_Closure_List></X>')
  assert.equal(s.events[0].delay,65);assert.equal(s.events.length,2)
})
test('a firm "not found" beats a busy source',async()=>{
  const gone=(table,...a)=>assert.rejects(service(network(table).options).run(...a),e=>e.status===404)
  await gone([['nvd.nist.gov',json('',429)],['cveawg',json('',404)]],'cve',{cve_id:'CVE-1999-99999'})
  await assert.rejects(service(network([['nvd.nist.gov',{vulnerabilities:[]}],['cveawg',json('',503)]]).options).run('cve',{cve_id:'CVE-1999-99999'}),e=>e.status===503)
  const node=code=>rpc(method=>method==='eth_chainId'?'0x1':method==='eth_getBlockByNumber'?{number:'0x10'}:code)
  await gone([['flashbots',node(null)],['publicnode',node('0x')]],'supply',{token:'0x'+'de'.repeat(20)})
})
test('supply needs both nodes to agree and checks the symbol',async()=>{
  const word=n=>'0x'+BigInt(n).toString(16).padStart(64,'0'),text='0x'+Buffer.from('UNI'.padEnd(32,'\0')).toString('hex')
  const node=total=>rpc((method,params)=>method==='eth_chainId'?'0x1':method==='eth_getBlockByNumber'?{number:'0x10'}:params[0].data==='0x18160ddd'?word(total):params[0].data==='0x313ce567'?word(18):text)
  const go=(a,b)=>service(network([['publicnode',node(a)],['drpc',node(b)]]).options).run('supply',{token:'UNI'}),one=10n**27n
  const r=await go(one,one);assert.equal(r.result.total_supply,1e9);assert.equal(r.verification.status,'corroborated');assert.equal((await go(one,one+1n)).verification.status,'conflict')
})
test('keccak and name hashes match the published vectors',()=>{
  const hex=t=>keccak256(Buffer.from(t)).toString('hex')
  assert.equal(hex(''),'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');assert.equal(hex('abc'),'4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45')
  assert.equal(hex('transfer(address,uint256)').slice(0,8),'a9059cbb')
  assert.equal(namehash('eth'),'0x93cdeb708b7545dc668eb9280176169d1c33cfd8ed6f04690a0bcc88a93fc4ae');assert.equal(namehash('foo.eth'),'0xde9b09fd7c5f901e23a3f19fecc54828e9c848539801e86591bd9801b019f84f')
})
test('wallet balance needs both nodes, resolves names and never answers about a disputed address',async()=>{
  const word=n=>'0x'+BigInt(n).toString(16).padStart(64,'0'),who='0x'+'ab'.repeat(20)
  const node=({balance=1500000000000000000n,owner=who,resolver='0x'+'cd'.repeat(20)}={})=>rpc((method,params)=>{
    const data=params[0]?.data
    return method==='eth_chainId'?'0x1':method==='eth_getBlockByNumber'?{number:'0x10',timestamp:'0x6769a000'}:method==='eth_getBalance'?'0x'+balance.toString(16):data.startsWith('0x0178b8bf')?word(resolver):word(owner)
  })
  const go=(a,b,input)=>service(network([['publicnode',node(a)],...(b?[['drpc',node(b)]]:[])]).options).run('wallet',{address:'foo.eth',chain:'Ethereum',...input})
  const r=await go({},{});assert.equal(r.result.balance,1.5);assert.equal(r.result.address,who);assert.equal(r.result.token_symbol,'ETH');assert.equal(r.verification.status,'corroborated')
  assert.equal((await go({},{balance:1n})).verification.status,'conflict');assert.equal((await go({},null)).verification.status,'single_source')
  await assert.rejects(go({},{owner:'0x'+'11'.repeat(20)}),/differently/);await assert.rejects(go({resolver:'0x0'},{resolver:'0x0'}),e=>e.status===404)
  for(const input of [{address:'0x123'},{address:'vitalik'},{chain:'solana'},{chain:'constructor'}])await assert.rejects(go({},{},input),e=>e.status===400,JSON.stringify(input))
  assert.deepEqual(route('How much USDC does vitalik.eth hold on base?').input,{address:'vitalik.eth',chain:'base',token:'USDC'})
  assert.equal(route('How many holders does USDC have on ethereum?').routed,false)
})
test('a forecast names the rain of the wet hours and estimates its chance',()=>{
  const h=(code,mm,hours=1)=>({code,mm,hours}),dry=Array(18).fill(h('partlycloudy_day',0))
  assert.equal(outlook([...dry,h('heavyrain',5.4),h('heavyrain',1.4),h('rain',1)]),'partly cloudy with rain at times')
  assert.equal(outlook([...dry,h('heavyrainshowersandthunder_day',9)]),'partly cloudy with heavy rain showers and thunder at times')
  assert.equal(outlook([...dry,h('lightrain',0.1)]),'partly cloudy');assert.equal(outlook(Array(24).fill(h('lightsnow',0.3))),'light snow');assert.equal(outlook([]),null)
  assert.ok(rainChance(0,60)===5&&rainChance(14,95)>=85&&rainChance(1,80)>rainChance(0.2,80))
})
test('past forecasts are judged on observations, and missing rain data gives no verdict',async()=>{
  // Noon on 23 December. Lisbon is at UTC-1 in solar time, so its 20 December ran from 01:00Z.
  const from=Date.parse('2026-12-20T01:00:00Z')/1000,metar=(gap=1)=>(_,url)=>url.includes('bbox')?[{icaoId:'LPPT',name:'Lisbon',lat:38.77,lon:-9.13,temp:14,obsTime:T/1000-600}]
    :Array.from({length:24/gap},(_,i)=>({icaoId:'LPPT',temp:i*gap===14?17:9,obsTime:from+i*gap*3600+60,wxString:i===3?'-RA':null}))
  const power=(rain,max=16.5)=>({properties:{parameter:{T2M_MAX:{20261220:max},T2M_MIN:{20261220:9.5},PRECTOTCORR:{20261220:rain}}}})
  const go=(m,p,q={})=>service(network([['aviationweather',m],...(p?[['nasa.gov',p]]:[])]).options).run('observed',{location:'Lisbon',date:'2026-12-20',...q})
  const r=await go(metar(),power(11),{forecast_precipitation_mm:12,forecast_temp_max_c:18})
  assert.equal(r.result.temp_max_c,17);assert.equal(r.result.precipitation_mm,11);assert.equal(r.result.forecast_held,true);assert.equal(r.verification.status,'corroborated')
  assert.equal((await go(metar(),power(0),{forecast_precipitation_mm:12})).result.forecast_held,false)
  const late=await go(metar(),power(-999,-999),{forecast_precipitation_mm:12});assert.equal(late.result.precipitation_mm,null);assert.equal(late.result.forecast_held,null);assert.equal(late.result.condition,'precipitation reported');assert.equal(late.verification.status,'single_source')
  assert.equal((await go(metar(2),power(3))).result.basis,'NASA analysis');assert.equal((await go(metar(),power(3,28))).verification.status,'conflict')
  for(const date of ['2026-12-23','2026-02-30','1970-01-01'])await assert.rejects(go(metar(),power(1),{date}),e=>e.status===400,date)
  assert.deepEqual(route('The forecast for 2026-12-15 called for 12 mm of rain in Lisbon: did it verify?').input,{location:'Lisbon',date:'2026-12-15',forecast_precipitation_mm:12})
})
test('storm risk follows the published thresholds and official alerts',async()=>{
  const met=(wind,mm)=>({properties:{meta:{units:{air_temperature:'celsius'}},timeseries:Array.from({length:30},(_,h)=>({time:new Date(T+h*3600000).toISOString(),data:{instant:{details:{air_temperature:5,wind_speed:wind}},next_1_hours:{summary:{symbol_code:'rain'},details:{precipitation_amount:mm}}}}))}})
  const go=(location,...extra)=>service(network(extra).options).handle(new Request('http://x/v1/STORM_ALERT_GENERAL?location='+encodeURIComponent(location))).then(r=>r.json())
  let r=await go('Lisbon',['met.no',met(3,0)]);assert.equal(r.result.risk_level,'LOW');assert.equal(r.result.official_alerts_checked,false);assert.equal(r.result.peak_gust_kmh,null)
  r=await go('Lisbon',['met.no',met(62/3.6,0)]);assert.ok(Math.abs(r.result.risk_score-0.5)<0.002)
  r=await go('Lisbon',['met.no',met(3,100/24)]);assert.equal(r.result.risk_level,'SEVERE');assert.equal(r.result.precipitation_mm,100)
  const us=[['/points/',{properties:{forecastGridData:'https://api.weather.gov/gridpoints/MFL/1,1'}}],['alerts/active',{features:[{properties:{status:'Actual',event:'Hurricane Warning',severity:'Extreme'}},{properties:{status:'Actual',event:'Rip Current Statement',severity:'Moderate'}}]}],['gridpoints',{properties:{windGust:{uom:'wmoUnit:km_h-1',values:[{validTime:'2026-12-23T12:00:00+00:00/PT3H',value:80}]}}}]]
  r=await go('Miami, Florida',['met.no',met(3,0)],...us);assert.equal(r.result.risk_level,'SEVERE');assert.equal(r.result.peak_gust_kmh,80);assert.equal(r.verification.status,'conflict')
  us[1]=['alerts/active',{features:[{properties:{status:'Actual',event:'Rip Current Statement',severity:'Moderate'}}]}];r=await go('Miami, Florida',['met.no',met(3,0)],...us);assert.equal(r.result.drivers.some(d=>/Rip/.test(d.reason)),false);assert.equal(r.result.official_alerts.length,1)
  r=await go('Miami, Florida',['met.no',met(3,0)]);assert.equal(r.verification.status,'conflict');assert.equal(r.result.official_alerts_checked,false)
})
test('text helpers',()=>{
  assert.equal(countryCode('Germany'),'DE');assert.equal(countryCode('UK'),'GB');assert.equal(countryCode('Narnia'),null)
  assert.ok(nameScore(companyWords('Tesco PLC'),companyWords('TESCO PLC'))===1);assert.ok(nameScore(companyWords('Apple Inc'),companyWords('Applied Materials Inc'))<0.82)
})
test('the web handler rejects bad input and hides internals',async()=>{
  const app=service(network([]).options),status=async(...a)=>(await post(app,...a)).status
  assert.equal(await status('nope',{}),404);assert.equal(await status('cve',{}),400);assert.equal(await status('cve',{cve_id:'CVE-2021-1',x:1}),400);assert.equal(await status('weather',{location:'London',window_hours:'1e9'}),400);assert.equal(await status('cve',[1]),400)
  assert.equal(await status('macro',{country:'x'.repeat(5000)}),400);assert.equal(await status('macro',{country:'x'.repeat(40000)}),413)
  assert.equal((await app.handle(new Request('http://x/v1/cve',{method:'POST',body:'a=1'}))).status,415);assert.equal((await app.handle(new Request('http://x/v1/cve',{method:'DELETE'}))).status,405)
  const down=await post(app,'fx',{currency:'EUR'}),b=await down.json();assert.equal(down.status,503);assert.equal(b.error.retryable,true);assert.equal(b.provenance[0].ok,false)
  assert.equal((await app.handle(new Request('http://x/v1/cve?cve_id=__proto__'))).status,400)
})
test('every example passes its own checks, and the catalogue is complete',()=>{
  const seen=new Set()
  for(const m of miners){
    const d=describe(m);assert.ok(d.sources.every(s=>s.terms.startsWith('https://')&&s.name));assert.ok(m.limitations.length)
    // The official mission map links no mission to these, so they must not claim one.
    assert.equal(m.missions.length===0,['cve','weather','wallet','dns','certificate'].includes(m.slug),m.slug)
    for(const i of d.intents){assert.ok(!seen.has(i.intent));seen.add(i.intent);assert.ok(i.params.filter(p=>p.required).every(p=>p.name in i.example));assert.ok(Object.keys(i.example).every(k=>i.params.some(p=>p.name===k)))}
  }
  assert.equal(seen.size,22)
})
test('bad inputs are refused as the caller\'s mistake, never a server error',async()=>{
  const net=network([]),app=service(net.options)
  for(const intent of ['constructor','toString','__proto__',''])assert.equal((await app.handle(new Request('http://x/v1/fx?currency=EUR&intent='+intent))).status,400,intent)
  for(const input of [{currency:['EUR']},{currency:{}},{currency:7},{intent:{toString:1},currency:'EUR'},{from_currency:['USD'],to_currency:'EUR'},null,[],'EUR',5])assert.equal((await post(app,'fx',input)).status,400,JSON.stringify(input))
  for(const slug of ['papers','weather','FX_NOW_EUR'])for(const input of [null,[]])assert.equal((await post(app,slug,input)).status,400,slug)
  assert.equal(net.calls.length,0)
})
test('reads currencies and places as people type them',()=>{
  const fx=(q,from_currency,to_currency,amount)=>assert.deepEqual(route(q).input,{from_currency,to_currency,amount},q)
  fx('100 dollars to rupees','USD','INR',100);fx('How many euros is 1,500 canadian dollars?','CAD','EUR',1500);fx('$20 in yen','USD','JPY',20);fx('convert 5 gbp to try','GBP','TRY',5)
  fx('EUR to USD','EUR','USD',1);assert.equal(route('USD to SEK exchange rate').intent,'FX_NOW_SEK')
  for(const q of ['Can I TRY the CAD software','I want to try 3 cad packages','100 pakistani rupees to dollars','5 brand names in USD'])assert.equal(route(q).routed,false,q)
  assert.deepEqual(route('What will the weather be in new york next 3 days').input,{location:'new york',window_hours:72})
  assert.equal(route('will it rain in the next hour').routed,false);assert.equal(route('is a storm near miami now').intent,'STORM_ALERT_GENERAL')
})
test('macro answers from the official bulk file while the live service is down',async()=>{
  const go=(q,...net)=>service(network(net).options).run('macro',q)
  const a=await go({country:'India',year:2020});assert.deepEqual([a.result.rate_pct,a.result.country_code,a.result.frequency],[7.859,'IND','annual']);assert.match(a.result.read_from,/bulk file of 2026-12-18/);assert.equal(a.provenance[0].ok,false)
  const row=value=>['worldbank.org',[{lastupdated:'2027-01-05'},[{indicator:{id:'SL.UEM.TOTL.ZS'},countryiso3code:'IND',date:'2020',value}]]]
  const b=await go({country:'IN',year:2020},row(7.9));assert.deepEqual([b.result.rate_pct,b.result.read_from,b.result.source_updated],[7.9,'live service','2027-01-05'])
  assert.equal((await go({country:'Euro area',year:2020})).result.country_code,'EMU');assert.equal((await go({country:'Kosovo',indicator:'inflation',year:2020})).result.country_code,'XKX')
  assert.equal((await go({country:'Spain',indicator:'youth unemployment'})).result.series,'SL.UEM.1524.ZS')
  await assert.rejects(go({country:'Atlantis'}),{status:400});await assert.rejects(go({country:'Taiwan'}),{status:404})
})
test('macro never answers a different statistic from the one asked for',()=>{
  for(const t of ['government debt to gdp','GDP per capita','food inflation','long-term unemployment','moon phase','producer price inflation','bond yield'])assert.equal(indicatorOf(t),null,t)
  assert.equal(indicatorOf('Youth unemployment').id,3);assert.equal(indicatorOf('unemployment rate').id,0);assert.equal(indicatorOf('core CPI').core,true);assert.equal(indicatorOf('Fed funds target range').kind,'policy')
})
test('macro reads the newest monthly prices and the policy rate',async()=>{
  const csv=['REF_AREA,TIME_PERIOD,OBS_VALUE','USA,2026-09,3.7','USA,2026-11,3.677011'].join('\n')
  const cpi=await service(network([['sdmx.oecd',json(csv)]]).options).run('macro',{indicator:'latest CPI year over year',country:'US'})
  assert.deepEqual([cpi.result.rate_pct,cpi.result.period,cpi.result.frequency],[3.68,'2026-11','monthly'])
  // Without a monthly source, the annual figure answers and says so.
  assert.equal((await service(network([]).options).run('macro',{indicator:'inflation',country:'US'})).result.frequency,'annual')
  const fed=await service(network([['newyorkfed',{refRates:[{effectiveDate:'2026-12-22',percentRate:4.14,targetRateFrom:4,targetRateTo:4.25}]}]]).options).run('macro',{indicator:'policy rate',country:'United States'})
  assert.deepEqual([fed.result.rate_pct,fed.result.target_range_low_pct,fed.result.as_of],[4.25,4,'2026-12-22'])
  await assert.rejects(service(network([]).options).run('macro',{indicator:'policy rate',country:'Chad'}),{status:404})
})
test('fx finds rarer currencies in one wide table and leaves one currency unchanged',async()=>{
  const nbp=(table,rates)=>['tables/'+table,[{effectiveDate:'2026-12-23',rates:rates.map(([code,mid])=>({code,mid}))}]]
  const app=service(network([['ecb.europa',json(ecb(1.1,1.5))],nbp('A',[['USD',4],['EUR',4.4]]),nbp('B',[['AED',1.0893]])]).options)
  const r=await app.run('fx',{from_currency:'AED',to_currency:'USD',amount:100});assert.equal(r.result.converted_amount,27.2325);assert.equal(r.verification.status,'single_source')
  assert.equal((await app.run('fx',{from_currency:'eur',to_currency:'EUR',amount:5})).result.converted_amount,5)
})
test('finds small towns, airports and shortened names, but free text stays strict',()=>{
  assert.match(findPlace('Frankfurt').name,/Frankfurt am Main, DE/);assert.match(findPlace('Leh').name,/Leh, IN/);assert.match(findPlace('JFK').name,/John F Kennedy|JFK/);assert.match(findPlace('Leh, India').name,/IN$/)
  assert.throws(()=>findPlace('Xyzzyplugh'),{status:404});assert.throws(()=>findPlace('leh',{wide:false}),{status:404});assert.throws(()=>findPlace('jfk'),{status:404})
})
test('a company is found under its written-out legal form',async()=>{
  const lei=(name,number)=>({attributes:{lei:number,entity:{legalName:{name},registeredAs:number,status:'ACTIVE',legalAddress:{addressLines:[],country:'SE'}},registration:{}}})
  const app=service(network([['Aktiebolaget',{data:[lei('Aktiebolaget Volvo','556012-5790')]}],['gleif',{data:[lei('Volvo Car AB','556810-8988')]}]]).options)
  assert.equal((await app.run('registry',{company:'Volvo AB',jurisdiction:'Sweden'})).result.registration_id,'556012-5790')
  // A longer name belongs to another company, but a short name may stand for the full one.
  const other=service(network([['gleif',{data:[lei('Beltran Investor AB','556921-9412'),lei('Toyota Material Handling Europe AB','556116-8696')]}]]).options)
  assert.equal((await other.run('registry',{company:'Investor AB',jurisdiction:'Sweden'})).result.legal_name,null)
  assert.match((await other.run('registry',{company:'Toyota Material Handling',jurisdiction:'Sweden'})).result.legal_name,/Toyota/)
})
test('ERCOT hubs and Great Britain are priced at the right local hour',async()=>{
  const page=row=>json('<table><tr><th>Oper Day</th><th>Hour Ending</th><th>HB_HOUSTON</th><th>LZ_WEST</th></tr>'+row+'</table>'),line=(...c)=>'<tr>'+c.map(x=>'<td class="x">'+x+'</td>').join('')+'</tr>'
  // 12:00 UTC on 23 December is 06:00 in Texas, so the hour ends at 7.
  const app=service(network([['20261223_dam_spp',page(line('12/23/2026','6','40','1')+line('12/23/2026','7','37.57','2'))],['real_time_spp',page(line('12/23/2026','0545','20','3')+line('12/23/2026','0600','21.5','3'))],['ecb.europa',json(ecb(1.1,1.5).replace("<Cube currency='CAD'","<Cube currency='GBP' rate='0.88'/><Cube currency='CAD'"))],
    ['elexon',{data:[['11:00',80,5],['11:30',100,5],['12:00',999,5],['11:00',0,0]].map(([t,price,volume])=>({startTime:'2026-12-23T'+t+':00Z',price,volume}))}]]).options)
  const r=await app.run('power',{node_or_zone:'ERCOT Houston hub'});assert.deepEqual([r.result.lmp_usd_per_mwh,r.result.node_or_zone,r.result.market,r.result.real_time.lmp_usd_per_mwh,r.result.real_time.interval_ending],[37.57,'HB_HOUSTON','day-ahead',21.5,'12/23/2026 06:00 US Central'])
  await assert.rejects(app.run('power',{node_or_zone:'HB_NOWHERE'}),{status:404})
  const gb=await app.run('power',{node_or_zone:'Great Britain'});assert.deepEqual([gb.result.native_price,gb.result.interval_start],[90,'2026-12-23T11:00:00.000Z']);assert.ok(Math.abs(gb.result.lmp_usd_per_mwh-112.5)<0.01)
})
test('a faulty node reply is not kept for the next caller',async()=>{
  let n=0
  const net=network([['a.test',()=>++n===1?{bad:true}:{v:1}]]),k=kernel(net.options),ask=()=>k.session().get('A','https://a.test/x',{ttl:86400000,keep:r=>!r.bad})
  assert.equal((await ask()).bad,true);assert.equal((await ask()).v,1);await ask();assert.equal(n,2)
})
test('token symbols come from the public list, and coins of other chains are not mistaken for tokens',async()=>{
  const ask=async token=>{const seen=[];await service({...network([]).options,request:async(u,i)=>{const b=JSON.parse(i.body);seen.push(new URL(u).host,...b.filter(c=>c.method==='eth_call').map(c=>c.params[0].to));return json(b.map(c=>({id:c.id,result:c.method==='eth_getBlockByNumber'?{number:'0x10'}:{ethereum:'0x1'}[u]??(/optimism/.test(u)?'0xa':'0x1')})))}}).run('supply',{token}).catch(e=>e);return seen.join(' ')}
  assert.match(await ask('PYUSD on ethereum'),/0x6c3ea9036406852006290770BEdFcAbA0e23A0e8/);assert.match(await ask('stETH'),/0xae7ab96520DE3A18E5e111B5EaAb095312D7fE84/);assert.match(await ask('OP'),/optimism.*0x4200000000000000000000000000000000000042/)
  for(const token of ['SOL','BTC'])await assert.rejects(service(network([]).options).run('supply',{token}),{status:404})
})
test('routes plain questions and abstains when unsure',()=>{
  const expected={'What is the CVSS score of CVE-2021-44228?':'cve','Rank CVE-2021-44228 and CVE-2024-3094 by urgency':'triage','How much is 100 USD in EUR?':'fx','What does 1 PH/s earn per day?':'hashprice','What is the total supply of UNI?':'supply','Day-ahead power price at NP15':'power',
    'What was the inflation rate in Brazil in 2023?':'macro','Are there delays at SFO?':'airport','Is there a hurricane warning in effect for Miami, Florida right now?':'weather','Did Apple file a 10-K?':'filings','Find studies on sleep and memory':'papers','Will it rain in Paris tomorrow?':'weather','Is it cold in Oslo now?':'weather','What is the registration number of Tesco PLC?':'registry','Check supplier Acme GmbH with VAT DE123456789':'vendor'}
  for(const [q,slug] of Object.entries(expected))assert.equal(route(q).miner,slug,q)
  for(const q of ['Tell me a joke','Who will win the election?','What is the meaning of life?'])assert.equal(route(q).routed,false,q)
})
test('miner files use only keys the Telegraph schema allows',async()=>{
  const {manifest,bundles,held,later,yaml}=await import('../../miners/manifest.mjs'),all=[]
  for(const slug of Object.keys(bundles)){
    const m=manifest(slug,'https://miners.example.com');all.push(m.semantics.supported_intents);assert.equal(m.slug,'intelmesh')
    for(const e of m.endpoints){assert.deepEqual(Object.keys(e),['path','external_path','method','description','intents','params']);for(const p of Object.values(e.params.query).flat())assert.ok(['string','integer','number','boolean'].includes(p.type)&&p.description)}
    for(const [intent,x] of Object.entries(m.intent_mapping)){const e=m.endpoints.find(e=>e.path===x.endpoint);assert.ok(e.intents.includes(intent));const names=Object.values(e.params.query).flat().map(p=>p.name);assert.ok(Object.keys(x.input).every(k=>names.includes(k)))}
    assert.ok(yaml(m).startsWith('version: "1"\nkind: "miner"\nslug: '))
  }
  // The files the owner signs must be exactly what the code generates, because their bytes are hashed on-chain.
  for(const slug of Object.keys(bundles))assert.equal(readFileSync(new URL('../../docs/registration/'+slug+'.yaml',import.meta.url),'utf8'),yaml(manifest(slug,'https://intelmesh.pawansatoshi.workers.dev'))+'\n',slug)
  const [first,every]=all;assert.equal(new Set(every).size,every.length)
  assert.deepEqual([...every].sort(),miners.filter(m=>!(m.slug in held)&&!later.includes(m.slug)).flatMap(m=>Object.keys(m.intents)).sort())
  // An update replaces the whole list, so it has to keep everything the first file registered.
  assert.equal(first.length,8);assert.ok(first.every(i=>every.includes(i)));assert.throws(()=>manifest('intelmesh-first','http://x'))
})
test('the portal rule refuses the file Telegraph refused, and passes both corrected files',async()=>{
  const {portalErrors}=await import('../../miners/portal.mjs'),read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  // The exact file and the exact messages from Telegraph's portal on 24 December 2026.
  const rejected=read('../fixtures/rejected-by-portal.yaml')
  assert.equal(createHash('sha256').update(rejected).digest('hex'),'6a2e5a9360e11fce2ce7667d1dc4a812ff7bd25d0453d75a56e3a15e06345865')
  assert.deepEqual(portalErrors(rejected),['(root): Must validate "then" as "if" was valid','(root): input_schema is required','(root): output_schema is required'])
  for(const f of ['intelmesh-first','intelmesh-all']){
    const text=read('../../docs/registration/'+f+'.yaml');assert.deepEqual(portalErrors(text),[],f)
    assert.deepEqual(portalErrors(text.replace(/^input_schema:/m,'x:')),['(root): Must validate "then" as "if" was valid','(root): input_schema is required'],f)
    // A schema inside an endpoint is refused too, so each key appears once, in the first column.
    for(const k of ['input_schema','output_schema'])assert.equal(text.match(new RegExp(k+':','g')).length,1)
  }
})
test('each single-capability file passes the portal rule and asks only for inputs the service takes',async()=>{
  const {portalErrors}=await import('../../miners/portal.mjs'),dir=new URL('../../docs/registration/single/',import.meta.url),list=JSON.parse(readFileSync(new URL('manifest.json',dir),'utf8')).files
  const seen=new Set()
  for(const f of list){
    const raw=readFileSync(new URL(f.file,dir));assert.equal('0x'+createHash('sha256').update(raw).digest('hex'),f.sha256,f.file);assert.deepEqual(portalErrors(raw.toString()),[],f.file)
    for(const i of f.intents){assert.ok(f.replaces?list.some(x=>x.file===f.replaces&&x.intents.includes(i)):!seen.has(i),i);seen.add(i);const own=Object.values(miners).find(m=>m.intents[i]);assert.ok(own,i);for(const p of f.inputs[i])assert.ok(p==='question'||own.intents[i].params[p],i+' '+p)}
  }
})
test('the public copies are the exact registration files, and a published version never changes',()=>{
  const read=p=>readFileSync(new URL(p,import.meta.url)),hash=b=>createHash('sha256').update(b).digest('hex')
  for(const [copy,file,sha] of [['miner-v1','intelmesh-first','fb29947e80d11e5135925ab71ef9ac7a4206ed58532a27913d2286aed1c492a5'],['miner-v2',null,'bee859e410ddba4689ad2a7c8c317a10d8f8e7d73ce117aaf1506a776b91dc71'],['miner-v3','intelmesh-all','dd90cc1b8f8aac0612adc358be74beaeb813f98388fe65087fd92ed013d19f61']]){
    assert.equal(hash(read('../../web/'+copy+'.yaml')),sha,copy);if(file)assert.equal(hash(read('../../docs/registration/'+file+'.yaml')),sha,file)
  }
})
test('the two schemas describe every input and every answer field',async()=>{
  const {manifest,bundles}=await import('../../miners/manifest.mjs')
  for(const f of Object.keys(bundles)){
    const m=manifest(f,'https://miners.example.com'),{input_schema:i,output_schema:o}=m
    assert.deepEqual([i.type,o.type],['object','object'])
    for(const e of m.endpoints)for(const p of Object.values(e.params.query).flat())assert.equal(i.properties[p.name].type,p.type,p.name)
    for(const x of Object.values(m.intent_mapping))for(const {path} of Object.values(x.output))assert.ok(o.properties.result.properties[path.replace('result.','')],path)
    // The types match what the services really answered in the recorded live run.
    for(const r of JSON.parse(readFileSync(new URL('../fixtures/answer-types.json',import.meta.url),'utf8')))for(const [k,t] of Object.entries(r.types))if(m.semantics.supported_intents.includes(r.intent)&&o.properties.result.properties[k])assert.ok(o.properties.result.properties[k].type.includes(t),r.intent+' '+k)
  }
})
test('an intent name works as an endpoint',async()=>{
  const app=service(network([['ecb.europa',json(ecb(1.1,1.5))]]).options),r=await app.handle(new Request('http://x/v1/FX_NOW_CAD')),b=await r.json()
  assert.equal(b.intent,'FX_NOW_CAD');assert.ok(Math.abs(b.result.rate-1.5/1.1)<1e-6)
})

test('DNS answers ignore notation, keep a definite answer over a fault, and refuse what is not a name',async()=>{
  const go=(cf,g,q={})=>service(network([['cloudflare-dns',cf],['dns.google',g]]).options).run('dns',{name:'Example.com.',record_type:'txt',...q})
  const txt=(data,ttl=60)=>({Status:0,AD:true,Answer:[{name:'a',type:5,TTL:9,data:'b.'},{name:'b',type:16,TTL:ttl,data}]})
  const a=await go(txt('"v=spf1 " "-all"'),txt('v=spf1 -all',50),{expected:'v=SPF1'})
  assert.deepEqual([a.result.records,a.result.has_record,a.result.expected_found,a.result.ttl_seconds,a.result.name,a.verification.status],[['v=spf1 -all'],true,true,60,'example.com','corroborated'])
  const b=await go({Status:2},txt('x'));assert.equal(b.result.has_record,true);assert.equal(b.verification.status,'conflict')
  const c=await go({Status:3},{Status:3});assert.deepEqual([c.result.has_record,c.result.response_code,c.verification.status],[false,'NXDOMAIN','corroborated'])
  assert.equal((await go(txt('x'),txt('x'),{name:'https://www.example.com/news?a=1'})).result.name,'www.example.com')
  for(const name of ['localhost','ftp://x.com/','10.0.0.1','a..b.com'])await assert.rejects(go({Status:0},{Status:0},{name}),{status:400},name)
  await assert.rejects(go({Status:0},{Status:0},{record_type:'ANY'}),{status:400})
  const seen=[];await service({...network([]).options,request:async u=>{seen.push(new URL(u).searchParams.get('name'));return json({Status:0,Answer:[{type:12,TTL:1,data:'dns.google.'}]})}}).run('dns',{name:'8.8.4.4',record_type:'PTR'})
  assert.deepEqual([...new Set(seen)],['4.4.8.8.in-addr.arpa'])
  assert.deepEqual(route('Does example.com have a DMARC record?').input,{name:'_dmarc.example.com',record_type:'TXT'})
  assert.equal(route('What are the MX records of gmail.com?').miner,'dns')
  for(const [q,host] of [['is the certificate of github.com valid','github.com'],['Has the SSL cert on https://expired.badssl.com/ run out?','expired.badssl.com'],['Does Example.co.uk have working HTTPS?','example.co.uk']]){const r=route(q);assert.equal(r.miner,'certificate',q);assert.deepEqual(r.input,{host})}
  assert.equal(route('Which CAA records does example.com publish for certificates?').miner,'dns');assert.equal(route('Is my certificate valid?').routed,false);assert.notEqual(route('What does https://example.com/page say?').miner,'certificate')
})

test('a miner the host cannot serve is left out everywhere, not offered and then failed',async()=>{
  const app=service({...network([]).options,without:['filings']}),get=async p=>{const r=await app.handle(new Request('http://x/v1/'+p));return [r.status,await r.json()]}
  const [,list]=await get('miners');assert.equal(list.miners.length,miners.length-1);assert.ok(!list.miners.some(m=>m.slug==='filings'))
  assert.equal((await get('health'))[1].miners,miners.length-1)
  for(const p of ['filings?entity=AAPL','REGULATORY_FILING_MONITOR_GENERAL?entity=AAPL'])assert.equal((await get(p))[0],404)
  const plan=(await get('route?run=true&question='+encodeURIComponent('Has Tesla filed its latest 10-Q?')))[1];assert.equal(plan.routed,false);assert.match(plan.reason,/not available/)
  assert.equal(service().route('Has Tesla filed its latest 10-Q?').miner,'filings')
})

test('hashprice survives the loss of either explorer, and gives the same number',async()=>{
  const h=900000,ids=[...Array(20)].map((_,i)=>h-i),basic=n=>({height:n,id:'h'+n,difficulty:86388558925171,timestamp:T/1000}),fee=n=>1000000+(h-n)*1000
  const mempool=(_,url)=>url.endsWith('/tip/height')?h+1:ids.slice(0,15).map(n=>({...basic(n),extras:{reward:312500000+fee(n),totalFees:fee(n)}}))
  const blockstream=(_,url)=>{
    if(url.endsWith('/tip/height'))return h
    const b=url.match(/block\/h(\d+)\/txs\/0$/)
    if(b)return [{vin:[{is_coinbase:true}],vout:[{value:312500000},{value:fee(+b[1])},{value:0}]}]
    const top=+url.split('/').at(-1);return ids.filter(n=>n<=top&&n>top-10).map(basic)
  }
  const go=(table,q={})=>service(network(table).options).run('hashprice',q)
  const both=await go([['mempool',mempool],['blockstream',blockstream]]),spare=await go([['blockstream',blockstream]]),alone=await go([['mempool',mempool]],{block_height:h})
  assert.equal(both.result.block_height,h);assert.equal(both.verification.status,'corroborated')
  assert.deepEqual(spare.result,both.result);assert.equal(spare.verification.status,'single_source')
  assert.deepEqual(alone.result,both.result);assert.equal(alone.verification.status,'single_source')
  await assert.rejects(go([['mempool',json('',404)],['blockstream',json('',404)]],{block_height:9999999}),{status:404})
  await assert.rejects(go([]),{status:503})
})

test('a code that is no currency is refused at once, even when every bank is down',async()=>{
  const net=network([]),app=service(net.options)
  for(const to_currency of ['XXX','QQQ'])await assert.rejects(app.run('fx',{from_currency:'USD',to_currency}),{status:404})
  assert.equal(net.calls.length,0)
  await assert.rejects(app.run('fx',{from_currency:'USD',to_currency:'INR'}),{status:503})
  assert.equal((await service({commit:'abc'}).handle(new Request('http://x/v1/health'))).headers.get('x-commit'),'abc')
})

test('one busy caller is refused, others are served, and a limiter fault never blocks answers',async()=>{
  const {default:worker}=await import('../../miners/worker.mjs'),{manifest}=await import('../../miners/manifest.mjs'),used={}
  const CALLERS={limit:async({key})=>({success:(used[key]=(used[key]??0)+1)<=2})}
  const go=(ip,env={CALLERS},method='GET')=>worker.fetch(new Request('http://x/v1/miners',{method,headers:ip?{'CF-Connecting-IP':ip}:{}}),env).then(r=>r.status)
  assert.deepEqual([await go('a'),await go('a'),await go('a'),await go('b')],[200,200,429,200])
  assert.equal(await go('a',{CALLERS},'OPTIONS'),204);assert.equal(await go('a',{}),200)
  assert.equal(await go('a',{CALLERS:{limit:async()=>{throw new Error('down')}}}),200)
  // The limit has to allow what the signed files promise to Telegraph.
  const {limit,period}=JSON.parse(readFileSync(new URL('../../wrangler.jsonc',import.meta.url),'utf8').replace(/^\s*\/\/.*$/gm,'')).ratelimits[0].simple
  assert.ok(limit/period>=manifest('intelmesh-first','https://x.example').rate_limit_per_sec)
})
test('a country is recognised under its official, reversed and short names',()=>{
  for(const [name,code] of Object.entries({'Bosnia and Herzegovina':'BA','Bahamas, The':'BS','China, People\'s Republic of':'CN','Congo, Democratic Republic of the':'CD','Congo, Republic of':'CG','Côte d\'Ivoire':'CI','Hong Kong SAR':'HK',
    'Iran, Islamic Republic of':'IR','Korea, Republic of':'KR','Korea, Dem. People\'s Rep.':'KP','Kyrgyz Republic':'KG','Lao P.D.R.':'LA','Russian Federation':'RU','Saint Vincent and the Grenadines':'VC','Tanzania, United Republic of':'TZ','Viet Nam':'VN',
    'Dominican Republic':'DO','United Kingdom':'GB','United States':'US','Atlantis':null,'State':null,'Republic':null}))assert.equal(countryCode(name),code,name)
  assert.match(findPlace('Seoul, Korea, Republic of').name,/KR$/);assert.match(findPlace('Concord, NH').name,/NH, US$/)
})
test('a wallet is read at a recent block when no node keeps the finalized one, and the answer says so',async()=>{
  const node=rpc((method,params)=>method==='eth_chainId'?'0xa4b1':method==='eth_getBlockByNumber'?params[0]==='finalized'?{number:'0x10',timestamp:'0x6769a000'}:{number:'0x20',timestamp:'0x6769a100'}:params[1]==='0x20'?'0x64':null)
  const r=await service(network([['publicnode',node]]).options).run('wallet',{address:'0x'+'ab'.repeat(20),chain:'arbitrum'})
  assert.equal(r.result.block,32);assert.equal(r.result.balance_exact,'0.000000000000000100');assert.match(r.verification.method,/not final yet/)
})
test('a past US day falls back to the National Weather Service when the station archive fails',async()=>{
  const from=Date.parse('2026-12-20T06:00:00Z'),near=(_,url)=>url.includes('bbox')?[{icaoId:'KORD',name:'Chicago',lat:41.98,lon:-87.9,temp:1,obsTime:T/1000-600}]:json({},500)
  const nws={features:Array.from({length:24},(_,i)=>({properties:{timestamp:new Date(from+i*3600000+60000).toISOString(),temperature:{unitCode:'wmoUnit:degC',value:i===14?7:-2},rawMessage:'KORD 200651Z 15007KT 10SM '+(i===3?'-RA ':'')+'BKN026 06/02 A2976 RMK AO2 SLP081'}}))}
  const r=await service(network([['aviationweather',near],['api.weather.gov',nws]]).options).run('observed',{location:'Chicago',date:'2026-12-20'})
  assert.equal(r.result.temp_max_c,7);assert.equal(r.result.rain_reported_by_stations,true);assert.equal(r.verification.checks[0].source,'US National Weather Service')
})
test('when NVD is busy its published copy gives the score, and a missing score is never claimed without NVD',async()=>{
  const id='CVE-2019-7725',go=(...extra)=>service(network([['nvd.nist',json('',403)],...extra]).options),record=nvd(id,9.8).vulnerabilities[0].cve
  const bare={cveMetadata:{cveId:id,state:'PUBLISHED',datePublished:'2020-01-01'},containers:{cna:{descriptions:[{lang:'en',value:'d'}]}}}
  const r=await go(['fkie-cad/nvd-json-data-feeds/main/CVE-2019/CVE-2019-77xx/CVE-2019-7725.json',record],['cveawg',bare]).run('cve',{cve_id:id});assert.equal(r.result.cvss_score,9.8)
  for(const slug of ['cve','triage'])await assert.rejects(go(['cveawg',bare],['fkie-cad',json('',503)]).run(slug,{cve_id:id}),e=>e.status===503,slug)
})

test('triage leads with what to patch first, follows the order asked for, and says when a CVE does not exist',async()=>{
  const cna=(id,score,kev)=>({cveMetadata:{cveId:id,state:'PUBLISHED'},containers:{cna:{descriptions:[{lang:'en',value:'A flaw in Acme '+id.slice(-4)+'. More detail.'}],metrics:[{cvssV3_1:{version:'3.1',baseScore:score,baseSeverity:'HIGH'}}]},adp:kev?[{metrics:[{other:{type:'kev',content:{dateAdded:'2025-01-02'}}}]}]:[]}})
  const net=network([['CVE-2020-0001',cna('CVE-2020-0001',9.9)],['CVE-2020-0002',cna('CVE-2020-0002',7.1,true)],['cveawg',json('',404)],['nvd.nist.gov',{vulnerabilities:[]}],['fkie-cad',json('',404)],['first.org',{data:[]}]]),app=service(net.options)
  let r=(await app.run('triage',{cve_id:'CVE-2020-0001, CVE-2020-0002'})).result
  assert.match(r.answer,/^Patch CVE-2020-0002 first: exploited in the wild .*2025-01-02/);assert.match(r.answer,/CVE-2020-0002 > CVE-2020-0001/);assert.equal(r.cvss_base_score,9.9)
  r=(await app.run('triage',{cve_id:'CVE-2020-0001, CVE-2020-0002',question:'Rank these by CVSS base score, highest first'})).result;assert.match(r.answer,/^Patch CVE-2020-0001 first/)
  r=(await app.run('triage',{cve_id:'CVE-2027-7771, CVE-2027-7772'})).result;assert.equal(r.found,false);assert.equal(r.cvss_base_score,null);assert.match(r.answer,/no.* published record/)
  // Silence is not absence.
  await assert.rejects(service(network([]).options).run('triage',{cve_id:'CVE-2027-7771'}),{status:503})
})
test('suppliers outside the EU register are checked where possible and never called verified without proof',async()=>{
  const e={navn:'ABETOR AS',organisasjonsnummer:'922083274',registrertIMvaregisteret:true},app=service(network([['enheter/922083274',e],['brreg',json('',404)],['vies',init=>({valid:JSON.parse(init.body).countryCode==='ES',userError:'VALID',name:'---'})],['gleif',{data:[]}]]).options),go=async(vendor,vat_number)=>(await app.run('vendor',{vendor,vat_number})).result
  let r=await go('ABETOR AS','NO922083274MVA');assert.equal(r.decision,'pass');assert.equal(r.valid,true)
  assert.equal((await go('Other Name AS','NO922083274MVA')).decision,'review');assert.equal((await go('Ghost AS','NO999999999MVA')).decision,'reject')
  r=await go('BERDUSAN CALA, SL.','B17014531');assert.equal(r.vat_number,'ESB17014531');assert.equal(r.decision,'review')
  r=await go('Vortex Global Petrochem FZE','AE470260001015549281101');assert.equal(r.decision,'reject');assert.match(r.answer,/15 digits/)
  r=await go('Gulf Trading LLC','AE100123456789012');assert.equal(r.decision,'review');assert.equal(r.valid,null)
  r=await go('Acme Ltd');assert.equal(r.decision,'review');assert.match(r.answer,/no tax number was given/)
  assert.equal((await go('Tesco PLC','GB220430231')).valid,null);assert.equal((await go('Tesco PLC','GB220430232')).valid,false)
})
test('Solana and Bitcoin balances come from two sources, and an unknown mint is refused',async()=>{
  const owner='9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM',sol=init=>{const {method,params}=JSON.parse(init.body);if(method==='getBalance')return {result:{context:{slot:5},value:1500000000}};if(method==='getTokenAccountsByOwner')return {result:{context:{slot:5},value:[1000000,250000].map(a=>({account:{data:{parsed:{info:{tokenAmount:{amount:String(a),decimals:6}}}}}}))}};return {error:{code:1}}}
  const btc={chain_stats:{funded_txo_sum:300000000,spent_txo_sum:100000000}},app=service(network([['solana',sol],['/api/address/',btc]]).options)
  let r=await app.run('wallet',{address:owner,chain:'solana'});assert.equal(r.result.balance,1.5);assert.equal(r.result.token_symbol,'SOL');assert.equal(r.verification.status,'corroborated')
  r=await app.run('wallet',{address:owner,chain:'Solana',token:'USDC'});assert.equal(r.result.balance,1.25);assert.match(r.result.answer,/holds 1\.25 USDC on solana/)
  await assert.rejects(app.run('wallet',{address:owner,chain:'solana',token:'NOSUCH'}),{status:404});await assert.rejects(app.run('wallet',{address:'0x1',chain:'solana'}),{status:400})
  r=await app.run('wallet',{address:'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',chain:'bitcoin'});assert.equal(r.result.balance,2)
})
test('a place outside the list is looked up, and nonsense still fails',async()=>{
  const day=n=>new Date(T+n*3600000).toISOString(),series=Array.from({length:80},(_,i)=>({time:day(i),data:{instant:{details:{air_temperature:5,wind_speed:3}},next_1_hours:{summary:{symbol_code:'cloudy'},details:{precipitation_amount:0}}}}))
  const app=service(network([['q=Xyzzy',[]],['nominatim',[{display_name:'Sheffield, Ashtabula County, Ohio, United States',lat:'41.8',lon:'-80.7',name:'Sheffield',address:{state:'Ohio',country:'United States',country_code:'us'}}]],['photon',{features:[]}],['met.no',{properties:{meta:{updated_at:'x',units:{air_temperature:'celsius'}},timeseries:series}}]]).options)
  const r=await app.run('WEATHER_FORECAST_GENERAL',{location:'Sheffield Township, Ohio',window_hours:6});assert.equal(r.result.location,'Sheffield, Ohio, United States');assert.equal(r.result.temp_max_c,5)
  await assert.rejects(app.run('WEATHER_FORECAST_GENERAL',{location:'Xyzzyplugh'}),{status:404})
})
test('one DOI is looked up as one record, and an author narrows a search',async()=>{
  const cr={message:{title:['Thin films'],author:[{given:'Ana',family:'Mihi'},{given:'B',family:'Two'}],'container-title':['Adv. Mater.'],issued:{'date-parts':[[2014]]},volume:'26','is-referenced-by-count':7}}
  const app=service(network([['crossref.org/works/10.1063',cr],['crossref.org/works/',json('',404)],['europepmc',{resultList:{result:[{doi:'10.1063/1.3456626',title:'Thin films.',pmid:'123',isOpenAccess:'N',pubYear:'2014'}]}}],['datacite',json('',404)]]).options)
  let r=await app.run('papers',{query:'Details of 10.1063/1.3456626: title and PMID.'});assert.deepEqual(r.result.dois,['10.1063/1.3456626']);assert.match(r.result.answer,/"Thin films" by Ana Mihi and B Two.*2014.*PMID: 123/);assert.equal(r.verification.status,'corroborated')
  r=await app.run('papers',{query:'10.9999/none'});assert.equal(r.result.total_matches,0);assert.match(r.result.answer,/No record exists/)
  const q=readQuery('peer-reviewed work on solar cells / light trapping with Mihi as first author, published in Advanced materials (Deerfield Beach, Fla.) in 2014',T)
  const c=readQuery('AlexNet (Krizhevsky, Sutskever, & Hinton, NeurIPS 2012)',T);assert.equal(c.author,'Krizhevsky');assert.equal(c.held,2012);assert.deepEqual(c.terms,['alexnet'])
  assert.equal(q.author,'Mihi');assert.equal(q.journal,'Advanced materials');assert.equal(q.held,2014);assert.deepEqual(q.terms,['solar','cells','light','trapping'])
})
test('the spare weather archive starts early, wins only when the first one fails, and an area estimate is named as one',async()=>{
  const from=Date.parse('2026-12-20T06:00:00Z'),nws={features:Array.from({length:24},(_,i)=>({properties:{timestamp:new Date(from+i*3600000+60000).toISOString(),temperature:{unitCode:'wmoUnit:degC',value:i===14?7:-2},rawMessage:''}}))}
  const station={icaoId:'KORD',name:'Chicago',lat:41.98,lon:-87.9,temp:1,obsTime:T/1000-600}
  const slow=async(_,url)=>{if(url.includes('bbox'))return [station];await new Promise(r=>setTimeout(r,2800));return Array.from({length:24},(_,i)=>({icaoId:'KORD',obsTime:from/1000+i*3600+60,temp:i===14?9:-4,wxString:null}))}
  const nasa={properties:{parameter:{T2M_MAX:{20261220:3},T2M_MIN:{20261220:-1},PRECTOTCORR:{20261220:0}}}}
  let r=await service(network([['aviationweather',slow],['api.weather.gov',nws],['nasa.gov',nasa]]).options).run('observed',{location:'Chicago',date:'2026-12-20'})
  assert.equal(r.result.temp_max_c,9);assert.equal(r.verification.checks[0].source,'NOAA Aviation Weather Center')
  r=await service(network([['aviationweather',json({},500)],['api.weather.gov',json({},500)],['nasa.gov',nasa]]).options).run('observed',{location:'Chicago',date:'2026-12-20'})
  assert.equal(r.result.temp_max_c,3);assert.match(r.result.answer,/estimate for the surrounding area/)
})
test('an older day is read from official station records, and from archived airport reports where there are none',async()=>{
  const day='2022-07-21',at=(id,lat,lon)=>({stations:[{id}],location:{coordinates:[lon,lat]}}),row=(id,x)=>({DATE:day,STATION:id,NAME:id,...x})
  const list={results:[at('USW00094847',42.23,-83.33),at('USW00014822',42.41,-83.01),at('USC00202015',42.3,-83.1),at('USW00000001',42.33,-83.05)]}
  const rows=[row('USW00094847',{TMAX:'32.2',TMAX_ATTRIBUTES:',,W',TMIN:'21.1',TMIN_ATTRIBUTES:',,W',PRCP:'7.4',PRCP_ATTRIBUTES:',,W,2400'}),row('USW00014822',{TMAX:'33.9',TMAX_ATTRIBUTES:',,W',TMIN:'23.3',TMIN_ATTRIBUTES:',,W',PRCP:'1.4',PRCP_ATTRIBUTES:',,W,'}),
    // Read at 7 in the morning, and a value that NOAA itself doubts.
    row('USC00202015',{TMAX:'20',TMAX_ATTRIBUTES:',,7,0700',TMIN:'10',TMIN_ATTRIBUTES:',,7,0700',PRCP:'50',PRCP_ATTRIBUTES:',,7,0700'}),row('USW00000001',{TMAX:'55',TMAX_ATTRIBUTES:',X,W',TMIN:'1',TMIN_ATTRIBUTES:',,W'})]
  const power={properties:{parameter:{T2M_MAX:{20220721:31.5},T2M_MIN:{20220721:21.5},PRECTOTCORR:{20220721:1.4}}}},go=(location,...more)=>service(network([...more,['nasa.gov',power]]).options).run('observed',{location,date:day})
  const archive=[['search/v1',list],['data/v1',rows]]
  let r=await go('Detroit Metro',...archive)
  assert.equal(r.result.location,'Detroit, MI, US');assert.equal(r.result.temp_max_c,33);assert.equal(r.result.temp_min_c,22.2);assert.equal(r.result.precipitation_mm,4.4);assert.equal(r.verification.status,'corroborated')
  r=await go('42.23, -83.33',...archive);assert.equal(r.result.temp_max_c,32.2);assert.equal(r.result.precipitation_mm,7.4)
  const metar=[{icaoId:'KDTW',name:'Detroit',lat:42.23,lon:-83.33,temp:1,obsTime:T/1000-600}],from=Date.parse(day+'T06:00:00Z')
  const csv='station,valid,tmpc,wxcodes\n'+Array.from({length:24},(_,i)=>'DTW,'+new Date(from+i*3600000+60000).toISOString().slice(0,16).replace('T',' ')+','+(i===14?31:20)+','+(i===3?'-RA':'')).join('\n')
  r=await go('Detroit',['search/v1',{results:[]}],['aviationweather',metar],['agron.iastate.edu',()=>new Response(csv)])
  assert.equal(r.result.temp_max_c,31);assert.equal(r.result.rain_reported_by_stations,true);assert.equal(r.result.precipitation_mm,1.4);assert.match(r.result.basis,/station reports/)
  // A recent day, while NOAA's own archive is down.
  const lately=Date.parse('2026-12-20T06:00:00Z'),recent='station,valid,tmpc,wxcodes\n'+Array.from({length:24},(_,i)=>'DTW,'+new Date(lately+i*3600000+60000).toISOString().slice(0,16).replace('T',' ')+','+(i===14?3:-5)+',').join('\n')
  const now=await service(network([['bbox',metar],['agron.iastate.edu',()=>new Response(recent)]]).options).run('observed',{location:'Detroit',date:'2026-12-20'})
  assert.equal(now.result.temp_max_c,3);assert.equal(now.verification.checks[0].source,'Iowa Environmental Mesonet')
  r=await go('Detroit');assert.equal(r.result.temp_max_c,31.5);assert.match(r.result.answer,/estimate for the surrounding area/)
})
test('airport reports overrule daily records that disagree with them or lie far away',async()=>{
  const day='2022-07-19',from=Date.parse(day+'T00:00:00Z')
  const go=(id,max,lat,lon,extra)=>service(network([['search/v1',{results:[{stations:[{id}],location:{coordinates:[lon,lat]}}]}],['data/v1',[{DATE:day,STATION:id,NAME:id,TMAX:String(max),TMAX_ATTRIBUTES:',,E',TMIN:'20',TMIN_ATTRIBUTES:',,E'}]],...extra]).options).run('observed',{location:'London',date:day})
  const airport=[['bbox',[{icaoId:'EGLC',name:'London City',lat:51.51,lon:0.05,temp:9,obsTime:T/1000-600}]],['agron.iastate.edu',()=>new Response('station,valid,tmpc,wxcodes\n'+Array.from({length:24},(_,i)=>'EGLC,'+new Date(from+i*3600000+60000).toISOString().slice(0,16).replace('T',' ')+','+(i===14?39:21)+',').join('\n'))]]
  let r=await go('FRE00100000',27.2,51.5,-0.2,airport);assert.equal(r.result.temp_max_c,39);assert.equal(r.verification.status,'conflict')
  r=await go('FRE00100000',39.6,51.5,-0.2,airport);assert.equal(r.result.temp_max_c,39.6)
  r=await go('FRE00100000',39.6,51.5,-0.65,airport);assert.equal(r.result.temp_max_c,39)
  // A British file holds the high of the 19th under the 18th.
  const row=(DATE,TMAX,TMIN)=>({DATE,STATION:'UKE00107650',NAME:'HEATHROW',TMAX,TMAX_ATTRIBUTES:',,E',TMIN,TMIN_ATTRIBUTES:',,E',PRCP:'5',PRCP_ATTRIBUTES:',,E'}),asked=[]
  r=await service(network([['search/v1',{results:[{stations:[{id:'UKE00107650'}],location:{coordinates:[-0.45,51.48]}}]}],['data/v1',(_,url)=>{asked.push(url);return [row('2022-07-18','40.2','17'),row(day,'27.2','20.1')]}]]).options).run('observed',{location:'London',date:day})
  assert.equal(r.result.temp_max_c,40.2);assert.equal(r.result.temp_min_c,20.1);assert.equal(r.result.precipitation_mm,null);assert.match(asked[0],/startDate=2022-07-18&endDate=2022-07-19/)
  // Heathrow's other file has another source, and its days are right.
  const other=(DATE,TMAX,mark)=>({DATE,STATION:'UKM00003772',NAME:'HEATHROW',TMAX,TMAX_ATTRIBUTES:',,'+mark,TMIN:'18',TMIN_ATTRIBUTES:',,S'}),british=(...list)=>service(network([['search/v1',{results:[{stations:[{id:'UKM00003772'}],location:{coordinates:[-0.45,51.48]}}]}],['data/v1',list]]).options).run('observed',{location:'London',date:day})
  assert.equal((await british(other('2022-07-18','37','S'),other(day,'39.8','S'))).result.temp_max_c,39.8)
  assert.equal((await british(other('2022-07-18','39.9','E'),other(day,'27','S'))).result.temp_max_c,39.9)
  await assert.rejects(british(other('2022-07-18','37','S'),other(day,'27','E')))
  assert.match(findPlace('Bay Area').name,/San Francisco/)
})
test('a foreign branch never stands in for the company that owns it',async()=>{
  const rec=(name,number,country,category)=>{const r=lei(name,number,country);r.attributes.entity.category=category;r.attributes.entity.legalAddress.country=country;return r}
  const app=service(network([['gleif.org',{data:[rec('Tata Consultancy Services','990365474','NO','BRANCH'),rec('TATA CONSULTANCY SERVICES LIMITED','L22210','IN','GENERAL')]}]]).options)
  assert.equal((await app.run('registry',{company:'Tata Consultancy Services'})).result.registration_id,'L22210')
  const v=await app.run('vendor',{vendor:'Tata Consultancy Services'});assert.match(v.result.answer,/TATA CONSULTANCY SERVICES LIMITED is active.*Others share the name: Tata Consultancy Services \(Norway, branch\)/)
})
test('a busy tax register is asked again, and companies that share a name are listed',async()=>{
  let n=0
  const app=service(network([['taxation_customs',()=>++n<3?{valid:false,userError:'MS_MAX_CONCURRENT_REQ'}:{valid:true,userError:'VALID',name:'ACME GMBH',address:'A'}],['gleif.org',{data:[]}]]).options)
  const v=await app.run('vendor',{vendor:'Acme GmbH',vat_number:'DE143454214'});assert.equal(v.result.valid,true);assert.equal(n,3)
  const rec=(name,number,country,born)=>{const r=lei(name,number,country);r.attributes.entity.legalAddress.country=country;r.attributes.entity.creationDate=born+'T00:00:00Z';return r}
  const two=service(network([['gleif.org',{data:[rec('INFOSYS S.R.L.','IT1','IT','2014-01-01'),rec('INFOSYS LIMITED','L85110','IN','1981-07-02')]}]]).options)
  const r=await two.run('registry',{company:'Infosys'});assert.equal(r.result.registration_id,'L85110');assert.match(r.result.answer,/Other companies share this name: INFOSYS S\.R\.L\. \(Italy\)/)
})
test('a website certificate is judged on its dates, its name and its chain to a trusted root',()=>{
  const read=f=>new X509Certificate(readFileSync(new URL('../fixtures/'+f,import.meta.url))),site=read('site-certificate.txt'),root=read('root-certificate.txt'),trust=new Map([[root.subject,[root]]]),now=Date.parse('2027-01-01T00:00:00Z')
  const ok=judge('good.example.com',[site.raw,root.raw],now,trust);assert.equal(ok.valid,true);assert.equal(ok.issuer,'Test Trust');assert.equal(judge('a.good.example.com',[site.raw],now,trust).valid,true)
  assert.match(judge('bad.com',[site.raw],now,trust).faults.join(),/issued for good\.example\.com/);assert.match(judge('good.example.com',[site.raw],Date.parse('2045-01-01'),trust).faults.join(),/expired on 2035/)
  assert.match(judge('good.example.com',[site.raw,root.raw],now).faults.join(),/does not lead to a certificate authority/);assert.match(judge('x.com',[root.raw],now).faults.join(),/self-signed/)
  // A server's reply may stop in the middle of a record or decline with an alert.
  const certs=[site.raw,root.raw].map(c=>Buffer.concat([Buffer.from([c.length>>16,c.length>>8&255,c.length&255]),c])),list=Buffer.concat(certs),body=Buffer.concat([Buffer.from([list.length>>16,list.length>>8&255,list.length&255]),list]),message=Buffer.concat([Buffer.from([11,body.length>>16,body.length>>8&255,body.length&255]),body])
  const cut=700,record=b=>Buffer.concat([Buffer.from([22,3,3,b.length>>8,b.length&255]),b]),flow=Buffer.concat([record(message.subarray(0,cut)),record(message.subarray(cut))])
  assert.equal(presented(flow.subarray(0,400)),null);assert.equal(presented(flow.subarray(0,900)),null);assert.deepEqual(presented(flow).map(c=>c.length),[site.raw.length,root.raw.length])
  assert.throws(()=>presented(Buffer.from([21,3,3,0,2,2,70])),e=>e.alert===70);assert.equal(greeting('a.com')[0],22)
})
test('a named paper is the arXiv original, not a later copy that is cited more',async()=>{
  const title='Attention Is All You Need'
  const app=service(network([['api.crossref.org',{message:{'total-results':1,items:[{DOI:'10.65215/copy',title:[title],issued:{'date-parts':[[2025]]},'is-referenced-by-count':900}]}}],['europepmc',{hitCount:0,resultList:{result:[]}}],['openalex',json('',429)],
    ['datacite',{data:[{attributes:{doi:'10.48550/arxiv.1706.03762',titles:[{title}],publicationYear:2017,creators:[{familyName:'Vaswani',name:'Vaswani, Ashish'}],citationCount:3}}],meta:{total:1}}],['export.arxiv',json('',429)]]).options)
  const r=await app.run('papers',{query:title});assert.equal(r.result.dois[0],'10.48550/arxiv.1706.03762');assert.ok(!r.result.dois.includes('10.65215/copy'))
  const alone=service(network([['crossref',{message:{'total-results':1,items:[{DOI:'10.65215/copy',title:[title],issued:{'date-parts':[[2025]]},type:'posted-content'}]}}]]).options)
  const later=await alone.run('papers',{query:title});assert.match(later.result.brief,/arXiv did not answer/)
})
test('the chance of rain covers the hours asked, not the six hours after them',async()=>{
  const row=i=>({time:new Date(T+i*3600000).toISOString(),data:{instant:{details:{air_temperature:3,relative_humidity:70}},next_1_hours:{summary:{symbol_code:'clearsky_day'},details:{precipitation_amount:0,probability_of_precipitation:2}},
    next_6_hours:{summary:{symbol_code:i>18?'rain':'clearsky_day'},details:{precipitation_amount:i>18?4:0,probability_of_precipitation:i>18?94:3,air_temperature_max:4,air_temperature_min:2}}}})
  const r=await service(network([['api.met.no',{properties:{meta:{units:{air_temperature:'celsius'}},timeseries:Array.from({length:60},(_,i)=>row(i))}}]]).options).run('weather',{location:'Oslo',window_hours:24},'WEATHER_FORECAST_GENERAL')
  assert.equal(r.result.precipitation_probability_pct,2);assert.equal(r.result.condition,'clear sky');assert.match(r.result.precipitation_probability_basis,/^official/)
  // Six-hourly rows: 27 hours from noon end three hours into the fifth block, so half of its 6 mm counts.
  const block=i=>({time:new Date(T+i*6*3600000).toISOString(),data:{instant:{details:{air_temperature:3,relative_humidity:70}},next_6_hours:{summary:{symbol_code:'rain'},details:{precipitation_amount:i===4?6:0,probability_of_precipitation:i===4?90:4,air_temperature_max:4,air_temperature_min:2}}}})
  const l=await service(network([['api.met.no',{properties:{meta:{units:{air_temperature:'celsius'}},timeseries:Array.from({length:20},(_,i)=>block(i))}}]]).options).run('weather',{location:'Oslo',window_hours:27},'WEATHER_FORECAST_GENERAL')
  assert.equal(l.result.precipitation_mm,3);assert.equal(l.result.precipitation_probability_pct,4)
})
test('macro answers for the current year with the newest month, or the latest annual figure and a note',async()=>{
  const go=(q,...net)=>service(network(net).options).run('macro',q)
  const eu={value:{'0':6.4,'1':6.5,'3':6.1,'4':6.2,'5':6.3},dimension:{geo:{category:{index:{EA21:0,EA20:1}}},time:{category:{index:{'2026-09':0,'2026-10':1,'2026-11':2}}}}}
  const a=await go({country:'EUR',year:2026},['eurostat',eu]);assert.deepEqual([a.result.country_code,a.result.rate_pct,a.result.period,a.result.frequency],['EMU',6.5,'2026-10','monthly'])
  const b=await go({country:'United States',year:2026},['sdmx.oecd',json(['REF_AREA,TIME_PERIOD,OBS_VALUE','USA,2026-11,4','USA,2026-10,4.1'].join('\n'))]);assert.deepEqual([b.result.rate_pct,b.result.year,b.verification.status],[4,2026,'single_source'])
  const c=await go({country:'India',year:2026});assert.ok(c.result.year<2026);assert.equal(c.result.requested_year,2026);assert.match(c.result.answer,/^The 2026 annual figure is not published yet/)
  await assert.rejects(go({country:'India',year:2031}),{status:404});await assert.rejects(go({country:'India',year:1961},['worldbank.org',[{},null]]),{status:404})
})
