import {agree,expect,invalid,median,missing} from './kernel.mjs'
import {countryCode,nameScore,words} from './text.mjs'
import places from './data/places.mjs'
const minute=60000,hour=3600000

const CR='Crossref',PMC='Europe PMC',OA='OpenAlex'
const stop=new Set('a an and are as at by for from in into is of on or the to with about using find show me papers paper articles article studies study literature research peer reviewed recent latest published publications search scholarly academic journal journals that what which'.split(' '))
const numbers={one:1,two:2,three:3,four:4,five:5,ten:10}
// Turn a request in plain words into search terms and a date range.
export function readQuery(text,now){
  const year=new Date(now).getUTCFullYear()
  let from=null,rest=text
  const span=text.match(/\b(?:in|within|over|from)?\s*(?:the\s+)?(?:last|past)\s+(\d{1,2}|one|two|three|four|five|ten)?\s*years?\b/i)
  const since=text.match(/\b(?:since|after|from)\s+((?:19|20)\d\d)\b/i)
  if(span){from=year-(numbers[span[1]?.toLowerCase()]??+(span[1]??1));rest=rest.replace(span[0],' ')}
  else if(since){from=+since[1]+(/after/i.test(since[0])?1:0);rest=rest.replace(since[0],' ')}
  const terms=words(rest).filter(w=>!stop.has(w))
  return {terms,from,reviewed:/peer[- ]?reviewed|journal/i.test(text)}
}
const doi=v=>typeof v==='string'?v.replace(/^https?:\/\/(dx\.)?doi\.org\//i,'').trim().toLowerCase():''
const plain=v=>String(v??'').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim().replace(/\.$/,'')
const indexes={
  [CR]:async(s,q)=>{
    const filter=[q.from&&'from-pub-date:'+q.from,q.reviewed&&'type:journal-article'].filter(Boolean).join(',')
    const {message:m}=await s.get(CR,'https://api.crossref.org/works?'+new URLSearchParams({rows:'20',select:'DOI,title,issued,container-title,type,is-referenced-by-count','query.bibliographic':q.terms.join(' '),...(filter?{filter}:{})}),
      {ttl:hour,stale:24*hour,timeout:10000,gap:1000,limit:3000000,license:'Bibliographic facts, no restriction claimed'})
    return {total:m['total-results'],items:expect(Array.isArray(m.items)&&m.items).map(x=>({doi:doi(x.DOI),title:plain(x.title?.[0]),year:x.issued?.['date-parts']?.[0]?.[0]??null,venue:plain(x['container-title']?.[0])||null,cited:x['is-referenced-by-count']??null,
      retracted:/^\W*retracted/i.test(x.title?.[0]??''),part:['component','peer-review','journal-issue'].includes(x.type)}))}
  },
  [PMC]:async(s,q)=>{
    const query=q.terms.join(' AND ')+(q.from?' AND FIRST_PDATE:['+q.from+'-01-01 TO 3000-12-31]':'')+(q.reviewed?' NOT SRC:PPR':'')
    const d=await s.get(PMC,'https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+new URLSearchParams({query,format:'json',pageSize:'20',resultType:'lite'}),{ttl:hour,stale:24*hour,timeout:10000,limit:3000000,license:'EMBL-EBI terms of use'})
    return {total:d.hitCount,items:(d.resultList?.result??[]).map(x=>({doi:doi(x.doi),title:plain(x.title),year:+x.pubYear||null,venue:x.journalTitle??null,cited:x.citedByCount??null,retracted:/retract/i.test((x.pubType??'')+' '+x.title.slice(0,12))}))}
  },
  [OA]:async(s,q)=>{
    const filter=[q.from&&'from_publication_date:'+q.from+'-01-01',q.reviewed&&'type:article'].filter(Boolean).join(',')
    const d=await s.get(OA,'https://api.openalex.org/works?'+new URLSearchParams({search:q.terms.join(' '),'per-page':'20',select:'doi,display_name,publication_year,cited_by_count,is_retracted,primary_location',...(filter?{filter}:{})}),{ttl:hour,stale:24*hour,timeout:10000,limit:3000000,license:'CC0 1.0'})
    return {total:d.meta.count,items:d.results.map(x=>({doi:doi(x.doi),title:plain(x.display_name),year:x.publication_year,venue:x.primary_location?.source?.display_name??null,cited:x.cited_by_count,retracted:x.is_retracted}))}
  }
}
export const papers={
  slug:'papers',name:'Academic search',summary:'Finds papers across three scholarly indexes, removes retractions and shows which indexes agree on each one.',
  missions:['healthcare-life-sciences','science-engineering'],
  sources:[{name:CR,terms:'https://www.crossref.org/documentation/retrieve-metadata/rest-api/'},{name:PMC,terms:'https://www.ebi.ac.uk/about/terms-of-use/'},{name:OA,license:'CC0 1.0',terms:'https://docs.openalex.org/'}],
  limitations:['Titles and identifiers only, no abstracts.','Retractions are removed only when an index has recorded them.','Being indexed does not prove that a finding is correct.'],
  intents:{ACADEMIC_SEARCH_GENERAL:{params:{query:{type:'string',required:true,minLength:3,maxLength:300,description:'What to search for. Phrases such as "since 2023" or "last two years" limit the dates.'}},
    answer:['answer','paper_titles','dois','total_matches','brief'],example:{query:'peer-reviewed papers on perovskite solar cell stability since 2023'}}},
  async run(s,q){
    const want=readQuery(q.query,s.now())
    if(!want.terms.length)throw invalid('Add a subject to search for')
    if(want.terms.length>16)want.terms=want.terms.slice(0,16)
    const {answers,failures}=await s.consult(Object.entries(indexes).map(([source,read])=>({source,read:()=>read(s,want)})))
    if(!answers.length)throw failures[0].error
    const merged=new Map()
    for(const {source,value} of answers)value.items.forEach((item,i)=>{
      if(!/^10\.\d{4,9}\/\S+$/.test(item.doi)||!item.title||item.part||(want.from&&item.year&&item.year<want.from))return
      const m=merged.get(item.doi)??{...item,indexes:[],titles:[],rank:0}
      m.indexes.push(source);m.titles.push(item.title);m.rank+=1/(20+i);m.retracted||=item.retracted;m.venue??=item.venue;m.year??=item.year;m.cited=Math.max(m.cited??0,item.cited??0)
      merged.set(item.doi,m)
    })
    for(const m of merged.values()){
      const title=new Set(words(m.title)),hits=want.terms.filter(t=>title.has(t)||[...title].some(w=>w.length>4&&t.length>4&&w.slice(0,5)===t.slice(0,5))).length
      m.match=hits/want.terms.length
      m.titles_agree=m.titles.every(t=>nameScore(words(t),words(m.title))>=0.9)
      m.rank+=0.12*m.match
    }
    const found=[...merged.values()]
    let removed=found.filter(m=>m.retracted).length
    const top=found.filter(m=>!m.retracted&&m.match>=0.34).sort((a,b)=>b.rank-a.rank).filter((m,i,all)=>all.findIndex(o=>words(o.title).join(' ')===words(m.title).join(' '))===i).slice(0,10)
    // Look up single-index papers by DOI in another index, so each identifier is checked twice where possible.
    const lone=top.filter(m=>m.indexes.length===1&&m.indexes[0]!==OA&&!/[,|]/.test(m.doi))
    if(lone.length)await s.get(OA,'https://api.openalex.org/works?'+new URLSearchParams({filter:'doi:'+lone.map(m=>m.doi).join('|'),'per-page':'20',select:'doi,display_name,is_retracted'}),{ttl:24*hour,timeout:5000,retries:0,license:'CC0 1.0'}).then(d=>{
      for(const x of d.results??[]){
        const m=lone.find(m=>m.doi===doi(x.doi))
        if(!m||m.indexes.includes(OA))continue
        m.indexes.push(OA);m.retracted||=x.is_retracted;m.titles_agree&&=nameScore(words(plain(x.display_name)),words(m.title))>=0.9
      }
    }).catch(()=>{})
    const alone=top.filter(m=>m.indexes.length===1&&m.indexes[0]===OA&&!/[,]/.test(m.doi))
    if(alone.length)await s.get(CR,'https://api.crossref.org/works?'+new URLSearchParams({rows:'20',select:'DOI,title',filter:alone.map(m=>'doi:'+m.doi).join(',')}),{ttl:24*hour,timeout:5000,retries:0,gap:1000,license:'Bibliographic facts, no restriction claimed'}).then(d=>{
      for(const x of d.message?.items??[]){
        const m=alone.find(m=>m.doi===doi(x.DOI))
        if(!m)continue
        m.indexes.push(CR);m.titles_agree&&=nameScore(words(plain(x.title?.[0])),words(m.title))>=0.9
      }
    }).catch(()=>{})
    for(let i=top.length-1;i>=0;i--)if(top[i].retracted){top.splice(i,1);removed++}
    const total=answers.find(a=>a.source===CR)?.value.total??Math.max(...answers.map(a=>a.value.total)),shared=top.filter(m=>m.indexes.length>1).length
    return {result:{answer:top.map((m,i)=>(i+1)+'. '+m.title+(m.year?' ('+m.year+')':'')+'. https://doi.org/'+m.doi).join('\n')||'No matching papers found.',
      paper_titles:top.map(m=>m.title),dois:top.map(m=>m.doi),total_matches:total,
      brief:top.length+' papers from '+answers.map(a=>a.source).join(', ')+(want.from?', published since '+want.from:'')+'. '+shared+' appear in more than one index.'+(removed?' '+removed+' retracted removed.':''),
      papers:top.map(m=>({doi:m.doi,title:m.title,year:m.year,venue:m.venue,cited_by:m.cited,indexes:m.indexes,title_match:+m.match.toFixed(2)})),search_terms:want.terms,from_year:want.from,retracted_removed:removed},
      verification:{status:shared&&shared>=top.length/2?(top.every(m=>m.titles_agree)?'corroborated':'conflict'):'single_source',method:'same DOI and title found in separate indexes',
        checks:[{check:'papers in more than one index',value:shared,of:top.length,agrees:shared>=top.length/2},{check:'titles agree between indexes',agrees:top.every(m=>m.titles_agree)},
          ...failures.map(f=>({check:'index answered',source:f.source,agrees:false}))]}}
  }
}

const table=places.split('\n').map(l=>{const [name,country,state,lat,lon]=l.split('|');return {name,country,state,lat:+lat,lon:+lon,key:words(name).join(' ')}})
const known={'new york':'new york city',nyc:'new york city',bangalore:'bengaluru',bombay:'mumbai',calcutta:'kolkata',madras:'chennai',la:'los angeles',sf:'san francisco',saigon:'ho chi minh city',kiev:'kyiv','washington dc':'washington'}
const states=Object.fromEntries('AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming,DC District of Columbia'
  .split(',').flatMap(x=>[[x.slice(3).toLowerCase(),x.slice(0,2)],[x.slice(0,2).toLowerCase(),x.slice(0,2)]]))
export function findPlace(text){
  const point=text.trim().match(/^(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)$/)
  if(point){
    const lat=+point[1],lon=+point[2]
    if(Math.abs(lat)>90||Math.abs(lon)>180)throw invalid('Latitude or longitude is out of range')
    return {name:lat+', '+lon,lat,lon}
  }
  const parts=text.split(',').map(p=>p.trim()).filter(Boolean),raw=words(parts[0]??'').join(' '),key=known[raw]??raw,tail=parts.slice(1)
  let options=table.filter(p=>p.key===key)
  for(const part of tail){
    const state=states[words(part).join(' ')],country=countryCode(part)
    const narrowed=options.filter(p=>(state&&p.country==='US'&&p.state===state)||(country&&p.country===country))
    if(!narrowed.length&&options.length)throw missing('No place called '+parts[0]+' is listed in '+part)
    options=narrowed
  }
  if(!options.length)throw missing('Place not found. Try "City, Country" or latitude,longitude.')
  const p=options[0]
  return {name:[p.name,p.state,p.country].filter(Boolean).join(', '),lat:p.lat,lon:p.lon,country:p.country,others:options.length-1}
}
const km=(a,b)=>{const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lon-a.lon)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))}
const MET='MET Norway',AWC='NOAA Aviation Weather Center',NWS='US National Weather Service'
async function met(s,p){
  const d=await s.get(MET,'https://api.met.no/weatherapi/locationforecast/2.0/complete?lat='+p.lat.toFixed(3)+'&lon='+p.lon.toFixed(3),{ttl:30*minute,stale:2*hour,limit:3000000,license:'CC BY 4.0'})
  expect(d.properties?.meta?.units?.air_temperature==='celsius')
  return {updated:d.properties.meta.updated_at,series:expect(d.properties.timeseries?.length&&d.properties.timeseries).map(x=>({at:Date.parse(x.time),...x.data}))}
}
async function stations(s,p){
  const dx=0.9/Math.max(0.2,Math.cos(p.lat*Math.PI/180))
  const box=[p.lat-0.7,p.lon-dx,p.lat+0.7,p.lon+dx].map(v=>v.toFixed(2)).join(',')
  const d=await s.get(AWC,'https://aviationweather.gov/api/data/metar?format=json&bbox='+box,{ttl:5*minute,limit:3000000,absent:[204,404],accept:'*/*',parse:t=>t.trim()?JSON.parse(t):[],license:'US public domain'})
  const latest=new Map()
  for(const m of d??[]){
    const at=m.obsTime*1000
    if(!Number.isFinite(m.temp)||m.temp<-90||m.temp>60||s.now()-at>90*minute||at-s.now()>10*minute)continue
    if(!(latest.get(m.icaoId)?.at>at))latest.set(m.icaoId,{station:m.icaoId,name:m.name,value:m.temp,at,distance_km:+km(p,m).toFixed(1)})
  }
  return [...latest.values()].filter(x=>x.distance_km<=60).sort((a,b)=>a.distance_km-b.distance_km).slice(0,2)
}
async function nws(s,p,hours,start){
  const o={ttl:30*minute,stale:2*hour,limit:3000000,accept:'application/geo+json',license:'US public domain'}
  const url=(await s.get(NWS,'https://api.weather.gov/points/'+p.lat.toFixed(4).replace(/\.?0+$/,'')+','+p.lon.toFixed(4).replace(/\.?0+$/,''),{...o,ttl:24*hour,absent:[404]}))?.properties?.forecastHourly
  if(!url)return null
  expect(/^https:\/\/api\.weather\.gov\/gridpoints\//.test(url))
  const rows=(await s.get(NWS,url,o)).properties.periods.filter(x=>Date.parse(x.startTime)>=start&&Date.parse(x.startTime)<start+hours*hour)
  if(rows.length<hours*0.9)return null
  const c=rows.map(x=>x.temperatureUnit==='F'?(x.temperature-32)*5/9:x.temperature)
  return {max:Math.max(...c),min:Math.min(...c),rain:Math.max(...rows.map(x=>x.probabilityOfPrecipitation?.value??0)),condition:mode(rows.map(x=>x.shortForecast))}
}
const mode=list=>{const n=new Map();for(const x of list)n.set(x,(n.get(x)??0)+1);return [...n].sort((a,b)=>b[1]-a[1])[0]?.[0]??null}
const label=code=>code?.replace(/_(day|night|polartwilight)$/,'').replace('lightssnow','lightsnow').replace('lightssleet','lightsleet').replace('andthunder',' and thunder').replace('showers',' showers').replace('clearsky','clear sky').replace('partlycloudy','partly cloudy').replace(/^(light|heavy)/,'$1 ')
const place={type:'string',required:true,minLength:2,maxLength:120,description:'City, "City, Country", or latitude,longitude'}
export const weather={
  slug:'weather',name:'Weather, observed and forecast',summary:'Current temperature from nearby stations checked against a model, and forecasts for up to 10 days, worldwide.',
  missions:['resources-agriculture','commodities','autonomous-systems','mining-power','conflict-intelligence'],
  sources:[{name:MET,license:'CC BY 4.0',terms:'https://api.met.no/doc/License'},{name:AWC,license:'US public domain',terms:'https://aviationweather.gov/data/api/'},{name:NWS,license:'US public domain',terms:'https://www.weather.gov/disclaimer'},{name:'GeoNames',license:'CC BY 4.0',terms:'https://www.geonames.org/about.html'}],
  limitations:['Not for safety-critical decisions.','Station readings are taken at airports, which can differ from a city centre.'],
  intents:{
    WEATHER_CHECK_TEMPERATURE:{params:{location:place},answer:['temperature_c'],example:{location:'London'}},
    WEATHER_FORECAST_GENERAL:{params:{location:place,window_hours:{type:'integer',min:1,max:240,default:24,description:'Hours ahead, up to 240'}},
      answer:['location','when','temp_max_c','temp_min_c','precipitation_probability_pct','condition'],example:{location:'Boston, US',window_hours:24}}
  },
  async run(s,q,intent){
    const p=findPlace(q.location),now=s.now(),round=v=>+v.toFixed(1)
    if(intent==='WEATHER_CHECK_TEMPERATURE'){
      const {answers,failures}=await s.consult([{source:AWC,read:async()=>{const r=await stations(s,p);return r.length?r:null}},
        {source:MET,read:async()=>{
          const {series}=await met(s,p),i=series.findLastIndex(x=>x.at<=now),a=series[Math.max(i,0)],b=series[Math.max(i,0)+1]
          expect(Math.abs(a.at-now)<2*hour,'Model data is out of date')
          const t=x=>x.instant.details.air_temperature,f=b&&a.at<=now?(now-a.at)/(b.at-a.at):0
          return t(a)+(b?(t(b)-t(a))*f:0)
        }}])
      const near=answers.find(a=>a.source===AWC)?.value??[],model=answers.find(a=>a.source===MET)?.value
      const readings=[...near.map(r=>r.value),...(model!==undefined?[model]:[])]
      if(!readings.length)throw failures[0]?.error??missing('No recent reading within 60 km')
      const middle=median(readings),ok=v=>Math.abs(v-middle)<=3
      const checks=[...near.map(r=>({source:AWC,station:r.station,value:r.value,distance_km:r.distance_km,observed_at:new Date(r.at).toISOString(),agrees:ok(r.value)})),...(model!==undefined?[{source:MET,value:round(model),agrees:ok(model)}]:[])]
      return {result:{temperature_c:round(middle),location:p.name,latitude:p.lat,longitude:p.lon,observed_at:near[0]?new Date(near[0].at).toISOString():null,basis:near.length?'station observations'+(model!==undefined?' and model':''):'model analysis'},
        verification:{status:near.length&&model!==undefined?checks.every(c=>c.agrees)?'corroborated':'conflict':'single_source',method:'median of the two nearest stations and the model, within 3 °C',checks}}
    }
    const start=Math.floor(now/hour)*hour,end=start+q.window_hours*hour
    const options=[{source:MET,read:async()=>{
      const {series}=await met(s,p),rows=series.filter(x=>x.at>=start&&x.at<end)
      expect(rows.length&&series.at(-1).at>=end-6*hour,'Forecast does not reach that far')
      // Beyond about 60 hours the feed is six-hourly, so include its six-hour extremes.
      const sparse=rows.filter((x,i)=>rows[i+1]?rows[i+1].at-x.at>hour:x.next_1_hours===undefined).map(x=>x.next_6_hours?.details??{})
      const t=rows.map(x=>x.instant.details.air_temperature),rain=rows.flatMap(x=>[x.next_1_hours,x.next_6_hours].map(n=>n?.details?.probability_of_precipitation)).filter(Number.isFinite)
      return {max:Math.max(...t,...sparse.map(d=>d.air_temperature_max).filter(Number.isFinite)),min:Math.min(...t,...sparse.map(d=>d.air_temperature_min).filter(Number.isFinite)),rain:rain.length?Math.max(...rain):null,
        condition:label(mode(rows.map(x=>(x.next_1_hours??x.next_6_hours)?.summary?.symbol_code?.replace(/_(day|night|polartwilight)$/,'')).filter(Boolean)))}
    }}]
    if((!p.country||p.country==='US')&&q.window_hours<=150)options.push({source:NWS,read:()=>nws(s,p,q.window_hours,start)})
    const {answers,failures}=await s.consult(options)
    if(!answers.length)throw failures[0]?.error??missing('No forecast covers that place and window')
    const mid=k=>{const v=answers.map(a=>a.value[k]).filter(Number.isFinite);return v.length?round(median(v)):null},max=mid('max'),min=mid('min')
    const checks=answers.map(a=>({source:a.source,high_c:round(a.value.max),low_c:round(a.value.min),precipitation_probability_pct:a.value.rain,agrees:Math.abs(a.value.max-max)<=2&&Math.abs(a.value.min-min)<=2}))
    return {result:{location:p.name,when:new Date(start).toISOString()+' to '+new Date(end).toISOString(),temp_max_c:max,temp_min_c:min,precipitation_probability_pct:mid('rain'),condition:answers[0].value.condition,window_hours:q.window_hours,latitude:p.lat,longitude:p.lon},
      verification:{status:answers.length<2?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'forecasts compared, highs and lows within 2 °C of the middle',checks}}
  }
}
