// What the weather actually did on a past day, to check a forecast that was issued before it.
import {expect,invalid,median,missing} from './kernel.mjs'
import {locate,nearbyStations} from './science.mjs'
const hour=3600000,day=24*hour,AWC='NOAA Aviation Weather Center',POWER='NASA POWER',NWS='US National Weather Service'
const round=v=>v===null?null:+v.toFixed(1)
const wet=/\b(?:[-+]|VC)?(?:SH|TS|FZ)?(?:RA|DZ|SN|SG|PL|GR|GS|UP)[A-Z]*\b/
// Reports from the airports nearest the place, over one local day.
async function reports(s,p,from){
  // Two reads in a row have to fit a 30 second reply, so each gets one patient try instead of two short ones.
  const once={timeout:11000,retries:0},near=await nearbyStations(s,p,3,once)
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
  sources:[{name:AWC,license:'US public domain',terms:'https://aviationweather.gov/data/api/'},{name:POWER,license:'CC BY 4.0',terms:'https://registry.opendata.aws/nasa-power/'},{name:NWS,license:'US public domain',terms:'https://www.weather.gov/disclaimer'},{name:'GeoNames',license:'CC BY 4.0',terms:'https://www.geonames.org/about.html'}],
  limitations:['Station readings go back about two weeks. Older days use NASA’s satellite and model analysis only.','Rainfall amounts are an area estimate from NASA and appear a few days late. Until then the amount is 0 if no station reported any precipitation that day, and null if one did.','A day runs midnight to midnight in local solar time, which can differ from the legal clock by an hour or two.'],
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
    const {answers,failures}=await s.consult([...(age<=13?[{source:AWC,read:()=>reports(s,p,from)}]:[]),...(age>=1?[{source:POWER,read:()=>satellite(s,p,q.date)}]:[])],// Station readings decide the temperature, so NASA's area estimate never goes out alone while they can still arrive.
      {quorum:age<=13&&age>=1?2:1,...(age<=13?{needs:AWC}:{})})
    const near=answers.find(a=>a.source===AWC)?.value,area=answers.find(a=>a.source===POWER)?.value
    if(!near&&!area)throw failures[0]?.error??missing('No observations are published for that place and day yet')
    // Stations measure the air directly, so they decide the temperature. The satellite analysis covers a cell about 50 km wide.
    const max=near?median(near.map(x=>x.max)):area.max,min=near?median(near.map(x=>x.min)):area.min,rainy=near?(near.some(x=>x.wet>0)?true:near.every(x=>x.wx_known!==false)?false:null):null,rain=area?.rain??(rainy===false?0:null)
    const checks=[...(near??[]).map(x=>({source:x.source,station:x.station,high_c:x.max,low_c:x.min,reports:x.reports,reports_with_precipitation:x.wet,distance_km:x.distance_km,agrees:Math.abs(x.max-max)<=3&&Math.abs(x.min-min)<=3})),
      ...(area?[{source:POWER,high_c:round(area.max),low_c:round(area.min),precipitation_mm:round(area.rain),agrees:!near||((area.max===null||Math.abs(area.max-max)<=4)&&(area.min===null||Math.abs(area.min-min)<=4))}]:[])]
    const verdicts=[['high',q.forecast_temp_max_c,max,v=>Math.abs(v-max)<=2,'within 2 °C'],['low',q.forecast_temp_min_c,min,v=>Math.abs(v-min)<=2,'within 2 °C'],
      ['rainfall',q.forecast_precipitation_mm,rain,v=>v<1||rain<1?(v<1)===(rain<1):Math.abs(v-rain)<=Math.max(5,0.5*rain),'both under 1 mm, or within 5 mm or half of the observed amount']]
      .filter(([,said])=>said!==undefined).map(([what,said,seen,ok,rule])=>({what,forecast:said,observed:round(seen),held:seen===null?null:ok(said),rule}))
    const settled=verdicts.filter(v=>v.held!==null)
    const condition=rain===null?rainy===null?null:rainy?'precipitation reported':'no precipitation reported':rain>=10?'wet':rain>=1?'some precipitation':'dry'
    const held=settled.length&&settled.length===verdicts.length?settled.every(v=>v.held):settled.some(v=>!v.held)?false:null
    const basis=near?area?'station reports and NASA analysis':'station reports':'NASA analysis'
    const answer=`On ${q.date} at ${p.name}: high ${round(max)} °C, low ${round(min)} °C, precipitation ${rain!==null?round(rain)+' mm':'unavailable'}${condition?' ('+condition+')':''}, from ${basis}.${!near&&age<=13?' No complete station report was available, so this is an estimate for the surrounding area and can differ from the thermometer by a few degrees.':''}${held!==null?' Forecast verdict: '+(held?'HELD':'MISSED')+'.':''}`
    return {result:{location:p.name,date:q.date,temp_max_c:round(max),temp_min_c:round(min),precipitation_mm:round(rain),condition,answer,
      forecast_held:held,verdicts,rain_reported_by_stations:rainy,window:new Date(from).toISOString()+' to '+new Date(from+day).toISOString(),basis},
      verification:{status:checks.length<2?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'station highs and lows compared with each other and with NASA’s analysis',checks}}
  }
}
