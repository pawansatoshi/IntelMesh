import {readText} from './upstream.mjs'
const cities=new Map([['boston','42.3601,-71.0589'],['seattle','47.6062,-122.3321'],['chicago','41.8781,-87.6298']])
function check(value,status=502){
  if(!value)throw Object.assign(new Error('Source validation failed'),{status})
}
export function research(request=fetch,clock=Date.now){
  const cache=new Map(), pending=new Map(),next=new Map()
  async function read(url){
    const host=new URL(url).hostname
    check(!(next.get(host)>clock()),429)
    next.set(host,clock()+1000)
    const r=await request(url,{redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{'User-Agent':'IntelMesh/0.1 (https://github.com/pawansatoshi/IntelMesh)'}})
    if(r.status===429)next.set(host,clock()+60000)
    check(r.ok,503)
    const text=await readText(r,1500000)
    return JSON.parse(text)
  }
  async function lookup(route,q){
    if(route==='/api/papers'){
      const query=q.get('query')?.trim()
      check(q.size===1&&query&&query.length<=180,400)
      const source='https://api.crossref.org/works?rows=5&select=DOI,title&query.bibliographic='+encodeURIComponent(query)
      const {message:m}=await read(source)
      check(Array.isArray(m?.items)&&Number.isSafeInteger(m['total-results'])&&m['total-results']>=0&&m['total-results']<=100000000)
      const papers=new Map()
      for(const item of m.items){
        const title=item.title?.[0],doi=item.DOI
        if(typeof title==='string'&&title.trim()&&typeof doi==='string'&&/^10\.\d{4,9}\/\S+$/i.test(doi))
          papers.set(doi.toLowerCase(),title.trim())
      }
      check(papers.size<=5&&papers.size<=m["total-results"]&&(!m["total-results"]||papers.size>0))
      const paper_titles=[...papers.values()],dois=[...papers.keys()]
      return {query,source,paper_titles,dois,total_matches:m['total-results'],
        answer:paper_titles.map((title,i)=>title+' ('+dois[i]+')').join('\n')||'No matches.',
        brief:papers.size+' records with titles and DOIs from Crossref.'}
    }
    const location=q.get('location')?.trim().toLowerCase(),hours=q.get('window_hours')??'24'
    check(route==='/api/forecast'&&cities.has(location)&&q.size===(q.has('window_hours')?2:1)&&/^[1-9][0-9]?$/.test(hours)&&Number(hours)<=96,400)
    const point='https://api.weather.gov/points/'+cities.get(location)
    const source=(await read(point)).properties?.forecastHourly
    check(typeof source==='string'&&/^https:\/\/api\.weather\.gov\/gridpoints\/[A-Z]{3}\/\d+,\d+\/forecast\/hourly$/.test(source))
    await new Promise(resolve=>setTimeout(resolve,1010))
    const p=(await read(source)).properties
    const issued=Date.parse(p?.updateTime),now=clock(),start=Math.ceil(now/3600000)*3600000
    check(issued<=now&&now-issued<=12*3600000&&Array.isArray(p.periods),503)
    const values=[],rain=[],conditions=new Set()
    const grid=new Map(p.periods.map(x=>[Date.parse(x.startTime),x]))
    check(grid.size===p.periods.length)
    for(let i=0;i<Number(hours);i++){
      const t=start+i*3600000,h=grid.get(t),v=h?.probabilityOfPrecipitation?.value
      check(h&&Date.parse(h.endTime)===t+3600000&&Number.isFinite(h.temperature)&&['F','C'].includes(h.temperatureUnit)
        &&Number.isFinite(v)&&v>=0&&v<=100&&typeof h.shortForecast==='string'&&h.shortForecast.trim())
      const c=h.temperatureUnit==='F'?(h.temperature-32)*5/9:h.temperature
      check(c>=-90&&c<=60)
      values.push(+c.toFixed(6))
      rain.push(v)
      conditions.add(h.shortForecast)
    }
    return {location,source,when:new Date(start).toISOString(),window_hours:Number(hours),issued_at:p.updateTime,
      temp_max_c:Math.max(...values),temp_min_c:Math.min(...values),
      precipitation_probability_pct:Math.max(...rain),condition:[...conditions].join(' / ')}
  }
  return async(route,q)=>{
    const key=route+'?'+q.toString(),hit=cache.get(key)
    if(hit?.until>clock())return structuredClone(hit.result)
    if(!pending.has(key))pending.set(key,lookup(route,q).then(data=>{
      const now=clock(),result={...data,retrieved_at:new Date(now).toISOString()}
      if(cache.size>=32)cache.delete(cache.keys().next().value)
      cache.set(key,{result,until:Math.min(now+300000,data.when?Date.parse(data.when):Infinity)})
      return result
    }).finally(()=>pending.delete(key)))
    return structuredClone(await pending.get(key))
  }
}
