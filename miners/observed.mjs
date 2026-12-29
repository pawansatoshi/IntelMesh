// What the weather actually did on a past day, to check a forecast that was issued before it.
import {expect,invalid,median,missing} from './kernel.mjs'
import {distance,locate,nearbyStations} from './science.mjs'
const hour=3600000,day=24*hour,AWC='NOAA Aviation Weather Center',POWER='NASA POWER',NWS='US National Weather Service',NCEI='NOAA NCEI daily station records',IEM='Iowa Environmental Mesonet'
const round=v=>v===null?null:+v.toFixed(1)
const wet=/\b(?:[-+]|VC)?(?:SH|TS|FZ)?(?:RA|DZ|SN|SG|PL|GR|GS|UP)[A-Z]*\b/
// Reports from the airports nearest the place, over one local day.
async function reports(s,p,from){
  // Two reads in a row have to fit a 30 second reply, so each gets one patient try instead of two short ones.
  const once={timeout:11000,retries:0},near=await nearbyStations(s,p,3,{...once,hours:3})
  if(!near.length)return null
  const end=from+day,ids=near.map(x=>x.station)
  const stamp=new Date(end).toISOString().slice(0,16).replace(/[-:]/g,'').replace('T','_')
  const archive=()=>s.get(AWC,'https://aviationweather.gov/api/data/metar?format=json&ids='+ids.join(',')+'&hours=24&date='+stamp,{ttl:hour,stale:day,limit:3000000,absent:[204,404],accept:'*/*',parse:t=>t.trim()?JSON.parse(t):[],license:'US public domain',...once,timeout:7000})
  // The US stations are also archived by the National Weather Service, so a slow first archive does not lose the day.
  const spare=async()=>(await Promise.all(ids.map(async id=>{
    const d=await s.get(NWS,'https://api.weather.gov/stations/'+id+'/observations?start='+new Date(from).toISOString().slice(0,19)+'Z&end='+new Date(end).toISOString().slice(0,19)+'Z',{ttl:hour,stale:day,limit:3000000,timeout:7000,retries:0,accept:'application/geo+json',license:'US public domain'})
    return d.features.map(f=>f.properties).filter(o=>o.temperature?.unitCode==='wmoUnit:degC'&&o.temperature.value!==null).map(o=>{const msg=(o.rawMessage??'').trim();return {icaoId:id,obsTime:Date.parse(o.timestamp)/1000,temp:o.temperature.value,wxString:msg?msg.split(' RMK')[0].split(' ').slice(2).filter(w=>/^(?:[-+]|VC)?(?:SH|TS|FZ)?(?:RA|DZ|SN|SG|PL|GR|GS|UP)[A-Z]*$/.test(w)).join(' '):null}})
  }))).flat()
  let source=AWC
  // The spare starts early, so that a first archive that ends in a timeout still leaves time for it. The first archive wins whenever it answers.
  const covered=p.country==='US'&&s.now()-from<=6.5*day
  let begin,timer
  const second=covered?new Promise((done,fail)=>{begin=()=>{clearTimeout(timer);begin=()=>{};spare().then(done,fail)};timer=setTimeout(()=>begin(),2500)}):null
  second?.catch(()=>{})
  const rows=await archive().then(r=>{clearTimeout(timer);return r},error=>{
    if(!covered)throw error
    source=NWS;begin()
    return second
  })
  const found=[]
  for(const {station,name,distance_km} of near){
    const mine=(rows??[]).filter(m=>m.icaoId===station&&m.obsTime*1000>=from&&m.obsTime*1000<=end&&Number.isFinite(m.temp)&&m.temp>-90&&m.temp<60)
    // A day with long gaps could hide its warmest or coldest hour.
    const hours=new Set(mine.map(m=>Math.floor((m.obsTime*1000-from)/hour)))
    if(hours.size<20)continue
    const t=mine.map(m=>m.temp),wetCount=mine.filter(m=>m.wxString!==null&&wet.test(String(m.wxString))).length,wxKnown=mine.some(m=>m.wxString!==null)
    found.push({source,station,name,distance_km,max:Math.max(...t),min:Math.min(...t),reports:mine.length,wet:wetCount,wx_known:wxKnown})
  }
  return found.length?found:null
}
// Official daily summaries of thermometers and rain gauges, back to the start of each station.
// Volunteers and Australian stations read their gauge in the morning, so their rain belongs mostly to the day before.
// The search asks for stations with a thermometer, or volunteers' snow gauges would crowd out the airports.
// NOAA's copy of the British files stores a day's high under the day before, for example Heathrow's 40.2 °C of 19 July 2022.
// Only values with source mark E are shifted, and one station can change its source between years. Their gauges are read in the morning.
const fromE=x=>x?.TMAX_ATTRIBUTES?.split(',')[2]==='E',early=id=>id.startsWith('UK')
// One South African station has both values a day late.
const doubtful=new Set(['SF000456110'])
const morning=new Set(['7','N','a','0','6','K'])
async function records(s,p,date){
  const dx=0.4/Math.max(0.2,Math.cos(p.lat*Math.PI/180)),o={ttl:6*hour,stale:7*day,timeout:8000,retries:0,limit:2000000,license:'US public domain'}
  const box=[Math.min(90,p.lat+0.4),Math.max(-180,p.lon-dx),Math.max(-90,p.lat-0.4),Math.min(180,p.lon+dx)].map(v=>v.toFixed(2)).join(',')
  const listed=await s.get(NCEI,'https://www.ncei.noaa.gov/access/services/search/v1/data?dataset=daily-summaries&bbox='+box+'&startDate='+date+'T00:00:00&endDate='+date+'T23:59:59&dataTypes=TMAX&limit=60',o)
  const near=expect(Array.isArray(listed.results)&&listed.results).map(x=>({id:x.stations?.[0]?.id,lat:x.location?.coordinates?.[1],lon:x.location?.coordinates?.[0]}))
    .filter(x=>/^[A-Z0-9]{11}$/.test(x.id??'')&&!doubtful.has(x.id)&&Number.isFinite(x.lat)&&Number.isFinite(x.lon)).map(x=>({...x,km:distance(p,x)})).filter(x=>x.km<=45).sort((a,b)=>a.km-b.km).slice(0,20)
  if(!near.length)return null
  const before=new Date(Date.parse(date)-day).toISOString().slice(0,10)
  const rows=await s.get(NCEI,'https://www.ncei.noaa.gov/access/services/data/v1?dataset=daily-summaries&stations='+near.map(x=>x.id).join(',')+'&startDate='+(near.some(x=>early(x.id))?before:date)+'&endDate='+date+'&dataTypes=TMAX,TMIN,PRCP&units=metric&format=json&includeStationName=true&includeAttributes=true',o)
  const found=expect(Array.isArray(rows)&&rows).filter(x=>x.DATE===date).map(x=>{
    if(early(x.STATION)){
      const last=rows.find(r=>r.STATION===x.STATION&&r.DATE===before)
      if(fromE(x)||fromE(last)){const right=fromE(last)?last:null;x={...x,TMAX:right?.TMAX,TMAX_ATTRIBUTES:right?.TMAX_ATTRIBUTES}}
    }
    // Attributes are: measurement, quality, source and reading time. Any quality mark means that NOAA doubts the value.
    const read=k=>{const [,quality,source,time]=(x[k+'_ATTRIBUTES']??'').split(','),v=x[k]===undefined||x[k]===''?NaN:+x[k];return Number.isFinite(v)&&!quality?{v,late:(k==='PRCP'?morning.has(source)||early(x.STATION):source==='7')||(!!time&&time!=='2400')}:null}
    const at=near.find(n=>n.id===x.STATION),max=read('TMAX'),min=read('TMIN'),rain=read('PRCP')
    return at&&{source:NCEI,station:x.STATION,name:x.NAME,distance_km:+at.km.toFixed(1),max:max&&!max.late&&max.v<60?max.v:null,min:min&&!min.late&&min.v>-90?min.v:null,rain:rain&&!rain.late&&rain.v>=0?rain.v:null}
  }).filter(Boolean).sort((a,b)=>a.distance_km-b.distance_km)
  const both=found.filter(x=>x.max!==null&&x.min!==null&&x.min<=x.max).slice(0,3),gauges=found.filter(x=>x.rain!==null).slice(0,3)
  return both.length||gauges.length?{both,gauges}:null
}
// Airport reports older than the two weeks that NOAA's own service keeps.
async function archived(s,p,from){
  const near=await nearbyStations(s,p,3,{timeout:5000,retries:1,hours:3})
  if(!near.length)return null
  const short=id=>/^K[A-Z0-9]{3}$/.test(id)?id.slice(1):id,at=t=>new Date(t).toISOString().slice(0,19)+'Z'
  const text=await s.get(IEM,'https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?'+near.map(x=>'station='+short(x.station)).join('&')+'&data=tmpc&data=wxcodes&sts='+at(from)+'&ets='+at(from+day)+'&format=onlycomma&missing=empty&report_type=3&report_type=4',
    {ttl:day,stale:30*day,timeout:11000,retries:1,gap:1100,limit:1000000,accept:'*/*',parse:t=>t,license:'public domain'})
  const lines=text.trim().split(/\r?\n/)
  expect(lines[0]==='station,valid,tmpc,wxcodes')
  const rows=lines.slice(1).map(l=>l.split(',')).map(([id,valid,t,codes])=>({id,at:Date.parse(valid.replace(' ','T')+':00Z'),t:t===''?NaN:+t,codes:codes??''}))
  const found=near.map(x=>({x,mine:rows.filter(m=>m.id===short(x.station)&&Number.isFinite(m.t)&&m.t>-90&&m.t<60)})).filter(({mine})=>new Set(mine.map(m=>Math.floor((m.at-from)/hour))).size>=20)
    .map(({x,mine})=>({source:IEM,station:x.station,name:x.name,distance_km:x.distance_km,max:Math.max(...mine.map(m=>m.t)),min:Math.min(...mine.map(m=>m.t)),reports:mine.length,wet:mine.filter(m=>wet.test(m.codes)).length,wx_known:mine.some(m=>m.codes)}))
  return found.length?found:null
}
async function satellite(s,p,date){
  const d=date.replaceAll('-','')
  const r=await s.get(POWER,'https://power.larc.nasa.gov/api/temporal/daily/point?'+new URLSearchParams({parameters:'T2M_MAX,T2M_MIN,PRECTOTCORR',community:'AG',longitude:p.lon.toFixed(3),latitude:p.lat.toFixed(3),start:d,end:d,format:'JSON','time-standard':'LST'}),{ttl:6*hour,stale:7*day,timeout:12000,license:'CC BY 4.0'})
  const v=k=>{const x=r.properties?.parameter?.[k]?.[d];return Number.isFinite(x)&&x>-900?x:null}
  const out={max:v('T2M_MAX'),min:v('T2M_MIN'),rain:v('PRECTOTCORR')}
  return out.max===null&&out.rain===null?null:out
}
const claim=(unit,min,max,what)=>({type:'number',min,max,description:'Optional. The '+what+' that was forecast, in '+unit+'. Send it to get a verdict.'})
export const observed={
  slug:'observed',name:'Forecast check',summary:'What was actually observed at a place on a past day, and whether a given forecast held.',
  missions:['resources-agriculture','commodities','autonomous-systems'],
  sources:[{name:AWC,license:'US public domain',terms:'https://aviationweather.gov/data/api/'},{name:POWER,license:'CC BY 4.0',terms:'https://registry.opendata.aws/nasa-power/'},{name:NWS,license:'US public domain',terms:'https://www.weather.gov/disclaimer'},{name:NCEI,license:'US public domain',terms:'https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily'},{name:IEM,license:'public domain',terms:'https://mesonet.agron.iastate.edu/disclaimer.php'},{name:'GeoNames',license:'CC BY 4.0',terms:'https://www.geonames.org/about.html'}],
  // The wording in the files that are already registered. Their bytes are hashed on-chain, so it stays as it was signed.
  registered:'Station readings go back about two weeks. Older days use NASA’s satellite and model analysis only.',
  limitations:['Days older than two weeks use NOAA’s daily station records and archived airport reports. Where neither covers the place, only NASA’s satellite and model analysis is left.','Rainfall comes from official rain gauges where NOAA publishes them, and otherwise from NASA’s area estimate, which appears a few days late. Until then the amount is 0 if no station reported any precipitation that day, and null if one did.','A day runs midnight to midnight in local solar time, which can differ from the legal clock by an hour or two.'],
  intents:{WEATHER_FORECAST_VERIFY_GENERAL:{params:{
    location:{type:'string',required:true,minLength:2,maxLength:120,description:'City, "City, Country", or latitude,longitude'},
    date:{type:'string',required:true,pattern:/^\d{4}-\d\d-\d\d$/,description:'The past day to check, as YYYY-MM-DD'},
    forecast_temp_max_c:claim('°C',-90,60,'high'),forecast_temp_min_c:claim('°C',-90,60,'low'),forecast_precipitation_mm:claim('mm',0,2000,'rainfall')},
    answer:['location','date','temp_max_c','temp_min_c','precipitation_mm','condition'],
    // Station readings last about two weeks, so a fixed date would lose its second source.
    get example(){return {location:'Chicago',date:new Date(Date.now()-6*day).toISOString().slice(0,10)}}}},
  async run(s,q){
    const p=await locate(s,q.location),noon=Date.parse(q.date+'T00:00:00Z')
    if(!Number.isFinite(noon)||new Date(noon).toISOString().slice(0,10)!==q.date)throw invalid('That is not a calendar date')
    const from=noon-Math.round(p.lon/15)*hour,age=(s.now()-from-day)/day
    if(age<0)throw invalid('That day is not over yet at '+p.name+'. Use a past date.')
    if(noon<Date.parse('1981-01-01'))throw invalid('Records start on 1981-01-01')
    const recent=age<=13,options=[...(recent?[{source:AWC,read:async()=>{
      // The second archive steps in where the first one is down or has gaps in the day.
      const spare=()=>archived(s,p,from).catch(()=>null)
      try{return await reports(s,p,from)??await spare()}catch(error){const found=await spare();if(found)return found;throw error}
    }}]:[]),...(age>=1.5?[{source:NCEI,read:()=>records(s,p,q.date)}]:[]),...(recent?[]:[{source:IEM,read:()=>archived(s,p,from)}]),...(age>=1?[{source:POWER,read:()=>satellite(s,p,q.date)}]:[])]
    // Station readings decide the temperature, so NASA's area estimate never goes out alone while they can still arrive.
    const {answers,failures}=await s.consult(options,{quorum:Math.min(2,options.length),needs:recent?AWC:NCEI,...(recent?{}:{patience:6000,grace:12000,settled:list=>list.some(a=>a.source===NCEI&&a.value.both.length&&a.value.both.every(x=>x.station.startsWith('USW')))&&list.some(a=>a.source===POWER)})})
    const read=name=>answers.find(a=>a.source===name)?.value,daily=read(NCEI),hourly=read(AWC)??read(IEM),area=read(POWER)
    // A station at the place itself, such as a named airport, speaks for it alone.
    const own=list=>list?.length?list[0].distance_km<=3?list.slice(0,1):list:null
    const apart=(a,b)=>Math.max(Math.abs(median(a.map(x=>x.max))-median(b.map(x=>x.max))),Math.abs(median(a.map(x=>x.min))-median(b.map(x=>x.min))))
    // Daily records are finer than hourly reports, so they come first. Outside the first-order US stations their day can be
    // defined differently, so airports nearby overrule them when the two disagree, or when they are much nearer.
    let near=own(daily?.both)
    const airports=own(hourly)
    if(airports&&(!near||(!near.every(x=>x.station.startsWith('USW'))&&(apart(near,airports)>3||near[0].distance_km>airports[0].distance_km+15))))near=airports
    const seen=[...(daily?.both??[]),...(hourly??[])],gauges=own(daily?.gauges)
    if(!near&&!area)throw failures[0]?.error??missing('No observations are published for that place and day yet')
    // Stations measure the air directly, so they decide the temperature. The satellite analysis covers a cell about 50 km wide.
    const max=near?median(near.map(x=>x.max)):area.max,min=near?median(near.map(x=>x.min)):area.min,rainy=hourly?(hourly.some(x=>x.wet>0)?true:hourly.every(x=>x.wx_known!==false)?false:null):null,rain=gauges?median(gauges.map(x=>x.rain)):area?.rain??(rainy===false?0:null)
    const checks=[...seen.map(x=>({source:x.source,station:x.station,name:x.name,high_c:x.max,low_c:x.min,...(x.reports?{reports:x.reports,reports_with_precipitation:x.wet}:{precipitation_mm:x.rain}),distance_km:x.distance_km,agrees:Math.abs(x.max-max)<=3&&Math.abs(x.min-min)<=3})),
      ...(area?[{source:POWER,high_c:round(area.max),low_c:round(area.min),precipitation_mm:round(area.rain),agrees:!near||((area.max===null||Math.abs(area.max-max)<=4)&&(area.min===null||Math.abs(area.min-min)<=4))}]:[])]
    const verdicts=[['high',q.forecast_temp_max_c,max,v=>Math.abs(v-max)<=2,'within 2 °C'],['low',q.forecast_temp_min_c,min,v=>Math.abs(v-min)<=2,'within 2 °C'],
      ['rainfall',q.forecast_precipitation_mm,rain,v=>v<1||rain<1?(v<1)===(rain<1):Math.abs(v-rain)<=Math.max(5,0.5*rain),'both under 1 mm, or within 5 mm or half of the observed amount']]
      .filter(([,said])=>said!==undefined).map(([what,said,seen,ok,rule])=>({what,forecast:said,observed:round(seen),held:seen===null?null:ok(said),rule}))
    const settled=verdicts.filter(v=>v.held!==null)
    const condition=rain===null?rainy===null?null:rainy?'precipitation reported':'no precipitation reported':rain>=10?'wet':rain>=1?'some precipitation':'dry'
    const held=settled.length&&settled.length===verdicts.length?settled.every(v=>v.held):settled.some(v=>!v.held)?false:null
    const basis=near?(near[0].source===NCEI?'official station records':'station reports')+(area?' and NASA analysis':''):gauges?'NASA analysis and official rain gauges':'NASA analysis'
    const answer=`On ${q.date} at ${p.name}: high ${round(max)} °C, low ${round(min)} °C, precipitation ${rain!==null?round(rain)+' mm':'unavailable'}${condition?' ('+condition+')':''}, from ${basis}.${!near?' No complete station report was available, so this is an estimate for the surrounding area and can differ from the thermometer by a few degrees.':''}${held!==null?' Forecast verdict: '+(held?'HELD':'MISSED')+'.':''}`
    return {result:{location:p.name,date:q.date,temp_max_c:round(max),temp_min_c:round(min),precipitation_mm:round(rain),condition,answer,
      forecast_held:held,verdicts,rain_reported_by_stations:rainy,window:new Date(from).toISOString()+' to '+new Date(from+day).toISOString(),basis},
      verification:{status:checks.length<2?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'station highs and lows compared with each other and with NASA’s analysis',checks}}
  }
}
