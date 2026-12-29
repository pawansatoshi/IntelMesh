// Miner catalogue, input checks, question routing and the web handler.
import {kernel,MinerError,invalid,missing} from './kernel.mjs'
import {fx} from './money.mjs'
import {macro} from './macro.mjs'
import {cve,triage} from './security.mjs'
import {registry,vendor,filings} from './companies.mjs'
import {findPlace,papers,weather} from './science.mjs'
import {observed} from './observed.mjs'
import {dns} from './names.mjs'
import {certificate} from './certificate.mjs'
import {hashprice,power,airport,supply,wallet} from './infrastructure.mjs'
export const version='1.0.0'
export const miners=[papers,weather,cve,triage,registry,fx,macro,vendor,power,hashprice,supply,wallet,observed,filings,airport,dns,certificate]
// Built and tested, but not offered at the public address or entered, with the reason.
export const held={filings:'The SEC refuses requests whose contact has no email address, and the owner shares only the project name and link'}
const bySlug=new Map(miners.map(m=>[m.slug,m])),byIntent=new Map(miners.flatMap(m=>Object.keys(m.intents).map(i=>[i,m])))

// `question` is the caller's own words, which every question type accepts. It decides emphasis, such as the order asked for, and never replaces an input.
function check(spec,given){
  if(!given||typeof given!=='object'||Array.isArray(given))throw invalid('Send the inputs as a JSON object')
  const {question,...input}=given,asked=typeof question==='string'?question.trim().slice(0,2000):''
  const out={},extra=Object.keys(input).find(k=>!Object.hasOwn(spec,k))
  if(extra!==undefined)throw invalid('Unknown input "'+extra.slice(0,40)+'". Expected: '+Object.keys(spec).join(', '))
  for(const [name,p] of Object.entries(spec)){
    let v=input[name]
    if(v===undefined||v===null||v===''){
      if(p.required&&!p.lenient)throw invalid(name+' is required. '+(p.description??''))
      if(p.default!==undefined)out[name]=p.default
      continue
    }
    if(p.type==='string'){
      if(typeof v==='number')v=String(v)
      if(typeof v!=='string')throw invalid(name+' must be text')
      v=v.trim()
      if(v.length<(p.minLength??1)||v.length>(p.maxLength??200))throw invalid(name+' must be '+(p.minLength??1)+' to '+(p.maxLength??200)+' characters')
      if(p.pattern&&!p.pattern.test(v))throw invalid(name+' is not valid. '+p.description)
    }else if(p.type==='boolean'){
      if(v==='true')v=true
      else if(v==='false')v=false
      if(typeof v!=='boolean')throw invalid(name+' must be true or false')
    }else{
      if(typeof v==='string'&&/^-?\d+(\.\d+)?$/.test(v.trim()))v=Number(v)
      if(typeof v!=='number'||!Number.isFinite(v)||(p.type==='integer'&&!Number.isSafeInteger(v)))throw invalid(name+' must be '+(p.type==='integer'?'a whole number':'a number'))
      if(v<p.min||v>p.max)throw invalid(name+' must be from '+p.min+' to '+p.max)
    }
    out[name]=v
  }
  if(asked)out.question=asked
  return out
}
// Several intents can share a miner. Pick by name, or by which inputs were sent.
function choose(miner,intent,input){
  const all=Object.keys(miner.intents)
  if(intent!==undefined){
    if(typeof intent!=='string'||!Object.hasOwn(miner.intents,intent))throw invalid(miner.slug+' does not serve that intent. Expected: '+all.join(', '))
    return intent
  }
  if(!input||typeof input!=='object')return all[0]
  if(miner===fx){
    if(input.from_currency||input.to_currency)return 'CURRENCY_EXCHANGE_CONVERT'
    const named='FX_NOW_'+(typeof input.currency==='string'?input.currency.trim().toUpperCase():'')
    return Object.hasOwn(miner.intents,named)?named:'FX_NOW_EUR'
  }
  if(miner===weather)return input.window_hours!==undefined?'WEATHER_FORECAST_GENERAL':'WEATHER_CHECK_TEMPERATURE'
  return all[0]
}
export const describe=m=>({slug:m.slug,name:m.name,summary:m.summary,missions:m.missions,sources:m.sources,limitations:m.limitations,
  intents:Object.entries(m.intents).map(([intent,i])=>({intent,answer:i.answer,example:i.example,params:Object.entries(i.params).map(([name,{pattern,lenient,...p}])=>({name,required:false,...p}))}))})

// Deterministic question routing. It abstains instead of guessing.
const codes='EUR|USD|GBP|CAD|SEK|INR|JPY|CHF|AUD|NOK|DKK|CNY|NZD|SGD|HKD|ZAR|BRL|MXN|PLN|KRW|TRY'
const named=[[/canadian dollars?/gi,'CAD'],[/australian dollars?/gi,'AUD'],[/new zealand dollars?/gi,'NZD'],[/singapore dollars?/gi,'SGD'],[/hong kong dollars?/gi,'HKD'],[/swiss francs?/gi,'CHF'],[/swedish kron(?:a|or)/gi,'SEK'],[/norwegian kron(?:e|er)/gi,'NOK'],[/danish kron(?:e|er)/gi,'DKK'],
  [/mexican pesos?/gi,'MXN'],[/brazilian rea(?:l|is)/gi,'BRL'],[/korean won/gi,'KRW'],[/turkish liras?/gi,'TRY'],[/(?:south african )?rand\b/gi,'ZAR'],[/(?:polish )?zlot(?:y|ys|ych)\b/gi,'PLN'],[/(?:chinese )?(?:yuan|renminbi)/gi,'CNY'],[/(?:japanese )?yen\b/gi,'JPY'],[/euros?\b/gi,'EUR'],
  [/(?:british )?pounds?(?: sterling)?\b/gi,'GBP'],[/(?:indian )rupees?\b/gi,'INR'],[/(?<!(?:pakistani|lankan|nepali|nepalese|mauritian) )rupees?\b/gi,'INR'],[/(?:US |american )dollars?\b/gi,'USD'],[/(?<!(?:taiwan|jamaican|fijian|bermudian|liberian|namibian|barbadian|bahamian) )dollars?\b/gi,'USD']]
// Write amounts and currency names as codes: "$100 to rupees" becomes "100 USD to INR".
function spellCodes(t){
  let out=t.replace(/(?<=\d),(?=\d{3})/g,'').replace(/(?<![A-Za-z])([$€£₹¥])\s?(\d+(?:\.\d+)?)/g,(_,sign,n)=>n+' '+{'$':'USD','€':'EUR','£':'GBP','₹':'INR','¥':'JPY'}[sign])
  for(const [pattern,code] of named)out=out.replace(new RegExp('(?<![\\p{L}])(?:'+pattern.source+')','giu'),code)
  if(!/\d|\b(convert|exchange|rate)\b/i.test(out))return out
  return out.replace(new RegExp('\\b('+codes+')\\b','gi'),c=>c==='try'?c:c.toUpperCase()).replace(/\b([A-Z]{3}) (to|in) try\b/,'$1 $2 TRY')
}
// A place written with a capital, or any words that are a listed place when typed without one.
const after=String.raw`(?=\s+(?:right|now|today|tonight|tomorrow|over|in|for|on|this|next|currently)\b|[?.!]|$)`
const placed=words=>new RegExp(String.raw`\b(?:${words})\s+([A-Z][\p{L}.' -]+?(?:,\s*[A-Z][\p{L}. ]+?)?)`+after,'u')
const typed=words=>new RegExp(String.raw`\b(?:${words})\s+([\p{L}.' -]+?(?:,\s*[\p{L}. ]+?)?)`+after,'giu')
function placeIn(t,words){
  const exact=t.match(placed(words))?.[1]
  if(exact)return exact
  for(const [,name] of t.matchAll(typed(words)))try{findPlace(name,{wide:false});return name}catch{}
}
const rules=[
  ['cve and triage',t=>{const ids=[...new Set(t.match(/CVE-\d{4}-\d{4,}/gi)??[])];return ids.length&&(ids.length>1||/\b(rank|triage|priorit|patch first|exploit)/i.test(t)?['VULNERABILITY_TRIAGE_GENERAL',{cve_id:ids.join(', '),...(/internet[- ]facing|public[- ]facing/i.test(t)?{internet_facing:true}:{})}]:['CVE_LOOKUP_CVSS',{cve_id:ids[0]}])}],
  ['EU VAT number',t=>{const n=t.match(/\b(?:AT|BE|BG|CY|CZ|DE|DK|EE|EL|ES|FI|FR|HR|HU|IE|IT|LT|LU|LV|MT|NL|PL|PT|RO|SE|SI|SK|XI)[A-Z0-9]{8,12}\b/),v=t.match(/(?:vendor|supplier|company)\s+(.+?)(?:\s+(?:with|using|VAT|has|before|\()|,|\?|$)/i);return n&&/\d{5}/.test(n[0])&&v&&['VENDOR_VERIFY_GENERAL',{vendor:v[1].trim(),vat_number:n[0]}]}],
  ['two currencies',t=>{
    const text=spellCodes(t),pair=[...new Set(text.match(new RegExp('\\b('+codes+')\\b','g'))??[])]
    if(pair.length!==2)return
    // The amount belongs to the currency it touches: "how many EUR is 100 USD" converts from USD.
    const n=text.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*('+codes+')\\b'))
    if(n)return ['CURRENCY_EXCHANGE_CONVERT',{from_currency:n[2],to_currency:pair.find(c=>c!==n[2]),amount:+n[1]}]
    // Codes such as TRY are also words, so without an amount the question has to be about exchange.
    if(!/\b(convert|exchange|rates?|worth|forex|fx|currenc(y|ies))\b/i.test(t)&&!new RegExp('^\\W*('+codes+')\\W*(?:to|in|vs|per)?\\W*('+codes+')\\W*$').test(text))return
    const other=pair[1];return pair[0]==='USD'&&['EUR','CAD','SEK'].includes(other)?['FX_NOW_'+other,{currency:other}]:['CURRENCY_EXCHANGE_CONVERT',{from_currency:pair[0],to_currency:other,amount:1}]}],
  ['hashprice',t=>/hash\s?price|(earn|revenue|pay).*(PH|TH)\/s|PH\/s.*(earn|revenue|pay)/i.test(t)&&['MINING_HASHPRICE_VERIFY_GENERAL',t.replace(/[,_]/g,'').match(/\b\d{5,7}\b/)?{block_height:+t.replace(/[,_]/g,'').match(/\b\d{5,7}\b/)[0]}:{}]],
  ['token supply',t=>{const a=t.match(/0x[0-9a-f]{40}/i)?.[0]??t.match(/\b(USDC|USDT|DAI|WETH|WBTC|LINK|UNI|AAVE|SHIB|PEPE)\b/i)?.[0],c=t.match(/\b(ethereum|base|arbitrum|optimism|polygon)\b/i)?.[0];return a&&/\bsupply\b/i.test(t)&&['TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL',{token:a+(c?' on '+c.toLowerCase():'')}]}],
  ['wallet balance',t=>{
    if(!/\b(balance|hold|holds|holding|own|owns)\b/i.test(t)||/\bholders\b/i.test(t))return
    const a=t.match(/\b(?:[a-z0-9_-]+\.)+eth\b/i)?.[0]??t.match(/0x[0-9a-f]{40}\b/i)?.[0],c=t.match(/\b(ethereum|base|arbitrum|optimism|polygon)\b/i)?.[0].toLowerCase()??'ethereum',k=t.match(/\b(USDC|USDT|DAI|WETH|WBTC|LINK|UNI|AAVE|SHIB|PEPE)\b/i)?.[0]
    return a&&['WALLET_BALANCE_CHECK_GENERAL',{address:a,chain:c,...(k?{token:k.toUpperCase()}:{})}]}],
  ['power price',t=>{const z=t.match(/\bERCOT\s+(?:houston|north|south|west)\b/i)??t.match(/\b(ERCOT|Great Britain|NP15|SP15|ZP26|DE-LU|germany|france|netherlands|belgium|austria|poland|hungary|slovenia|switzerland)\b/i)??t.match(/\b[A-Z0-9]+_[A-Z0-9_-]{3,}\b/);return z&&/power|electric|LMP|day-ahead|MWh/i.test(t)&&['GRID_POWER_PRICE_GENERAL',{node_or_zone:z[0],...(t.match(/\d{4}-\d\d-\d\dT\d\d(:\d\d)*Z?/)?{interval_start:t.match(/\d{4}-\d\d-\d\dT\d\d(:\d\d)*Z?/)[0]}:{})}]}],
  ['macro statistic',t=>{const i=t.match(/(?:youth )?unemployment|(?:core )?inflation|\bCPI\b|GDP growth|policy rate|fed(?:eral)? funds/i),c=t.match(/\b(?:in|for|of)\s+(?!the last|\d)(?:the\s+)?([A-Z][\p{L}.' -]*?)(?=\s+(?:in|for|during|last|this)\b|\s+\d|[?,.]|$)/u)?.[1]??t.match(/\b(?:the\s+)?(US|UK|EU|[A-Z][a-z]+)(?:'s)?\s+(?:unemployment|inflation|GDP|CPI|policy)/)?.[1]??(/fed(?:eral)? funds/i.test(t)?'United States':undefined),y=t.match(/\b(19[6-9]\d|20\d\d)\b/);return i&&c&&['MACRO_ECONOMIC_INDICATOR_GENERAL',{indicator:i[0].toLowerCase().replace(/^unemployment$/,'unemployment rate'),country:c,...(y?{year:+y[0]}:{})}]}],
  ['airport disruption',t=>{const a=t.match(/\b[A-Z]{3}\b/g)?.filter(c=>!['FAA','USA','NAS'].includes(c));return a?.length&&/delay|disrupt|ground stop|airport|cancel/i.test(t)&&['TRAVEL_DISRUPTION_GENERAL',{route_or_flight:a.slice(0,3).join('-')}]}],
  ['SEC filing',t=>{const f=t.match(/\b(10-K|10-Q|8-K|20-F|6-K|S-1|DEF 14A)\b/i),e=t.match(/\b(?:[Hh]as|[Dd]id|[Ff]or|[Bb]y|[Ff]rom)\s+([A-Z][\w.&' -]*?)(?=\s+(?:filed|file|submit\w*|its|in|on|with|since)\b|[?,]|$)/)?.[1];return f&&e&&['REGULATORY_FILING_MONITOR_GENERAL',{entity:e.replace(/'s.*$/,''),form:f[0].toUpperCase()}]}],
  ['DNS record',t=>{
    const d=t.match(/\b(?:[a-z0-9_](?:[a-z0-9_-]*[a-z0-9])?\.)+[a-z]{2,24}\b/i)?.[0],k=t.match(/\b(AAAA|CNAME|MX|TXT|NS|CAA)\b/)?.[1]??(/\b(SPF|DMARC)\b/i.test(t)?'TXT':/\bA records?\b/.test(t)?'A':null)
    return d&&k&&/\b(records?|DNS|SPF|DMARC|resolves?)\b/i.test(t)&&['DNS_RECORD_LOOKUP_GENERAL',{name:(/\bDMARC\b/i.test(t)&&!/^_dmarc\./i.test(d)?'_dmarc.':'')+d.toLowerCase(),record_type:k}]}],
  ['website certificate',t=>{
    const h=t.match(/(?<![@\w.-])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]\b/i)?.[0]
    return h&&/\b(certificates?|certs?|SSL|TLS|HTTPS(?!:))\b/i.test(t)&&['SSL_VERIFICATION_CERT',{host:h.toLowerCase()}]}],
  ['papers',t=>/\b(papers?|studies|literature|journal articles|peer[- ]reviewed)\b/i.test(t)&&['ACADEMIC_SEARCH_GENERAL',{query:t.slice(0,300)}]],
  ['past forecast',t=>{
    if(!/\b(forecast|predicted|called for)\b/i.test(t)||!/\b(verif\w*|held|hold up|accurate|actually|observed|recorded?|come true|came true)\b/i.test(t))return
    const date=t.match(/\b\d{4}-\d\d-\d\d\b/)?.[0]??(/\byesterday\b/i.test(t)?new Date(Date.now()-86400000).toISOString().slice(0,10):null),p=placeIn(t.replace(/:/g,'.').replace(/\bon \d{4}-\d\d-\d\d/g,'today'),'in|for|at'),mm=t.match(/(\d+(?:\.\d+)?)\s*mm\b/i)?.[1]
    return date&&p&&['WEATHER_FORECAST_VERIFY_GENERAL',{location:p,date,...(mm?{forecast_precipitation_mm:+mm}:{})}]}],
  ['storm risk',t=>{const p=placeIn(t,'in|for|at|near|hit|threaten\\w*');return p&&/\b(storm|hurricane|tornado|cyclone|typhoon|blizzard|high winds?|severe weather|gale)/i.test(t)&&['STORM_ALERT_GENERAL',{location:p}]}],
  ['weather',t=>{const p=placeIn(t,'in|for|at');if(!p||!/weather|temperature|forecast|rain|snow|hot|cold|warm|umbrella/i.test(t))return
    const h=t.match(/(\d{1,3})\s*hours?/i),d=t.match(/(\d{1,2})\s*days?/i);return /forecast|will|tomorrow|next|over the/i.test(t)?['WEATHER_FORECAST_GENERAL',{location:p,window_hours:Math.min(240,h?+h[1]:d?+d[1]*24:/tomorrow/i.test(t)?48:24)}]:['WEATHER_CHECK_TEMPERATURE',{location:p}]}],
  ['company register',t=>{const c=t.match(/\b(?:company|register(?:ed)?|incorporat\w+|registration)\b.*?\b(?:of|for|is)\s+([A-Z0-9][\p{L}\p{N}.&' -]+?)(?=\s+(?:in|registered|active|still)\b|[?,]|$)/iu)?.[1],j=t.match(/\bin\s+([A-Z][\p{L} ]+?)[?.]?$/u)?.[1];return c&&['CORPORATE_REGISTRY_LOOKUP_GENERAL',{company:c,...(j?{jurisdiction:j}:{})}]}]
]
const paused=m=>m.name+' is not available here yet.'
export function route(question,without=[]){
  if(typeof question!=='string'||question.trim().length<3||question.length>1000)throw invalid('Send a question of 3 to 1,000 characters')
  const found=rules.map(([reason,match])=>({reason,hit:match(question)})).filter(r=>r.hit)
  if(!found.length)return {routed:false,reason:'No miner clearly fits this question. Pick one from the list, or add detail such as a place, currency pair or identifier.'}
  const {reason,hit:[intent,input]}=found[0]
  if(without.includes(byIntent.get(intent).slug))return {routed:false,reason:paused(byIntent.get(intent))}
  return {routed:true,miner:byIntent.get(intent).slug,intent,input,reason:'Matched: '+reason,alternatives:found.slice(1).map(f=>f.hit[0]).filter(i=>!without.includes(byIntent.get(i).slug))}
}

export function service(options={}){
  const core=kernel(options),clock=options.clock??Date.now
  // Miners this host cannot serve are left out of the catalogue instead of failing when used.
  const without=options.without??[],served=miners.filter(m=>!without.includes(m.slug))
  async function run(slug,input={},intent){
    const miner=bySlug.get(slug)??byIntent.get(slug)
    if(!miner)throw missing('No miner called '+String(slug).slice(0,40))
    if(!served.includes(miner))throw missing(paused(miner))
    const chosen=choose(miner,intent??(byIntent.has(slug)?slug:undefined),input),q=check(miner.intents[chosen].params,input),session=core.session(),began=clock()
    try{
      const {result,verification}=await miner.run(session,q,chosen)
      return {miner:miner.slug,intent:chosen,version,result,verification,provenance:session.close(),limitations:miner.limitations,served_at:new Date(clock()).toISOString(),ms:clock()-began}
    }catch(error){
      if(error instanceof MinerError)error.provenance=session.close()
      throw error
    }
  }
  const reply=(status,body,head={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(options.commit?{'X-Commit':options.commit}:{}),
    'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type',...head}})
  async function body(request){
    if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')throw new MinerError(415,'unsupported_type','Send JSON')
    const reader=request.body?.getReader(),parts=[]
    let size=0
    for(;reader;){
      const {done,value}=await reader.read()
      if(done)break
      if((size+=value.length)>32768){await reader.cancel();throw new MinerError(413,'too_large','Requests are limited to 32 KiB')}
      parts.push(value)
    }
    try{return JSON.parse(Buffer.concat(parts).toString())}catch{throw invalid('The request body is not valid JSON')}
  }
  // Standard Request in, Response out, so the same code runs on Node and on edge hosts.
  async function handle(request){
    try{
      const url=new URL(request.url),name=url.pathname.replace(/^\/v1\/?/,'').replace(/\/$/,'')
      if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400'}})
      if(!['GET','POST'].includes(request.method))throw new MinerError(405,'method_not_allowed','Use GET or POST')
      if(request.method==='GET'&&(name===''||name==='miners'))return reply(200,{version,miners:served.map(describe)})
      if(request.method==='GET'&&name==='health')return reply(200,{status:'ok',version,commit:options.commit??null,miners:served.length,sources:core.report(),note:'Counts cover this process since it started.'})
      if(name==='route'){
        const plan=route(request.method==='POST'?(await body(request))?.question:url.searchParams.get('question'),without)
        if(!plan.routed||url.searchParams.get('run')!=='true')return reply(200,plan)
        return reply(200,{...plan,answer:await run(plan.miner,plan.input,plan.intent)})
      }
      const raw=request.method==='POST'?await body(request):Object.fromEntries(url.searchParams)
      if(!raw||typeof raw!=='object'||Array.isArray(raw))throw invalid('Send the inputs as a JSON object')
      const {intent,...input}=raw
      return reply(200,await run(name,input,intent))
    }catch(error){
      const e=error instanceof MinerError?error:new MinerError(500,'internal_error','The request could not be completed',{retryable:false})
      if(e!==error)console.error(error)
      return reply(e.status,{error:{code:e.code,message:e.message,retryable:e.retryable},...(e.provenance?{provenance:e.provenance}:{})},e.status===429?{'Retry-After':'10'}:{})
    }
  }
  return {run,handle,route:q=>route(q,without),report:core.report}
}
