// Country economic indicators: World Bank annual series, monthly consumer prices and central bank policy rates.
import {expect,invalid,missing} from './kernel.mjs'
import {countryCode} from './text.mjs'
import stored,{published,series as codes} from './data/worldbank.mjs'
const day=86400000,hour=3600000
const WB='World Bank',COPY='World Bank bulk file',OECD='OECD',EU='Eurostat'
const annual=[
  {name:'unemployment rate',definition:'share of the total labour force, ILO modelled estimate'},
  {name:'inflation',definition:'annual change in consumer prices'},
  {name:'gdp growth',definition:'annual change in GDP at constant prices'},
  {name:'youth unemployment rate',definition:'share of the labour force aged 15 to 24, ILO modelled estimate'}]
const supported='Supported indicators: unemployment rate, youth unemployment rate, inflation, core inflation, gdp growth, policy rate'
// Which statistic the words ask for. A qualified statistic must not be answered with the plain one.
export function indicatorOf(text){
  const t=text.toLowerCase(),has=r=>r.test(t)
  const corePhrase=has(/\bcore\b|\bex[- ]food\b|excluding\s+(?:food|energy)/)
  const cleaned=corePhrase?t.replace(/(?:excluding|ex[- ]?)\s*food(?:\s*(?:and|&)\s*energy)?|ex[- ]energy/g,' '):t
  if(/debt|deficit|deflator|per capita|nominal|balance|long[- ]term|female|male|women|\bmen\b|wage|producer|ppi|food|housing|energy|mortgage|lending|bond|yield/.test(cleaned))return null
  if(has(/policy|fed(eral)? funds|target range|bank rate|repo rate|deposit facility|key rate|overnight|interest/))return {kind:'policy'}
  if(has(/unemploy|jobless/))return {kind:'annual',id:has(/youth|young|15.{1,4}24/)?3:0}
  if(has(/inflation|\bcpi\b|consumer price|hicp/))return {kind:'prices',core:corePhrase}
  if(has(/growth|\bgdp\b|gross domestic/))return {kind:'annual',id:2}
  return null
}
const groups={'euro area':'EMU',eur:'EMU',euro:'EMU',ea:'EMU',eurozone:'EMU','euro zone':'EMU','european union':'EUU',eu:'EUU',world:'WLD',global:'WLD'}
let byCode
// ISO 3166 letters and name of an economy that the World Bank lists.
export function economy(text){
  if(!byCode){
    byCode=new Map()
    for(const line of stored.trim().split('\n')){const [three,two,name]=line.split('|',3),e={three,two:two||null,name};byCode.set(three,e);if(two)byCode.set(two,e)}
  }
  const t=text.trim(),group=groups[t.toLowerCase().replace(/^the\s+/,'')]
  return byCode.get(group??(/^[A-Za-z]{3}$/.test(t)&&byCode.has(t.toUpperCase())?t.toUpperCase():countryCode(t)))??null
}
function copy(three,id,year){
  const at=stored.indexOf('\n'+three+'|'),line=stored.slice(at<0?0:at).split('\n',9).find(l=>l.startsWith(three+'|')&&l.split('|')[3]===String(id))
  if(!line)return null
  const [,,,,first,run]=line.split('|'),values=run.split(',')
  if(year!==undefined)return values[year-first]?{year,value:+values[year-first]}:null
  return {year:+first+values.length-1,value:+values.at(-1)}
}
async function yearly(s,e,id,year,quick=false){
  const {name,definition}=annual[id],kept=copy(e.three,id,year)
  const live=async()=>{
    const data=await s.get(WB,'https://api.worldbank.org/v2/country/'+e.three+'/indicator/'+codes[id]+'?format=json&'+(year?'date='+year:'mrnev=1'),{ttl:6*hour,stale:7*day,timeout:kept?1500:quick?4000:9000,retries:kept||quick?0:1,license:'CC BY 4.0'})
    const row=Array.isArray(data)&&Array.isArray(data[1])?data[1].find(r=>Number.isFinite(r.value)):null
    if(!row)return null
    expect(row.indicator.id===codes[id]&&row.countryiso3code===e.three,'The World Bank returned another series')
    return {year:+row.date,value:row.value,updated:data[0].lastupdated}
  }
  // The bulk file is the same publication, so it answers when the live service is slow or down. A newer live figure replaces it.
  const {answers,failures}=await s.consult([{source:WB,read:live}],{patience:3000})
  const now=answers[0]?.value??null
  if(!now&&!kept){
    if(failures.length)throw failures[0].error
    throw missing('The World Bank publishes no '+name+' for '+e.name+(year?' in '+year:''))
  }
  const row=now??kept,same=now&&kept&&now.year===kept.year?Math.abs(now.value-kept.value)<=0.05*Math.max(1,Math.abs(now.value)):null
  return {result:{rate_pct:+row.value.toFixed(6),indicator:name,definition,series:codes[id],country:e.name,country_code:e.three,year:row.year,frequency:'annual',answer:`${e.name} ${name.replace(/\bgdp\b/i,'GDP')} (${row.year}): ${+row.value.toFixed(2)}% (${definition}). Source: World Bank.`,source_updated:now?.updated??published,read_from:now?'live service':'official bulk file of '+published},
    verification:{status:'single_source',method:'official series lookup',checks:[...(now?[{check:'live service answered',source:WB,value:now.value,year:now.year,agrees:true}]:[{check:'live service answered',source:WB,agrees:false}]),
      ...(kept?[{check:'official bulk file of '+published,source:COPY,value:kept.value,year:kept.year,agrees:same??true}]:[])]}}
}
const union=new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE NO IS CH'.split(' '))
// Economies whose national consumer price index the OECD carries monthly.
const monthly=new Set('AT BE CA CH CL CO CR CZ DE DK EE ES FI FR GB GR HU IE IL IS IT JP KR LT LU LV MX NL NO PL PT SE SI SK TR US BR CN IN ID ZA'.split(' '))
const splitCsv=line=>{const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){cur+='"';i++}else q=!q}else if(c===','&&!q){out.push(cur);cur=''}else cur+=c}out.push(cur);return out}
const rows=text=>{const [head,...lines]=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(splitCsv);return lines.map(l=>Object.fromEntries(head.map((h,i)=>[h,l[i]])))}
async function prices(s,e,core){
  const area=e.three==='EMU'?'EA':e.three==='EUU'?'EU27_2020':e.two==='GR'?'EL':e.two,options=[]
  if(monthly.has(e.two))options.push({source:OECD,read:async()=>{
    const list=rows(await s.get(OECD,'https://sdmx.oecd.org/public/rest/data/OECD.SDD.TPS,DSD_PRICES@DF_PRICES_ALL,1.0/'+e.three+'.M.N.CPI.PA.'+(core?'_TXCP01_NRG':'_T')+'.N.GY?lastNObservations=3&format=csvfile',
      {parse:t=>t,ttl:6*hour,stale:14*day,timeout:5000,retries:0,accept:'*/*',headers:{'Accept-Language':'en'},license:'CC BY 4.0',absent:[404]})??'').filter(r=>/^\d{4}-\d\d$/.test(r.TIME_PERIOD)&&r.OBS_VALUE!==''&&Number.isFinite(+r.OBS_VALUE))
    const newest=list.sort((a,b)=>b.TIME_PERIOD.localeCompare(a.TIME_PERIOD))[0]
    return newest?{period:newest.TIME_PERIOD,value:+newest.OBS_VALUE,index:'national consumer price index'}:null
  }})
  if(area&&(union.has(e.two)||e.three==='EMU'||e.three==='EUU'))options.push({source:EU,read:async()=>{
    const d=await s.get(EU,'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_minr?format=JSON&unit=RCH_A&coicop18='+(core?'TOT_X_NRG_FOOD':'TOTAL')+'&geo='+area+'&lastTimePeriod=3',{ttl:6*hour,stale:14*day,timeout:5000,retries:0,license:'Eurostat, reuse with attribution',absent:[400,404]})
    const times=Object.entries(d?.dimension?.time?.category?.index??{}).filter(([,i])=>Number.isFinite(d.value[i])).sort(([a],[b])=>b.localeCompare(a))
    return times.length?{period:times[0][0],value:d.value[times[0][1]],index:'harmonised index of consumer prices'}:null
  }})
  if(!options.length)return null
  const {answers,failures}=await s.consult(options),fresh=answers.filter(a=>s.now()-Date.parse(a.value.period+'-01')<200*day)
  // Headline inflation falls back to the annual series. Core inflation has no other source, so an outage must not read as "not published".
  if(!fresh.length&&core&&failures.length)throw failures[0].error
  if(!fresh.length)return null
  // The national and the harmonised index weigh goods differently, so a gap of half a point is normal.
  const {source,value:v}=fresh[0],checks=fresh.map(a=>({source:a.source,index:a.value.index,value:+a.value.value.toFixed(2),period:a.value.period,agrees:a.value.period!==v.period||Math.abs(a.value.value-v.value)<=0.75})),pair=fresh.length>1&&fresh[1].value.period===v.period
  return {result:{rate_pct:+v.value.toFixed(2),indicator:core?'core inflation':'inflation',definition:'change in consumer prices over 12 months, '+v.index+(core?', without food and energy':''),series:source+' monthly consumer prices',country:e.name,country_code:e.three,year:+v.period.slice(0,4),period:v.period,frequency:'monthly',answer:`${e.name} ${core?'core inflation':'inflation'} (${v.period}, monthly YoY): ${+v.value.toFixed(2)}% (${v.index}). Source: ${source}.`},
    verification:{status:!pair?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'latest monthly release',checks}}
}
// A question about a year that has just begun or ended.
async function dated(s,e,id,year){
  const today=new Date(s.now()).getUTCFullYear(),recent=year!==undefined&&year<=today&&year>=today-2
  if(year>today)throw missing('No figure can exist for '+year+' yet. Leave the year out for the latest.')
  if(!recent)return yearly(s,e,id,year)
  if(year===today){
    const month=await (id===0?jobless(s,e):id===1?prices(s,e,false):null)
    if(month?.result.year===year)return month
  }
  try{return await yearly(s,e,id,year,true)}catch(error){
    // Annual figures trail by a year or two. The newest one is given, and the reply says that it is not the year asked for.
    const last=await yearly(s,e,id).catch(()=>{throw error})
    if(last.result.year>=year)throw error
    return {...last,result:{...last.result,requested_year:year,answer:`The ${year} annual figure ${error.status===404||year===today?'is not published yet':'could not be read just now'}. The latest is: ${last.result.answer}`}}
  }
}
// Unemployment of the newest month, for a year whose annual figure is not out yet.
async function jobless(s,e){
  const area=e.three==='EMU'?['EA21','EA20']:e.three==='EUU'?['EU27_2020']:e.two==='GR'?['EL']:union.has(e.two)?[e.two]:null,options=[]
  if(monthly.has(e.two))options.push({source:OECD,read:async()=>{
    const list=rows(await s.get(OECD,'https://sdmx.oecd.org/public/rest/data/OECD.SDD.TPS,DSD_LFS@DF_IALFS_UNE_M,1.0/'+e.three+'.UNE_LF_M.PT_LF_SUB._Z.Y._T.Y_GE15._Z.M?lastNObservations=3&dimensionAtObservation=AllDimensions&format=csvfile',
      {parse:t=>t,ttl:6*hour,stale:14*day,timeout:6000,retries:0,accept:'*/*',headers:{'Accept-Language':'en'},license:'CC BY 4.0',absent:[404]})??'').filter(x=>x.REF_AREA===e.three&&/^\d{4}-\d\d$/.test(x.TIME_PERIOD)&&x.OBS_VALUE!==''&&Number.isFinite(+x.OBS_VALUE))
    const newest=list.sort((a,b)=>b.TIME_PERIOD.localeCompare(a.TIME_PERIOD))[0]
    return newest?{period:newest.TIME_PERIOD,value:+newest.OBS_VALUE}:null
  }})
  if(area)options.push({source:EU,read:async()=>{
    const d=await s.get(EU,'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/une_rt_m?format=JSON&unit=PC_ACT&s_adj=SA&age=TOTAL&sex=T&'+area.map(a=>'geo='+a).join('&')+'&lastTimePeriod=3',{ttl:6*hour,stale:14*day,timeout:6000,retries:0,license:'Eurostat, reuse with attribution',absent:[400,404]})
    const times=Object.entries(d?.dimension?.time?.category?.index??{}).sort(([a],[b])=>b.localeCompare(a)),n=times.length,places=Object.entries(d?.dimension?.geo?.category?.index??{})
    // One area at a time, in the order asked: the value of place g and month t is number g*n+t.
    for(const a of area){const g=places.find(([k])=>k===a)?.[1];if(g===undefined)continue;const t=times.find(([,i])=>Number.isFinite(d.value[g*n+i]));if(t)return {period:t[0],value:d.value[g*n+t[1]]}}
    return null
  }})
  if(!options.length)return null
  const {answers}=await s.consult(options),list=answers.filter(a=>s.now()-Date.parse(a.value.period+'-01')<200*day).sort((a,b)=>b.value.period.localeCompare(a.value.period))
  if(!list.length)return null
  const {source,value:v}=list[0],pair=list.length>1&&list[1].value.period===v.period,checks=list.map(a=>({source:a.source,value:a.value.value,period:a.value.period,agrees:a.value.period!==v.period||Math.abs(a.value.value-v.value)<=0.3}))
  return {result:{rate_pct:v.value,indicator:'unemployment rate',definition:'share of the labour force, seasonally adjusted',series:source+' monthly unemployment',country:e.name,country_code:e.three,year:+v.period.slice(0,4),period:v.period,frequency:'monthly',
    answer:`${e.name} unemployment rate (${v.period}, latest month, seasonally adjusted): ${v.value}% of the labour force. The annual figure for ${v.period.slice(0,4)} is not published yet. Source: ${source}.`},
    verification:{status:!pair?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'latest monthly release',checks}}
}
const banks={
  US:['Federal Reserve Bank of New York','federal funds target range, upper limit',async(s,n)=>{
    const r=expect((await s.get(n,'https://markets.newyorkfed.org/api/rates/unsecured/effr/last/1.json',{ttl:hour,stale:3*day,license:'New York Fed terms of use'})).refRates?.[0])
    return {date:r.effectiveDate,value:r.targetRateTo,more:{target_range_low_pct:r.targetRateFrom,target_range_high_pct:r.targetRateTo,effective_rate_pct:r.percentRate}}}],
  EMU:['European Central Bank','deposit facility rate',async(s,n)=>{
    const [r]=rows((await s.get(n,'https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.DFR.LEV?lastNObservations=1&detail=dataonly&format=csvdata',{parse:t=>t,ttl:hour,stale:3*day,timeout:9000,accept:'*/*',license:'ECB reuse policy, source attribution'})))
    return {date:r.TIME_PERIOD,value:+r.OBS_VALUE}}],
  CA:['Bank of Canada','target for the overnight rate',async(s,n)=>{
    const [o]=(await s.get(n,'https://www.bankofcanada.ca/valet/observations/V39079/json?recent=1',{ttl:hour,stale:3*day,license:'Bank of Canada terms, source attribution'})).observations
    return {date:o.d,value:+o.V39079.v}}],
  NO:['Norges Bank','key policy rate',async(s,n)=>{
    const lines=(await s.get(n,'https://data.norges-bank.no/api/data/IR/B.KPRA.SD.R?format=csv&locale=en&lastNObservations=1',{parse:t=>t,ttl:hour,stale:3*day,accept:'text/csv',license:'NLOD 2.0'})).replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(l=>l.split(';').map(c=>c.replace(/^"|"$/g,'')))
    const [head,row]=lines,di=head?.indexOf('TIME_PERIOD')??-1,vi=head?.indexOf('OBS_VALUE')??-1
    expect(row&&di>=0&&vi>=0,'Unexpected Norges Bank CSV format')
    return {date:row[di],value:+row[vi]}}],
  SE:['Sveriges Riksbank','policy rate',async(s,n)=>{const r=expect(await s.get(n,'https://api.riksbank.se/swea/v1/Observations/Latest/SECBREPOEFF',{ttl:hour,stale:3*day,license:'Sveriges Riksbank, source attribution'}));return {date:r.date,value:r.value}}],
  GB:['Bank of England','Bank Rate',async(s,n)=>{
    const d=new Date(s.now()-14*day),from=String(d.getUTCDate()).padStart(2,'0')+'/'+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]+'/'+d.getUTCFullYear()
    const raw=(await s.get(n,'https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp?csv.x=yes&Datefrom='+from+'&Dateto=now&SeriesCodes=IUDBEDR&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N',{parse:t=>t,ttl:hour,stale:3*day,accept:'*/*',license:'Open Government Licence'})).trim().split(/\r?\n/)
    const last=raw.at(-1)?.split(',')??[],ts=Date.parse((last[0]??'')+' UTC')
    expect(last.length>=2&&Number.isFinite(ts),'Unexpected Bank of England CSV format')
    return {date:new Date(ts).toISOString().slice(0,10),value:+last[1]}}]
}
const euro=new Set('AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES'.split(' '))
async function policy(s,e){
  const [name,definition,read]=banks[e.two]??(e.three==='EMU'||euro.has(e.two)?banks.EMU:[])
  if(!name)throw missing('No policy rate source here covers '+e.name+'. Covered: United States, euro area, United Kingdom, Canada, Norway and Sweden.')
  const r=await read(s,name)
  expect(Number.isFinite(r.value)&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&s.now()-Date.parse(r.date)<15*day,'The policy rate is out of date')
  return {result:{rate_pct:r.value,...r.more,indicator:'policy rate',definition,series:name,country:e.name,country_code:e.three,year:+r.date.slice(0,4),as_of:r.date,frequency:'daily',answer:`${e.name} policy rate (${definition}, as of ${r.date}): ${r.value}%. Source: ${name}.`},
    verification:{status:'single_source',method:'read from the central bank that sets the rate',checks:[{check:'recent observation',source:name,value:r.date,agrees:true}]}}
}
export const macro={
  slug:'macro',name:'Country economic indicators',summary:'Unemployment, inflation and GDP growth for any World Bank economy, by year.',
  missions:['institutional-markets','conflict-intelligence','commodities','mining-power','asset-management','business-commerce'],
  sources:[{name:WB,license:'CC BY 4.0',terms:'https://datacatalog.worldbank.org/public-licenses'},{name:OECD,license:'CC BY 4.0',terms:'https://www.oecd.org/en/about/terms-conditions.html'},{name:EU,terms:'https://ec.europa.eu/eurostat/help/copyright-notice'},
    {name:'Central banks of the United States, euro area, United Kingdom, Canada, Norway and Sweden',terms:'https://www.newyorkfed.org/privacy/termsofuse'}],
  limitations:['Annual figures. The latest year can trail the current year by one or two.','One official source, so results are marked single_source.','Inflation without a year is the latest monthly release where one is published. Policy rates cover six central banks.','For the current year the newest month is given where one is published, or else the latest annual figure, and the reply says which.'],
  intents:{MACRO_ECONOMIC_INDICATOR_GENERAL:{params:{
    indicator:{type:'string',default:'unemployment rate',maxLength:80,description:'unemployment rate, inflation or gdp growth'},
    country:{type:'string',required:true,maxLength:80,description:'Country name or ISO code'},
    year:{type:'integer',min:1960,max:2100,description:'Calendar year. Omit for the latest.'}},answer:['rate_pct'],example:{indicator:'unemployment rate',country:'India'}}},
  async run(s,q){
    const want=indicatorOf(q.indicator)
    if(!want)throw invalid(supported)
    const e=economy(q.country)
    if(!e){
      if(countryCode(q.country))throw missing('The World Bank does not publish figures for '+q.country.trim())
      throw invalid('Country was not recognised. Use a full name or ISO code.')
    }
    if(want.kind==='policy'){
      if(q.year&&q.year!==new Date(s.now()).getUTCFullYear())throw invalid('Policy rates are available for today only. Leave the year out.')
      return policy(s,e)
    }
    if(want.kind==='prices'){
      if(want.core&&q.year)throw invalid('Core inflation is available as the latest monthly release only. Leave the year out.')
      const latest=q.year?null:await prices(s,e,want.core)
      if(latest)return latest
      if(want.core)throw missing('No recent core inflation release was found for '+e.name)
      return dated(s,e,1,q.year)
    }
    return dated(s,e,want.id,q.year)
  }
}
