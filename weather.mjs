import {readText} from './upstream.mjs'
const cities = new Map([
  ['new york','KNYC'], ['boston','KBOS'], ['chicago','KORD'],
  ['seattle','KSEA'], ['denver','KDEN'], ['san francisco','KSFO']
])
export const locations = [...cities.keys()]
const ageLimit = 90 * 60_000
function fail(status,message){ throw Object.assign(new Error(message),{status}) }

export function weather(request=fetch, clock=Date.now) {
  const cache = new Map(), pending = new Map()
  let pauseUntil = 0
  async function read(station) {
    const source='https://api.weather.gov/stations/'+station+'/observations/latest'
    const response=await request(source,{
      headers:{Accept:'application/geo+json','User-Agent':'IntelMesh/0.1 (https://github.com/pawansatoshi/IntelMesh)'},
      signal:AbortSignal.timeout(6500),redirect:'error'
    })
    if(response.status===429)pauseUntil=clock()+120000
    if(!response.ok)fail(503,'Observation source unavailable')
    const {properties:p}=JSON.parse(await readText(response,262144))
    const t=p?.temperature, now=clock(), time=Date.parse(p?.timestamp)
    if(p?.station!=='https://api.weather.gov/stations/'+station||
       t?.unitCode!=='wmoUnit:degC'||!Number.isFinite(t.value)||t.value < -95||t.value>60||
       ['X','Q','B'].includes(t.qualityControl))fail(502,'Unusable station reading')
    if(typeof p.timestamp!=='string'||!/(Z|[+-]\d\d:\d\d)$/.test(p.timestamp)||
       !Number.isFinite(time)||time>now||now-time>ageLimit)fail(503,'No recent observation')
    const result={temperature_c:t.value,station,source,observed_at:new Date(time).toISOString(),
      retrieved_at:new Date(now).toISOString()}
    cache.set(station,{result,until:Math.min(time+ageLimit,now+300000)})
    return result
  }
  return async location=>{
    const station=typeof location==='string'&&cities.get(location.toLowerCase().trim())
    if(!station)fail(400,'Choose a supported city')
    const hit=cache.get(station)
    if(hit&&clock()<hit.until)return {...hit.result}
    if(clock()<pauseUntil)fail(503,'Source rate limited')
    if(!pending.has(station))pending.set(station,read(station).finally(()=>pending.delete(station)))
    return {...await pending.get(station)}
  }
}
