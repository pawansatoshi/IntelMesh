// Live acceptance run against the real public sources. Writes evidence and fails only if a required case fails.
// Usage: node tests/miners/live.mjs <output.json> [base URL of a running service]
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {service,miners} from '../../miners/index.mjs'
import {held} from '../../miners/manifest.mjs'
const [out,base]=process.argv.slice(2),app=base?null:service()
const day=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10)
const near=(v,x,t)=>Math.abs(v-x)<=t
// Each case states an expectation that comes from outside this code. `error` cases must be refused.
const cases=[
  ['papers',{query:'peer-reviewed papers on perovskite solar cell stability since 2023'},r=>r.dois.length>=5&&r.papers.every(p=>p.year>=2023)&&r.paper_titles.filter(t=>/perovskite/i.test(t)).length>=5],
  ['papers',{query:'CRISPR base editing sickle cell disease'},r=>r.dois.length>=5&&r.paper_titles.some(t=>/sickle/i.test(t))],
  ['papers',{query:'Reversible multi-agent reasoning for knowledge-enhanced multi-hop QA, EMNLP 2025. Give the title and DOI.'},r=>/reversible.*multi-agent|multi-agent.*reversible/i.test(r.paper_titles[0])&&/^10\.18653\/v1\/2025/.test(r.dois[0])],
  ['papers',{query:'Attention is all you need'},r=>/^attention is all you need$/i.test(r.paper_titles[0])],
  ['papers',{query:'zzqxv blorptang wuggletron'},r=>r.dois.length===0],
  ['papers',{query:'the of and'},{error:400}],
  ['weather',{location:'London'},r=>r.temperature_c>-15&&r.temperature_c<25&&/London, GB/.test(r.location)],
  ['weather',{location:'Tokyo'},r=>r.temperature_c>-10&&r.temperature_c<25],
  ['weather',{location:'Karachi'},r=>r.temperature_c>0&&r.temperature_c<40],
  ['weather',{location:'Portland, Maine'},r=>near(r.latitude,43.66,0.1)],
  ['weather',{location:'Boston, US',window_hours:24},r=>r.temp_max_c>=r.temp_min_c&&r.condition],
  ['weather',{location:'Sydney, Australia',window_hours:120},r=>r.temp_max_c>=r.temp_min_c&&r.temp_max_c>10],
  ['weather',{location:'Qwzxville'},{error:404}],
  ['weather',{location:'London',window_hours:900},{error:400}],
  ['STORM_ALERT_GENERAL',{location:'Miami, Florida'},r=>r.risk_score>=0&&r.risk_score<=1&&r.official_alerts_checked&&r.peak_gust_kmh>0],
  ['STORM_ALERT_GENERAL',{location:'Bergen, Norway',window_hours:48},r=>r.risk_score>=0&&r.peak_gust_kmh>0],
  ['STORM_ALERT_GENERAL',{location:'Manila'},r=>['LOW','MODERATE','HIGH','SEVERE'].includes(r.risk_level)],
  ['cve',{cve_id:'CVE-2021-44228'},r=>r.cvss_score===10&&r.severity==='CRITICAL'&&!!r.known_exploited_since],
  ['cve',{cve_id:'cve-2014-0160'},r=>r.cvss_score===7.5],
  ['cve',{cve_id:'CVE-2024-3094'},r=>r.cvss_score===10],
  ['cve',{cve_id:'CVE-1999-99999'},{error:404}],
  ['cve',{cve_id:'log4shell'},{error:400}],
  ['triage',{cve_id:'CVE-2016-2183'},r=>r.cvss_base_score===7.5],
  ['triage',{cve_id:'CVE-2016-2183, CVE-2021-44228, CVE-2024-3094',internet_facing:true},r=>r.ranking[0].cve_id==='CVE-2021-44228'&&r.ranking.length===3&&r.epss_available],
  ['registry',{company:'Equinor ASA',jurisdiction:'Norway'},r=>r.registration_id==='923609016'&&r.active],
  ['registry',{company:'Apple Inc.',jurisdiction:'United States'},r=>r.lei==='HWUPKR0MPOU8FGXBT394'],
  ['registry',{company:'Danone',jurisdiction:'France'},r=>r.registration_id==='552032534'],
  ['registry',{company:'Tesco PLC',jurisdiction:'UK'},r=>/445790/.test(r.registration_id)&&r.active],
  ['registry',{company:'Qwzxv Nonexistent Holdings',jurisdiction:'Germany'},r=>r.found===false&&r.legal_name===null&&/does not prove/.test(r.answer)],
  ['fx',{currency:'EUR'},r=>r.rate>0.6&&r.rate<1.2],
  ['fx',{currency:'CAD'},r=>r.rate>1.1&&r.rate<1.7],
  ['fx',{currency:'SEK'},r=>r.rate>7&&r.rate<13],
  ['fx',{from_currency:'USD',to_currency:'INR',amount:250},r=>near(r.converted_amount,250*r.rate,0.01)&&r.rate>70],
  ['fx',{from_currency:'USD',to_currency:'XXX'},{error:404}],
  ['macro',{indicator:'unemployment rate',country:'Kenya'},r=>r.country_code==='KEN'&&r.rate_pct>1&&r.rate_pct<20],
  ['macro',{country:'India',year:2020},r=>r.country_code==='IND'&&r.year===2020&&r.rate_pct>2&&r.rate_pct<15],
  ['macro',{indicator:'inflation',country:'United States',year:2022},r=>near(r.rate_pct,8,0.05)],
  ['macro',{indicator:'moon phase',country:'India'},{error:400}],
  ['macro',{indicator:'inflation',country:'United States'},r=>r.frequency==='annual'||/^\d{4}-\d\d$/.test(r.period)&&r.rate_pct>0&&r.rate_pct<10],
  ['macro',{indicator:'policy rate',country:'United States'},r=>r.target_range_high_pct-r.target_range_low_pct===0.25],
  ['macro',{indicator:'government debt to gdp',country:'Japan'},{error:400}],
  ['fx',{from_currency:'AED',to_currency:'USD',amount:100},r=>near(r.converted_amount,27.23,0.4)],
  ['weather',{location:'Frankfurt'},r=>/Frankfurt am Main/.test(r.location)],
  ['registry',{company:'Siemens AG',jurisdiction:'Germany'},r=>/^Siemens A/.test(r.legal_name)],
  ['registry',{company:'Volvo AB',jurisdiction:'Sweden'},r=>/556012-?5790/.test(r.registration_id)],
  ['power',{node_or_zone:'HB_HOUSTON'},r=>Number.isFinite(r.lmp_usd_per_mwh)&&r.node_or_zone==='HB_HOUSTON'],
  ['power',{node_or_zone:'Great Britain'},r=>Number.isFinite(r.native_price)&&r.native_currency==='GBP'],
  ['supply',{token:'PYUSD on ethereum'},r=>r.token==='PYUSD'&&r.total_supply>1e6],
  ['vendor',{vendor:'Google Ireland Limited',vat_number:'IE6388047V'},r=>r.valid&&r.name_matches&&r.decision==='pass'],
  ['vendor',{vendor:'Acme Widgets',vat_number:'IE6388047V'},r=>r.valid&&r.decision==='review'],
  ['vendor',{vendor:'Nobody',vat_number:'IE0000000A'},r=>r.valid===false],
  ['vendor',{vendor:'EQUINOR ASA',vat_number:'NO923609016MVA'},r=>r.valid&&r.decision==='pass'],
  ['vendor',{vendor:'EQUINOR ASA',vat_number:'NO999999999MVA'},r=>r.valid===false&&r.decision==='reject'],
  ['power',{node_or_zone:'SP15',interval_start:day(-2)+'T20:00:00Z'},r=>Number.isFinite(r.lmp_usd_per_mwh)&&r.node_or_zone==='TH_SP15_GEN-APND'],
  ['power',{node_or_zone:'DE-LU',interval_start:day(-2)+'T12:00:00Z'},r=>Number.isFinite(r.lmp_usd_per_mwh)&&r.native_currency==='EUR'],
  ['power',{node_or_zone:'France',interval_start:day(-2)+'T12:00:00Z'},r=>Number.isFinite(r.native_price)&&r.node_or_zone==='FR'],
  ['power',{node_or_zone:'NOWHERE'},{error:404}],
  ['power',{node_or_zone:'San Diego Gas & Electric default load aggregation point',interval_start:day(-2)+'T20:00:00Z'},r=>r.node_or_zone==='DLAP_SDGE-APND'],
  ['power',{node_or_zone:'Statnett Norway',interval_start:day(-2)+'T12:00:00Z'},r=>r.node_or_zone==='NO2'],
  // The five places Telegraph asked about on 29 December 2026, when rain was left out, and a window longer than the feed.
  ...[['San Antonio, Paraguay',36],['Singapore',24],['Mbeya, Tanzania',72],['Los Angeles, USA',24],['Tokyo',24],['Sydney, Australia',240]].map(([location,window_hours])=>
    ['WEATHER_FORECAST_GENERAL',{location,window_hours},r=>Number.isFinite(r.temp_max_c)&&Number.isFinite(r.precipitation_probability_pct)&&(r.precipitation_mm<1||/rain|snow|sleet|shower|drizzle|storm/i.test(r.condition))]),
  ['WEATHER_FORECAST_GENERAL',{location:'Oslo, Norway',window_hours:24},r=>/^official/.test(r.precipitation_probability_basis)&&(r.precipitation_mm>0||r.precipitation_probability_pct<60)],
  ...[['EUR','EMU'],['United States','USA'],['India','IND']].map(([country,code])=>['MACRO_ECONOMIC_INDICATOR_GENERAL',{country,year:new Date().getUTCFullYear()},r=>r.country_code===code&&Number.isFinite(r.rate_pct)&&(r.frequency==='monthly'||r.requested_year>r.year)]),
  ['ACADEMIC_SEARCH_GENERAL',{query:'Attention is all you need'},r=>r.dois[0]==='10.48550/arxiv.1706.03762'],
  ['WEATHER_FORECAST_GENERAL',{location:'Sheffield, Ohio',window_hours:6},r=>/Ohio/.test(r.location)&&Number.isFinite(r.temp_max_c)],
  ['hashprice',{block_height:840000},r=>r.block_height===840000&&r.hashprice_sats_per_ph_day>r.subsidy_only_sats_per_ph_day],
  ['hashprice',{block_height:900000},r=>near(r.subsidy_only_sats_per_ph_day,51700,3000)],
  ['hashprice',{},r=>r.block_height>900000],
  ['hashprice',{block_height:90000000},{error:404}],
  ['supply',{token:'USDC on ethereum'},r=>r.token==='USDC'&&r.total_supply>1e9],
  ['supply',{token:'UNI'},r=>r.total_supply===1e9],
  ['supply',{token:'USDC on base'},r=>r.token==='USDC'&&r.total_supply>1e8],
  ['supply',{token:'0x000000000000000000000000000000000000dEaD on ethereum'},{error:404}],
  ['wallet',{address:'vitalik.eth',chain:'ethereum'},r=>r.address==='0xd8da6bf26964af9d7eed9e03e53415d37aa96045'&&r.token_symbol==='ETH'&&r.balance>0],
  ['wallet',{address:'0x00000000219ab540356cBB839Cbe05303d7705Fa',chain:'ethereum'},r=>r.balance>3e7&&r.balance<1.3e8],
  ['wallet',{address:'0x4200000000000000000000000000000000000006',chain:'base'},r=>r.balance>1000&&r.token_symbol==='ETH'],
  ['wallet',{address:'0xBA12222222228d8Ba445958a75a0704d566BF2C8',chain:'ethereum',token:'USDC'},r=>r.token_symbol==='USDC'&&r.balance>=0],
  ['wallet',{address:'zzqxv-blorptang-wuggletron.eth',chain:'ethereum'},{error:404}],
  ['wallet',{address:'vitalik.eth',chain:'solana'},{error:400}],
  ['wallet',{address:'9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM',chain:'solana'},r=>r.balance>1000&&r.token_symbol==='SOL'],
  ['wallet',{address:'0x8894E0a0c962CB723c1976a4421c95949bE2D4E3',chain:'BNB Smart Chain'},r=>r.balance>0&&r.token_symbol==='BNB'&&r.chain==='bsc'],
  ['wallet',{address:'5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9',chain:'solana'},r=>r.balance>0&&r.token_symbol==='SOL'],
  ['wallet',{address:'5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9',chain:'solana',token:'USDC'},r=>r.balance>0&&r.token_symbol==='USDC'],
  ['wallet',{address:'34xp4vRoCGJym3xR7yCVPFHoCNxv4Twseo',chain:'bitcoin'},r=>r.balance>=0&&/\d independent source/.test(r.answer)&&r.token_symbol==='BTC'],
  ['observed',{location:'Lisbon',date:day(-6),forecast_temp_max_c:45},r=>r.temp_max_c>5&&r.temp_max_c<30&&r.temp_min_c<=r.temp_max_c&&r.precipitation_mm>=0&&r.forecast_held===false],
  ['observed',{location:'Chicago',date:day(-2)},r=>r.temp_max_c>-35&&r.temp_max_c<25&&r.temp_min_c<=r.temp_max_c],
  // Mumbai flooded on 26 July 2005: official gauges recorded up to 944 mm that day.
  ['observed',{location:'Mumbai',date:'2005-07-26',forecast_precipitation_mm:0},r=>r.precipitation_mm>50&&r.forecast_held===false],
  ['observed',{location:'Detroit Metro',date:'2022-07-21'},r=>/Detroit, MI/.test(r.location)&&r.temp_max_c>=32&&r.temp_max_c<=34.5&&/station/.test(r.basis)],
  // The day Britain first passed 40 °C. NOAA's daily file has it under the day before.
  ['observed',{location:'London',date:'2022-07-19'},r=>r.temp_max_c>=34&&r.temp_max_c<=41],
  ['observed',{location:'London',date:day(3)},{error:400}],
  ['dns',{name:'gmail.com',record_type:'MX',expected:'gmail-smtp-in.l.google.com'},r=>r.has_record&&r.expected_found&&r.record_count===5],
  ['dns',{name:'one.one.one.one',record_type:'A'},r=>r.records.join()==='1.0.0.1,1.1.1.1'&&r.identical_values],
  ['dns',{name:'_dmarc.google.com',record_type:'TXT'},r=>/^v=DMARC1/.test(r.records[0])],
  ['dns',{name:'example.com',record_type:'CNAME'},r=>r.has_record===false&&r.response_code==='NOERROR'],
  ['dns',{name:'zzqxv-blorptang-wuggletron.com',record_type:'A'},r=>r.has_record===false&&r.response_code==='NXDOMAIN'],
  ['dns',{name:'8.8.8.8',record_type:'PTR'},r=>r.records[0]==='dns.google'],
  ['dns',{name:'cloudflare.com',record_type:'SOA'},r=>r.has_record&&r.record_count===1],
  ['dns',{name:'dnssec-failed.org',record_type:'A'},r=>r.has_record===false&&r.response_code==='SERVFAIL'],
  ['dns',{name:'https://example.com/path',record_type:'A'},r=>r.has_record&&r.name.replace(/\.$/,'')==='example.com'],
  ['certificate',{host:'google.com'},r=>r.certificate_valid===true&&!!r.issuer],
  ['certificate',{host:'https://github.com/about'},r=>r.certificate_valid===true&&r.days_left>0],
  ['certificate',{host:'expired.badssl.com'},r=>r.certificate_valid===false&&/expired/.test(r.answer)],
  ['certificate',{host:'self-signed.badssl.com'},r=>r.certificate_valid===false&&r.self_signed],
  ['certificate',{host:'wrong.host.badssl.com'},r=>r.certificate_valid===false&&/issued for/.test(r.answer)],
  ['certificate',{host:'untrusted-root.badssl.com'},r=>r.certificate_valid===false],
  ['certificate',{host:'www.wikipedia.org'},r=>r.certificate_valid===true],
  ['certificate',{host:'www.cloudflare.com'},r=>r.certificate_valid===true],
  ['certificate',{host:'192.168.0.1'},{error:400}],
  ['filings',{entity:'TSLA',period:'365 days',form:'10-Q'},r=>r.filing_count>=2&&r.filings.every(f=>/^10-Q/.test(f.form))],
  ['airport',{route_or_flight:'JFK-LAX'},r=>typeof r.disrupted==='boolean'&&r.airports.length===2],
  ['airport',{route_or_flight:'UA328'},{error:400}]
]
async function call(slug,input){
  const url=(base??'http://local')+'/v1/'+slug,init={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}
  let r
  for(let i=0;;i++){
    r=base?await fetch(url,{...init,signal:AbortSignal.timeout(60000)}):await app.handle(new Request(url,init))
    // Some locations keep the previous code for a while. Its reply says nothing about this commit, so ask again.
    const by=r.headers.get('x-commit')
    if(!base||!process.env.GITHUB_SHA||!by||by===process.env.GITHUB_SHA||i>=20)break
    console.log('OLD CODE answered',slug,by.slice(0,7));await r.body?.cancel();await new Promise(done=>setTimeout(done,3000))
  }
  if(process.env.GITHUB_SHA&&base&&r.headers.get('x-commit')&&r.headers.get('x-commit')!==process.env.GITHUB_SHA)return {status:0,body:{error:{code:'wrong_commit',message:'Not answered by this commit'}}}
  const text=await r.text()
  // A host can answer with its own error page, which is a failed case and must be recorded as one.
  try{return {status:r.status,body:JSON.parse(text)}}catch{return {status:r.status,body:{error:{code:'not_json',message:(text.match(/Error \d{4}|error code: \d+|<title>[^<]*/i)?.[0]??text.slice(0,120)).replace('<title>','').trim()}}}}
}
// Old and new code can both answer for a while after a deployment. Start only when ten replies in a row name this commit.
if(base&&process.env.GITHUB_SHA){
  let same=0
  for(let i=0;i<90&&same<10;i++){
    const health=await fetch(base+'/v1/health').then(r=>r.json()).catch(()=>null)
    same=health?.commit===process.env.GITHUB_SHA?same+1:0
    await new Promise(r=>setTimeout(r,same?300:1000))
  }
  if(same<10){console.log('FAIL the address does not serve commit',process.env.GITHUB_SHA);process.exit(1)}
}
const results=[]
// MINERS=entered runs the miners in the registration files. MINERS=held runs the others. Neither changes a case,
// except that a held miner the address does not list must answer 404 instead.
const only=process.env.MINERS,slugOf=name=>miners.find(m=>m.slug===name||m.intents[name]).slug
const chosen=only?cases.filter(([name])=>(slugOf(name) in held)===(only==='held')):cases
if(base&&only==='held'){
  const listed=(await(await fetch(base+'/v1/miners')).json()).miners.map(m=>m.slug)
  for(const c of chosen)if(!listed.includes(slugOf(c[0]))){console.log('NOT SERVED',c[0],held[slugOf(c[0])]);c[2]={error:404}}
}
if(only)console.log('SCOPE',only,[...new Set(chosen.map(c=>slugOf(c[0])))].join(', '))
// Different miners run side by side. Cases for one miner stay in order, so each source sees normal traffic.
async function work([miner,input,expected]){
  const began=performance.now()
  const {status,body}=await call(miner,input),ms=Math.round(performance.now()-began)
  let pass=false
  try{pass=typeof expected==='function'?status===200&&!!expected(body.result):status===expected.error}catch{}
  results.push({miner,input,expected:typeof expected==='function'?expected.toString().slice(3):'HTTP '+expected.error,pass,status,ms,intent:body.intent,
    result:body.result,verification:body.verification,error:body.error,provenance:body.provenance})
  console.log(pass?'PASS':'FAIL',miner,JSON.stringify(input),status,ms+'ms',body.verification?.status??body.error?.message??'',pass?'':String(JSON.stringify(body.result??body.provenance??body.error)).slice(0,900))
}
const groups=Map.groupBy(chosen,c=>c[0])
await Promise.all([...groups.values()].map(async group=>{for(const c of group)await work(c)}))
for(const r of results)for(const c of [...(r.provenance??[]).filter(p=>!p.ok),...(r.verification?.checks??[]).filter(c=>c.agrees===false)])console.log('NOTE',r.miner,JSON.stringify(r.input),JSON.stringify(c).slice(0,300))
if(!base&&process.env.CHECK_ZONES==='yes'){
  // Confirm each SMARD series id against a second source. Used for this check only, never served.
  const start=Date.parse(day(-2)+'T12:00:00Z'),s=(await import('../../miners/kernel.mjs')).kernel().session(),{smardPrice}=await import('../../miners/infrastructure.mjs')
  for(const [zone,bzn] of ['DE-LU','AT','BE','NO2','DK1','DK2','FR','IT-North','NL','PL','CH','SI','CZ','HU'].map(z=>[z,z]))try{
    const mine=await smardPrice(s,zone,start),d=await s.get('check','https://api.energy-charts.info/price?bzn='+bzn+'&start='+day(-2)+'&end='+day(-2),{gap:3000,retries:1})
    const p=d.price.filter((_,i)=>d.unix_seconds[i]*1000>=start&&d.unix_seconds[i]*1000<start+3600000),other=p.reduce((a,b)=>a+b,0)/p.length
    console.log('ZONE',zone,near(mine,other,0.02)?'match':'MISMATCH',mine,other.toFixed(3))
  }catch(e){console.log('ZONE',zone,'unchecked',e.message)}
}
if(!base){
  // The path used when mempool.space is down has to give the same number from the other explorer.
  const real=fetch,spare=service({request:(url,init)=>url.includes('mempool.space')?Promise.reject(new TypeError('blocked for this check')):real(url,init)})
  const [a,b]=await Promise.all([app,spare].map(x=>x.run('hashprice',{block_height:900000}).catch(e=>({error:e.message}))))
  const same=!!a.result&&near(a.result.hashprice_sats_per_ph_day,b.result?.hashprice_sats_per_ph_day,0.01)
  console.log(same?'PASS':'FAIL','hashprice without mempool.space',a.result?.hashprice_sats_per_ph_day??a.error,b.result?.hashprice_sats_per_ph_day??b.error)
  results.push({miner:'hashprice',input:{block_height:900000,mempool_blocked:true},expected:'the same number as with mempool.space',pass:same,status:0,ms:0})
}
const by={}
for(const r of results){const b=by[r.miner]??={cases:0,passed:0,ms:[]};b.cases++;b.passed+=r.pass;if(r.status===200)b.ms.push(r.ms)}
for(const b of Object.values(by))b.ms.sort((x,y)=>x-y)
const health=base?await(await fetch(base+'/v1/health')).json():{sources:app.report()}
writeFileSync(out,JSON.stringify({kind:'live',address:base??null,scope:only??'all',at:new Date().toISOString(),commit:process.env.GITHUB_SHA??null,run:process.env.GITHUB_RUN_ID?'https://github.com/'+process.env.GITHUB_REPOSITORY+'/actions/runs/'+process.env.GITHUB_RUN_ID:null,target:base??'in process',
  passed:results.filter(r=>r.pass).length,total:results.length,miners:by,sources:health.sources,results},null,1))
console.log('TOTAL',results.filter(r=>r.pass).length+'/'+results.length)
console.log('SOURCES',JSON.stringify(health.sources))
// Copy the evidence into the log, so it survives after the artifact expires.
for(const part of gzipSync(readFileSync(out)).toString('base64').match(/.{1,8000}/g))console.log('EVIDENCE '+part)
process.exitCode=results.every(r=>r.pass)?0:1
