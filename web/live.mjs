// Live answers. The list, forms and results are built from the miner catalogue, so a new miner needs no change here.
const $=q=>document.querySelector(q)
export const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
export const out=(text,href)=>{const a=el('a',text);a.href=/^https?:\/\//.test(href)?href:'#';a.target='_blank';a.rel='noopener noreferrer';return a}
export const when=t=>{const d=new Date(t);return isNaN(d)?String(t):d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}
export const words=k=>{const s=k.replace(/_(GENERAL|CVSS|CERT|INDICATOR)$/,'').replaceAll('_',' ').toLowerCase().replace(/\b(cve|fx|ai|api|dns|ip|sla|ssl|url|kyc|sku|tvl|us|usd|eur|cad|sek|llm|b2b|id|lei|cik|epss|cvss|doi|dois|vat|eta|asx|tx)\b/g,w=>w.toUpperCase());return s[0].toUpperCase()+s.slice(1)}
const cap=s=>s&&s[0].toUpperCase()+s.slice(1)
const number=v=>Math.abs(v)>=1000?v.toLocaleString('en',{maximumFractionDigits:2}):String(+v.toPrecision(7))
const date=/^\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:\d\d)$/
const show=v=>typeof v==='number'?number(v):typeof v==='boolean'?(v?'Yes':'No'):v===null||v===''?'Not given':Array.isArray(v)?v.map(show).join(', '):typeof v==='object'?Object.entries(v).map(([k,x])=>words(k)+' '+show(x)).join(', '):v.split(' to ').every(p=>date.test(p))?v.split(' to ').map(when).join(' to '):String(v)
function facts(rows){const d=el('dl','','facts');for(const [k,v] of rows){const b=el('div'),dd=el('dd');dd.append(v);b.append(el('dt',k),dd);d.append(b)}return d}
function fold(title,...body){const d=el('details');d.append(el('summary',title),...body);return d}

// The older two-node Ethereum check has no public route. It appears only on this computer, and only until the wallet miner is there.
const ether=g=>{const [a,b='']=g.split('.'),w=(BigInt(a)*10n**9n+BigInt(b.padEnd(9,'0'))).toString().padStart(19,'0');return w.slice(0,-18).replace(/\B(?=(\d{3})+$)/g,',')+('.'+w.slice(-18)).replace(/\.?0+$/,'')}
const local={slug:'ethereum',name:'Ethereum balance',summary:'Asks two public nodes for the same finalized block and shows a balance only if they agree.',sources:[{name:'Two public Ethereum nodes'}],limitations:['Both nodes receive the address you enter.'],
  intents:[{intent:'ETHEREUM_BALANCE',answer:['balance'],example:{address:'0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2'},params:[{name:'address',type:'string',required:true,description:'A public address. The example is the wrapped ether contract.'},{name:'block',type:'integer',min:0,description:'Leave empty for the latest finalized block'}]}],
  async ask(f,signal){
    const r=await fetch('/api/ethereum',{method:'POST',signal,headers:{'content-type':'application/json'},body:JSON.stringify({address:f.address,chain:1,metric:'balance',block:f.block??'finalized'})}),d=await r.json()
    if(!r.ok)return [r,{error:{message:d.error||'The nodes did not answer'}}]
    return [r,{miner:'ethereum',intent:'ETHEREUM_BALANCE',result:{balance:ether(d.balance_gwei)+' ETH',account_nonce:d.tx_count,block:String(d.block),block_hash:d.block_hash},served_at:d.checked_at,limitations:[],
      verification:{status:'corroborated',method:'same balance, nonce and block hash from both nodes',checks:[]},provenance:d.sources.map(s=>({source:s.replace('https://',''),url:s,ok:true,retrieved_at:d.checked_at}))}]
  }}

let list=null
export function catalogue(){
  return list??=fetch('/v1/miners').then(async r=>{
    if(!r.ok)throw Error()
    const {miners}=await r.json()
    return ['localhost','127.0.0.1'].includes(location.hostname)&&!miners.some(m=>m.slug==='wallet')?[...miners,local]:miners
  }).catch(e=>{list=null;throw e})
}
export async function ask(question){
  const [r,all]=await Promise.all([fetch('/v1/route',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question}),signal:AbortSignal.timeout(8000)}),catalogue()])
  if(!r.ok)throw Error()
  const d=await r.json(),miner=d.routed&&all.find(m=>m.slug===d.miner)
  return miner?{kind:'live',id:miner.slug,title:choices(miner).length>1?title(d.intent):miner.name,from:from(miner),input:{intent:d.intent,...d.input},using:Object.values(d.input).map(show).join(', ')}:null
}
export const from=m=>{const n=m.sources.map(s=>s.name.split(',')[0]);return n.length>2?n[0]+' and '+(n.length-1)+' others':n.join(' and ')}

// Intents that take the same inputs and give the same answer differ only by a default, so people see one.
export function choices(m){const seen=new Set();return m.intents.filter(i=>{const k=i.params.map(p=>p.name)+'|'+i.answer;return !seen.has(k)&&seen.add(k)})}
const titles={WEATHER_CHECK_TEMPERATURE:'Temperature now',WEATHER_FORECAST_GENERAL:'Forecast',STORM_ALERT_GENERAL:'Storm risk',CURRENCY_EXCHANGE_CONVERT:'Convert money'}
export const title=i=>titles[i]||(i.startsWith('FX_NOW')?'Rate per US dollar':words(i))
const labels={cve_id:'CVE identifiers',from_currency:'From',to_currency:'To',window_hours:'Hours ahead',node_or_zone:'Grid node or zone',interval_start:'Hour starting',route_or_flight:'Airport or route',vat_number:'VAT number',query:'Topic',hashrate_eh_s:'Network hashrate, EH/s',subsidy_only_sats_per_ph_day:'Without fees, sats',average_fees_sats:'Average fees, sats',peak_wind_kmh:'Peak wind, km/h',faa_updated:'FAA updated',official_alerts_checked:'Official alerts checked',when:'Covers',window:'Covers',total_supply_exact:'Exact supply',epss_available:'EPSS available'}
const label=k=>labels[k]||words(k)

// Our own estimate comes in steps of ten, where 5 and 95 stand for the open ends.
const rain=r=>{const p=r.precipitation_probability_pct,chance='% chance of rain or snow';return /estimate/.test(r.precipitation_probability_basis)?(p<10?'under 10':p>90?'over 90':'roughly '+p)+chance+' (our estimate)':p+chance}
const month=p=>new Date(p+'-01').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})
// How each answer reads at a glance. Anything not listed falls back to the first declared answer field.
const heads={
  WEATHER_CHECK_TEMPERATURE:r=>[number(r.temperature_c)+' °C',r.location],
  WEATHER_FORECAST_GENERAL:r=>[number(r.temp_min_c)+' to '+number(r.temp_max_c)+' °C',r.location+'. '+cap(r.condition)+(r.precipitation_probability_pct===null?'':', '+rain(r))],
  STORM_ALERT_GENERAL:r=>[words(r.risk_level)+' risk',r.location+'. Gusts to '+number(r.peak_gust_kmh)+' km/h, '+number(r.precipitation_mm)+' mm of rain or snow'],
  CVE_LOOKUP_CVSS:r=>[r.cvss_score===null?'Not scored yet':r.cvss_score+' out of 10',r.cve_id+(r.severity?', '+r.severity.toLowerCase()+' severity':'')],
  VULNERABILITY_TRIAGE_GENERAL:r=>[r.ranking[0].action+': '+r.ranking[0].cve_id,r.ranking.length>1?r.ranking.length+' vulnerabilities, most urgent first':''],
  CORPORATE_REGISTRY_LOOKUP_GENERAL:r=>[r.legal_name,(r.active===true?'Active':r.active===false?'Not active':'Status unknown')+' in the register'],
  CURRENCY_EXCHANGE_CONVERT:r=>[number(r.converted_amount)+' '+r.to_currency,'for '+number(r.amount)+' '+r.from_currency],
  MACRO_ECONOMIC_INDICATOR_GENERAL:r=>[number(r.rate_pct)+'%',words(r.indicator)+' in '+r.country+', '+(r.frequency==='monthly'&&r.period?month(r.period):r.year)+(r.requested_year?'. No annual figure for '+r.requested_year+' is published yet':'')],
  VENDOR_VERIFY_GENERAL:r=>[r.decision==='pass'?'Supplier matches':r.valid===false?'VAT number not valid':'Needs a closer look',r.reason],
  GRID_POWER_PRICE_GENERAL:r=>['$'+r.lmp_usd_per_mwh.toFixed(2),'per MWh at '+r.node_or_zone+', '+r.market],
  MINING_HASHPRICE_VERIFY_GENERAL:r=>[number(r.hashprice_sats_per_ph_day)+' sats','per PH/s per day at block '+r.block_height],
  TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL:r=>[number(r.total_supply)+' '+r.token,'on '+words(r.chain)+' at block '+r.block],
  REGULATORY_FILING_MONITOR_GENERAL:r=>[r.filing_count+(r.filing_count===1?' filing':' filings'),r.entity+', '+r.period],
  WALLET_BALANCE_CHECK_GENERAL:r=>[number(r.balance)+' '+r.token_symbol,'held by '+(r.name||r.address)+' on '+cap(r.chain)],
  WEATHER_FORECAST_VERIFY_GENERAL:r=>[r.forecast_held===true?'The forecast held':r.forecast_held===false?'The forecast did not hold':r.temp_max_c===null?cap(r.condition||'No reading'):number(r.temp_min_c)+' to '+number(r.temp_max_c)+' °C',r.location+' on '+r.date+(r.condition?', '+r.condition:'')],
  DNS_RECORD_LOOKUP_GENERAL:r=>[r.has_record?r.record_count+' '+r.record_type+(r.record_count===1?' record':' records'):'No '+r.record_type+' record',r.name],
  SSL_VERIFICATION_CERT:r=>[r.certificate_valid?'Certificate is valid':'Certificate is not valid',r.host+(r.reasons.length?': '+r.reasons.join('; '):'')],
  TRAVEL_DISRUPTION_GENERAL:r=>[r.disrupted?'Disrupted':'No disruption reported',cap(r.status)],
  ACADEMIC_SEARCH_GENERAL:r=>[r.papers.length+(r.papers.length===1?' paper':' papers'),'closest of '+number(r.total_matches)+' records']
}
const spent=new Set('answer brief requested_year certificate_valid host reasons paper_titles dois urls references latitude longitude decision reason active legal_name temperature_c temp_min_c temp_max_c condition precipitation_probability_pct precipitation_probability_basis location risk_level peak_gust_kmh precipitation_mm cvss_score cvss_base_score cve_id severity converted_amount amount from_currency to_currency rate_pct indicator country year lmp_usd_per_mwh hashprice_sats_per_ph_day total_supply block_height filing_count entity period disrupted status total_matches search_terms route_or_flight native_currency currency match_score valid name_matches'.split(' '))
const rows={
  ranking:x=>[x.rank+'. '+x.cve_id,x.reasons.join('. '),x.action],
  papers:x=>[out(x.title,'https://doi.org/'+x.doi.split('/').map(encodeURIComponent).join('/')),[x.venue,x.year,'found in '+x.indexes.join(' and ')].filter(Boolean).join(', ')],
  filings:x=>[out(x.form+(x.report_period?' for the period to '+x.report_period:''),x.url),'Filed '+x.filed],
  events:x=>[x.airport+', '+x.kind,[x.reason,x.from&&'from '+x.from,x.until&&'until '+x.until].filter(Boolean).join(' ')],
  verdicts:x=>[cap(x.what)+': forecast '+number(x.forecast)+', observed '+show(x.observed),'Counts as held if '+x.rule,x.held===null?'Not known yet':x.held?'Held':'Missed'],
  drivers:x=>[cap(x.reason),'risk '+number(x.risk)],
  official_alerts:x=>[x.event,x.headline],
  other_candidates:x=>[x.legal_name,'Number '+x.registration_id+', '+x.jurisdiction+', name match '+Math.round(x.match_score*100)+'%']
}
const listTitles={verdicts:'Forecast against observation',ranking:'In order of urgency',papers:'',filings:'',events:'Notices',drivers:'What drives the risk',official_alerts:'Official alerts',other_candidates:'Similar names'}
function items(key,values){
  const s=el('section'),ol=el('ol','','found'),head=listTitles[key]??words(key)
  if(head)s.append(el('h3',head))
  for(const v of values){
    const [a,b,tag]=rows[key]?rows[key](v):typeof v==='object'?[show(Object.values(v)[0]),show(Object.fromEntries(Object.entries(v).slice(1)))]:[show(v)]
    const li=el('li'),strong=el('strong');strong.append(a);li.append(strong);if(tag)li.append(el('em',tag));if(b)li.append(el('span',b));ol.append(li)
  }
  s.append(ol);return s
}

// The mark is the logo: two readings that overlap, stand apart, or stand alone.
const marks={corroborated:'<path d="M12 4l8 8-8 8-8-8z"/><path d="M20 4l8 8-8 8-8-8z"/><path class="fill" d="M16 8l4 4-4 4-4-4z"/>',conflict:'<path d="M8 4l8 8-8 8-8-8z"/><path d="M24 4l8 8-8 8-8-8z"/>',single_source:'<path d="M16 4l8 8-8 8-8-8z"/>',computed:'<path class="fill" d="M16 4l8 8-8 8-8-8z"/>'}
function verdict(v){
  const p=el('div','','verdict '+v.status),named=new Set(v.checks.filter(c=>c.agrees&&c.source).map(c=>c.source)).size,failed=v.checks.find(c=>c.agrees===false)
  const line={corroborated:named>1?named+' sources agree':'Sources agree',conflict:failed?.check?'One check failed':'Sources disagree',single_source:'One source',computed:'Calculated'}[v.status]||words(v.status)
  const note={conflict:'Read the comparison before you rely on this.',single_source:'This was not compared with a second source.'}[v.status]
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','-1 2 34 20');icon.setAttribute('aria-hidden','true');icon.innerHTML=marks[v.status]||marks.single_source
  const text=el('p');text.append(el('strong',line));if(note)text.append(' '+note);p.append(icon,text);return p
}
// Readings on one shared scale, with the allowed difference shaded when the miner states one.
function compare(d){
  const {checks,tolerance_pct}=d.verification,s=el('section'),read=checks.filter(c=>c.source&&typeof c.value==='number'&&!c.check&&!c.cve_id),spans=checks.filter(c=>typeof c.high_c==='number')
  if(!checks.length)return null
  s.append(el('h3',spans.length>1||read.length>1?'What each source said':'What was checked'))
  const set=spans.length>1?spans:read
  if(set.length>1){
    const low=c=>c.value??c.low_c,high=c=>c.value??c.high_c,mid=tolerance_pct?d.result.rate:null
    let lo=Math.min(...set.map(low)),hi=Math.max(...set.map(high))
    if(d.intent==='CVE_LOOKUP_CVSS'){lo=0;hi=10}
    else if(mid){const reach=Math.max(mid*tolerance_pct/100,hi-mid,mid-lo)*1.35;lo=mid-reach;hi=mid+reach}
    else{const pad=(hi-lo)*.25||Math.abs(hi)*.1||1;lo-=pad;hi+=pad}
    const at=v=>(v-lo)/(hi-lo)*100+'%',ul=el('ul','','readings'),unit=spans.length||d.result.temperature_c!==undefined?' °C':''
    for(const c of set){
      const li=el('li',''),name=el('span',c.source,'who'),track=el('span','','track'),mark=el('i')
      const meta=[c.station&&'station '+c.station,c.distance_km!==undefined&&number(c.distance_km)+' km away',c.reference_date,c.observed_at&&when(c.observed_at),c.assessor&&'scored by '+c.assessor].filter(Boolean).join(', ')
      if(meta)name.append(el('small',meta))
      if(mid){const band=el('b');band.style.setProperty('--from',at(mid*(1-tolerance_pct/100)));band.style.setProperty('--to',at(mid*(1+tolerance_pct/100)));track.append(band)}
      mark.style.setProperty('--from',at(low(c)));mark.style.setProperty('--to',at(high(c)));if(c.high_c!==undefined)mark.className='span'
      track.setAttribute('aria-hidden','true');track.append(mark)
      const gap=c.difference_pct?(Math.abs(c.difference_pct)<.01?'under 0.01':Math.abs(c.difference_pct).toFixed(2))+'% '+(c.difference_pct<0?'lower':'higher'):''
      const value=el('span',c.high_c!==undefined?number(c.low_c)+' to '+number(c.high_c)+unit:number(c.value)+unit,'value')
      if(!c.agrees){li.className='off';value.append(el('small','Outside the limit'))}else if(gap)value.append(el('small',gap))
      li.append(name,value,track);ul.append(li)
    }
    s.append(ul)
    if(mid)s.append(el('p','The shaded range is the allowed difference of '+tolerance_pct+'%.','hint'))
  }else{
    const ul=el('ul','','checks')
    // One line per vulnerability, naming what each database gave.
    const byCve=Object.values(Object.groupBy(checks,c=>c.cve_id??'')).filter(g=>g[0].cve_id).map(g=>({check:g[0].cve_id,value:g.map(c=>c.source+' '+show(c.value)).join(', '),agrees:g.every(c=>c.agrees)}))
    for(const c of byCve.length?byCve:checks){
      const li=el('li','',c.agrees===false?'off':''),what=cap(c.check||'')
      li.append(el('b',c.agrees===false?'Failed':'Passed'),el('span',what||c.source))
      const value=[what&&c.source,typeof c.value==='string'||typeof c.value==='number'?show(c.value)+(c.of?' of '+c.of:''):''].filter(Boolean).join(': ')
      if(value)li.append(el('small',value));ul.append(li)
    }
    s.append(ul)
  }
  const m=d.verification.method;s.append(el('p','Method: '+m+'.','hint'));return s
}
export function answer(d,input,miner){
  const r=d.result,first=miner?.intents.find(i=>i.intent===d.intent)?.answer[0],[big,sub]=(heads[d.intent]||(d.intent.startsWith('FX_NOW')?r=>[number(r.rate)+' '+r.currency,'for 1 US dollar']:r=>[show(r[first]??Object.values(r)[0]),first?label(first):'']))(r)
  const parts=[verdict(d.verification),el('p',big,'big')]
  if(sub)parts.push(el('p',sub,'sub'))
  if(d.provenance.some(p=>p.cache==='stale'))parts.push(el('p','A source could not be reached, so its last saved copy was used. Check the times below.','bad'))
  const lists=Object.entries(r).filter(([k,v])=>Array.isArray(v)&&v.length&&!spent.has(k)&&typeof v[0]==='object'),later=k=>k==='other_candidates'
  for(const [k,v] of lists)if(!later(k))parts.push(items(k,v))
  const seen=compare(d);if(seen)parts.push(seen)
  if(r.description)parts.push(el('p',r.description))
  for(const [k,v] of lists)if(later(k))parts.push(items(k,v))
  const rest=Object.entries(r).filter(([k,v])=>!spent.has(k)&&k!==first&&k!=='description'&&v!==null&&!(Array.isArray(v)&&(!v.length||typeof v[0]==='object')))
  if(rest.length)parts.push(facts(rest.map(([k,v])=>[label(k),/^(cik|block|year|decimals)$/.test(k)?String(v):show(v)])))
  if(r.references?.length){const ul=el('ul','','links');for(const u of r.references.slice(0,8)){const li=el('li');li.append(out(u.replace(/^https?:\/\//,''),u));ul.append(li)}parts.push(fold(r.references.length+' references',ul))}
  const ok=d.provenance.filter(p=>p.ok),src=el('ul','','found')
  for(const p of d.provenance){
    const li=el('li'),strong=el('strong');strong.append(out(p.source,p.url));li.append(strong)
    li.append(el('span',p.ok?({hit:'Reused from a moment ago, fetched ',stale:'Saved copy, fetched '}[p.cache]||'Fetched ')+when(p.retrieved_at)+(p.ms?' in '+p.ms+' ms':'')+(p.license?'. '+p.license:''):'Did not answer. '+(p.error?.message||p.error||'')))
    if(p.sha256)li.append(el('code','SHA-256 '+p.sha256));src.append(li)
  }
  parts.push(fold(ok.length+(ok.length===1?' request':' requests')+' to '+new Set(ok.map(p=>p.source)).size+(new Set(ok.map(p=>p.source)).size===1?' source':' sources'),src))
  if(d.limitations?.length){const ul=el('ul','','limits');for(const l of d.limitations)ul.append(el('li',l));parts.push(fold('What this does not tell you',ul))}
  const pre=el('pre',JSON.stringify(d,null,2));pre.tabIndex=0
  const code=[];if(d.miner!=='ethereum'){const c=el('pre',"curl -X POST "+location.origin+"/v1/"+d.miner+" \\\n  -H 'content-type: application/json' \\\n  -d '"+JSON.stringify({intent:d.intent,...input}).replaceAll("'","'\\''")+"'");c.tabIndex=0;code.push(el('p','The same answer from your own code:'),c)}
  parts.push(fold('Full record'+(code.length?' and API request':''),...code,pre))
  const row=el('div','','row'),save=el('button','Save JSON'),share=el('button','Copy link'),note=el('span');save.type=share.type='button';note.setAttribute('role','status')
  save.onclick=()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([pre.textContent],{type:'application/json'}));a.download='IntelMesh-'+d.miner+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);note.textContent='Saved'}
  share.onclick=async()=>{const to='#/live/'+d.miner+'?'+new URLSearchParams({intent:d.intent,...input});try{await navigator.clipboard.writeText(location.href.split('#')[0]+to);note.textContent='Link copied. It contains your input.'}catch{history.replaceState(null,'',to);note.textContent='Copy the link from the address bar.'}}
  row.append(save,share,note);parts.push(row);return parts
}

// Form
const money=['USD','INR','EUR','GBP','JPY','CAD','AUD','CHF','CNY','SGD','HKD','BRL','KRW','MXN','NZD','SEK','NOK','DKK','PLN','ZAR','TRY']
function control(p,value){
  const l=el('label',p.type==='boolean'?'':label(p.name)),coin=/(^|_)currency$/.test(p.name),f=el(coin?'select':'input')
  f.name=p.name
  if(p.type==='boolean'){f.type='checkbox';f.checked=String(value)==='true';l.className='tick';l.append(f,label(p.name));return l}
  if(coin){for(const c of new Set([...money,...(/^[A-Z]{3}$/.test(value)?[value]:[])]))f.add(new Option(c,c));f.value=value??p.default??'USD'}
  else{f.value=value??'';f.autocomplete='off';f.spellcheck=false;f.maxLength=p.maxLength??200;if(p.type==='number')f.inputMode='decimal';if(p.type==='integer')f.inputMode='numeric'
    if(!p.required&&p.default===undefined)f.placeholder='Optional';else if(p.default!==undefined&&value===undefined)f.value=p.default}
  l.append(f);if(p.description&&!coin)l.append(el('span',p.description,'hint'));return l
}
function read(form,intent){
  const input={}
  for(const p of intent.params){
    const f=form.elements[p.name],v=p.type==='boolean'?f.checked:f.value.trim()
    if(p.type==='boolean'){if(v)input[p.name]=true;continue}
    if(!v){if(p.required)throw [f,'Enter '+label(p.name).toLowerCase()+'.'];continue}
    if(p.type==='string'){if(p.minLength&&v.length<p.minLength)throw [f,label(p.name)+' needs at least '+p.minLength+' characters.'];input[p.name]=v;continue}
    const n=Number(v)
    if(!Number.isFinite(n)||p.type==='integer'&&!Number.isSafeInteger(n))throw [f,label(p.name)+' must be a '+(p.type==='integer'?'whole number.':'number.')]
    if(n<p.min||n>p.max)throw [f,label(p.name)+' must be '+(p.max===undefined?'at least '+p.min:'from '+p.min+' to '+number(p.max))+'.']
    input[p.name]=n
  }
  return input
}
let turn=0
function open(miner,intentName,params,go){
  const box=$('#source'),options=choices(miner)
  const same=miner.intents.find(i=>i.intent===intentName),intent=same?options.find(i=>i.intent===same.intent)||options.find(i=>i.params.map(p=>p.name)+''===same.params.map(p=>p.name)+''&&i.answer+''===same.answer+''):options[0]
  turn++
  const back=el('a','All sources','back');back.href='#/live'
  const h=el('h2',miner.name),form=el('form'),reply=el('div','','answer'),button=el('button','Get answer','primary')
  h.tabIndex=-1;h.setAttribute('aria-level',$('#live').classList.contains('open')?1:2);reply.setAttribute('role','status');form.noValidate=true
  box.replaceChildren(back,h,el('p',miner.summary))
  if(options.length>1){const nav=el('nav','','tabs');nav.setAttribute('aria-label','Question');for(const i of options){const a=el('a',title(i.intent));a.href='#/live/'+miner.slug+'?intent='+i.intent;if(i===intent)a.setAttribute('aria-current','true');nav.append(a)}box.append(nav)}
  const given=Object.fromEntries([...params].filter(([k])=>intent.params.some(p=>p.name===k))),start=Object.keys(given).length?given:intent.example
  const fields=intent.params.map(p=>control(p,start[p.name]))
  if(intent.params[0]?.name==='from_currency'&&intent.params[1]?.name==='to_currency'){
    const pair=el('div','','pair swap'),swap=el('button');swap.type='button';swap.id='swap';swap.setAttribute('aria-label','Swap currencies')
    swap.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h12l-3.5-3.5M17 16H5l3.5 3.5"/></svg>'
    swap.onclick=()=>{const a=form.elements.from_currency,b=form.elements.to_currency;[a.value,b.value]=[b.value,a.value];clear()}
    const [a,b]=fields.splice(0,2);pair.append(a,swap,b);fields.push(pair)
  }
  form.append(...fields,button);box.append(form,reply)
  let busy=false
  function clear(){turn++;busy=false;button.removeAttribute('aria-disabled');reply.replaceChildren()}
  function fail(message,retry,sources=[]){
    const down=sources.filter(p=>!p.ok).map(p=>p.source)
    reply.replaceChildren(el('p',message,'bad'));if(down.length)reply.append(el('p','No answer from '+[...new Set(down)].join(', ')+'.'))
    if(retry){reply.append(el('p','No saved or sample value is shown in its place.'));const b=el('button','Try again');b.type='button';b.onclick=()=>form.requestSubmit(button);reply.append(b)}
  }
  form.oninput=clear
  form.onsubmit=async e=>{
    e?.preventDefault();if(busy)return
    let input;try{input=read(form,intent)}catch(bad){if(!Array.isArray(bad))throw bad;fail(bad[1]);bad[0].focus();return}
    const mine=++turn;busy=true;button.setAttribute('aria-disabled','true')
    const wait=el('div','','asking'),ul=el('ul');wait.append(el('p','Asking and comparing'),ul);for(const s of miner.sources)ul.append(el('li',s.name));reply.replaceChildren(wait)
    try{
      const signal=AbortSignal.timeout(30000)
      const [r,d]=miner.ask?await miner.ask(input,signal):await fetch('/v1/'+miner.slug,{method:'POST',signal,headers:{'content-type':'application/json'},body:JSON.stringify({intent:intent.intent,...input})}).then(async r=>[r,await r.json()])
      if(mine!==turn)return
      if(r.ok){reply.replaceChildren(...answer(d,input,miner));if(reply.getBoundingClientRect().top>innerHeight*.45)reply.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}else fail((d.error?.message||'The sources did not answer').replace(/\.?$/,'.'),d.error?.retryable!==false&&r.status!==400,d.provenance)
    }catch(e){if(mine===turn)fail(navigator.onLine?(e.name==='TimeoutError'?'The sources took longer than 30 seconds.':'The sources could not be reached.'):'You are offline. Reconnect, then try again.',true)}
    finally{if(mine===turn){busy=false;button.removeAttribute('aria-disabled')}}
  }
  if(go)form.onsubmit()
  return h
}
function menu(all,current){
  const nav=$('#livenav'),q=$('#livesearch').value.trim().toLowerCase();nav.replaceChildren()
  for(const m of all){
    if(q&&!(m.name+' '+m.summary+' '+m.intents.map(i=>words(i.intent))+' '+m.sources.map(s=>s.name)).toLowerCase().includes(q))continue
    const a=el('a',m.name);a.href='#/live/'+m.slug;a.append(el('span',from(m)));if(m===current)a.setAttribute('aria-current','page');nav.append(a)
  }
  if(!nav.children.length)nav.append(el('p','Nothing matches. Try “weather”, “rates” or “company”.'))
}
// Returns the title of the page that is now open.
export async function openLive(id,params,go){
  const all=await catalogue(),miner=all.find(m=>m.slug===id)
  $('#live').classList.toggle('open',!!miner)
  menu(all,miner||all[0]);$('#livesearch').oninput=()=>menu(all,miner||all[0])
  const heading=open(miner||all[0],params.get('intent'),params,go)
  return miner?{title:miner.name,heading}:null
}

let loaded=false
const breakable=name=>{const s=el('span');name.split('_').forEach((w,i)=>{if(i)s.append('_',document.createElement('wbr'));s.append(w)});return s}
export async function readiness(){
  if(loaded)return
  loaded=true
  const box=$('#readiness')
  try{
    const r=await fetch('/evidence.json');if(!r.ok)throw Error()
    const d=await r.json(),day=t=>new Date(t).toLocaleDateString(undefined,{dateStyle:'long',timeZone:'UTC'})
    const table=(names,rows)=>{const wrap=el('div','','scroll'),t=el('table'),h=el('tr');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',names[0]+' table');h.append(...names.map(n=>{const x=el('th',n);x.scope='col';return x}));t.append(h)
      for(const row of rows){const tr=el('tr');row.forEach((c,i)=>{const x=el(i?'td':'th');if(!i)x.scope='row';x.append(c);tr.append(x)});t.append(tr)}wrap.append(t);return wrap}
    const paid=el('section'),a=el('section'),b=el('section'),q=d.receipts,ul=el('ul','','receipts'),money=n=>'$'+n.toFixed(2)
    paid.append(el('h2','Real questions through Telegraph'),el('p','On '+day(q.at)+' IntelMesh sent '+q.asks.length+' questions through the Telegraph testnet, where other providers answered them. We compared each answer with a source outside Telegraph, and '+q.asks.filter(x=>x.agrees).length+' of '+q.asks.length+' agreed. They were paid for with free test money.'))
    for(const x of q.asks){
      const li=el('li'),proof=facts([['Receipt',x.receipt],['Signal',x.signal],['Epoch',String(x.epoch)]]),head=verdict({status:x.agrees?'corroborated':'conflict',checks:[]})
      head.querySelector('strong').textContent=x.agrees?'Agrees':'Does not agree';head.querySelector('p').lastChild.nodeType===3&&head.querySelector('p').lastChild.remove()
      li.append(head,el('h3',x.question),facts([['Answer',x.answer],['Reference',x.reference],['Provider',x.miner],['Took',(x.ms/1000).toFixed(1)+' seconds']]),fold('Payment receipt',proof));ul.append(li)
    }
    const named=[...new Set(q.named.map(x=>x.about))]
    paid.append(ul,el('h3','The same question to two providers'),el('p','A high rank did not guarantee an answer. These replies were not checked against another source.'),
      table(['Question','First provider','Second provider'],named.map(k=>[k,...q.named.filter(x=>x.about===k).map(x=>{const s=el('span',x.said??'No usable answer');s.append(el('small',x.miner));return s})])),
      el('p','The test balance fell from '+money(q.before)+' to '+money(q.after)+' for the whole run. Telegraph did not state whether any answer was complete.','hint'))
    const seen=el('p','','links');seen.append(out('Telegraph run with every answer and receipt',q.run));paid.append(seen)
    a.append(el('h2','Readiness to answer on Telegraph'),el('p','IntelMesh was not registered when this was measured, so no question had been routed to it. On '+day(d.at)+' the official Telegraph server returned these published contracts, and IntelMesh’s sample answers matched their fields.'),
      table(['Contract','Local response'],d.contracts.map(c=>[breakable(c.name),c.p50_ms.toFixed(2)+' ms'])),
      el('p','Local response is the median of '+d.contracts[0].n+' requests on one machine with synthetic source data. It excludes internet time.','hint'))
    b.append(el('h2','Exchange rates against a second source'),el('p','Four European Central Bank rates for 18 December 2026, compared with Bank of Canada rates. A basis point is one hundredth of a percent, and our limit is 50.'),
      table(['Pair','Basis points apart','Limit used'],d.pairs.map(p=>{const used=Math.round(p.bps/p.limit*100)+'%',x=el('meter'),s=el('span','','share');x.max=p.limit;x.value=p.bps;x.setAttribute('aria-label',p.key+' limit used');s.append(x,used);return [p.key+' / USD',p.bps.toFixed(2),s]})))
    const src=el('p');src.append(out('Measurement run','https://github.com/pawansatoshi/IntelMesh/actions/runs/'+d.run));src.className='links'
    b.append(src);box.replaceChildren(paid,a,b)
  }catch{loaded=false;box.replaceChildren(el('p','Network evidence did not load. Reopen this page to retry.','bad'))}
}
