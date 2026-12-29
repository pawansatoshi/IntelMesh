// Shared source access: caching, retries, circuit breaking, source ranking and evidence.
import {createHash} from 'node:crypto'
import {readText} from '../upstream.mjs'

const agent=()=>process.env.MINER_USER_AGENT||'evidence-client/1.0'

export class MinerError extends Error{
  constructor(status,code,message,{retryable=status===429||status>=500,provenance}={}){
    super(message)
    Object.assign(this,{status,code,retryable,provenance})
  }
}
export const invalid=message=>new MinerError(400,'invalid_input',message)
export const missing=message=>new MinerError(404,'not_found',message)
export const unavailable=message=>new MinerError(503,'source_unavailable',message)
export function expect(value,message='Unexpected source response'){
  if(!value)throw new MinerError(502,'bad_source_data',message)
  return value
}

export function kernel({request=fetch,clock=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms)),maxEntries=200,shared=true}={}){
  const cache=new Map(),pending=new Map(),slots=new Map(),health=new Map()

  function stats(source){
    if(!health.has(source))health.set(source,{ok:0,failed:0,streak:0,openUntil:0,latency:null,score:1,last_error:null})
    return health.get(source)
  }
  function record(source,ok,ms,error){
    const h=stats(source)
    h.score=0.8*h.score+(ok?0.2:0)
    if(ok){
      h.ok++;h.streak=0;h.openUntil=0
      h.latency=h.latency===null?ms:Math.round(0.7*h.latency+0.3*ms)
    }else{
      h.failed++;h.streak++;h.last_error=error
      // Back off from a source after three consecutive failures, doubling up to five minutes.
      if(h.streak>=3)h.openUntil=clock()+Math.min(300000,30000*2**(h.streak-3))
    }
  }
  // Queue calls to a host. `burst` allows several requests per window, for sources that publish such a quota.
  async function pace(host,{gap=250,burst=1,window=gap,queue=8000}){
    const past=slots.get(host)??[],now=clock()
    const start=Math.max(now,past.length>=burst?past[past.length-burst]+window:0,past.at(-1)??0)
    if(start-now>queue)throw new MinerError(429,'source_busy','The source queue is full. Try again shortly.')
    slots.set(host,[...past,start].slice(-burst))
    if(start>now)await sleep(start-now)
  }
  async function attempt(source,url,o){
    const response=await request(url,{method:o.body?'POST':'GET',redirect:o.redirect??'manual',signal:AbortSignal.timeout(o.timeout??8000),
      headers:{'User-Agent':agent(),Accept:o.accept??'application/json',...(o.body?{'Content-Type':'application/json'}:{}),...o.headers},
      ...(o.body?{body:JSON.stringify(o.body)}:{})})
    if(!response.ok){
      response.body?.cancel().catch(()=>{})
      if(o.absent?.includes(response.status))return null
      const error=new MinerError(response.status===429?429:503,'source_http_'+response.status,source+' returned HTTP '+response.status)
      error.transient=response.status===429||response.status>=500
      const retryRaw=response.headers.get('retry-after'),wait=retryRaw===null?NaN:Number(retryRaw)
      const waitMs=Number.isFinite(wait)&&wait>0?wait*1000:(retryRaw?Math.max(0,Date.parse(retryRaw)-clock()):0)
      error.wait=Number.isFinite(waitMs)&&waitMs>0?waitMs:null
      throw error
    }
    // An empty reply has no body to read. It means that the source holds nothing here, not that it failed.
    if(response.status===204&&o.absent?.includes(204))return null
    if(!o.binary)return readText(response,o.limit??1000000)
    const bytes=new Uint8Array(await response.arrayBuffer())
    return expect(bytes.length<=(o.limit??1000000)&&bytes,source+' sent too much data')
  }
  async function load(source,url,o,key){
    const h=stats(source)
    if(h.openUntil>clock())throw new MinerError(503,'source_paused',source+' is paused after repeated failures')
    const host=new URL(url).host
    for(let tries=0;;tries++){
      await pace(host,o)
      const began=clock()
      try{
        const text=await attempt(source,url,o)
        const value=text===null?null:o.parse?o.parse(text):JSON.parse(text)
        const now=clock()
        record(source,true,now-began)
        // A reply that reports a fault is passed on once, but not kept for the next caller.
        const good=o.keep?.(value)??true
        const ttl=value===null?Math.min(o.ttl??300000,60000):(o.ttl??300000)
        const entry={value,fetched:now,until:good?now+ttl:0,keep:good&&value!==null?now+(o.stale??0):0,ms:now-began,
          sha256:text===null?null:createHash('sha256').update(text).digest('hex')}
        if(cache.size>=maxEntries)cache.delete(cache.keys().next().value)
        cache.delete(key)
        cache.set(key,entry)
        return entry
      }catch(error){
        const known=error instanceof MinerError
        const transient=known?error.transient:!(error instanceof SyntaxError)
        const wait=known&&error.wait||400*2**tries
        if(transient&&tries<(o.retries??1)&&wait<=3000){await sleep(wait);continue}
        const failure=known?error:error instanceof SyntaxError||error.status===502
          ?new MinerError(502,'bad_source_data',source+' returned data that could not be read')
          :new MinerError(503,error.name==='TimeoutError'?'source_timeout':'source_unreachable',source+' could not be reached')
        const callerSide=failure.code==='source_busy'||(failure.code.startsWith('source_http_4')&&failure.code!=='source_http_429')
        if(!callerSide)record(source,false,0,failure.code)
        throw failure
      }
    }
  }

  // One session per answer. It collects the evidence behind that answer.
  // Some hosts forbid sharing one request's I/O with another. Use shared:false there.
  function session(){
    let closed=false
    const provenance=[],flights=shared?pending:new Map()
    async function get(source,url,options={}){
      const key=url+(options.body?'\n'+JSON.stringify(options.body):''),hit=cache.get(key)
      const note=(entry,state)=>{
        if(!closed)provenance.push({source,url,license:options.license??null,retrieved_at:new Date(entry.fetched).toISOString(),
          cache:state,ms:state==='miss'?entry.ms:0,sha256:entry.sha256,ok:true})
        return structuredClone(entry.value)
      }
      if(hit?.until>clock())return note(hit,'hit')
      try{
        if(!flights.has(key))flights.set(key,load(source,url,options,key).finally(()=>flights.delete(key)))
        return note(await flights.get(key),'miss')
      }catch(error){
        if(hit?.keep>clock())return note(hit,'stale')
        if(!closed)provenance.push({source,url,license:options.license??null,retrieved_at:new Date(clock()).toISOString(),
          cache:'miss',ms:0,sha256:null,ok:false,error:error.code})
        throw error
      }
    }
    // Healthy, fast sources first. A static order breaks ties, so a cold start is predictable.
    function rank(options){
      return options.map((option,i)=>{
        const h=stats(option.source)
        return {...option,rank:(h.openUntil>clock()?100:0)+(1-h.score)*10+Math.min((h.latency??0)/2000,2)+i*0.5}
      }).sort((a,b)=>a.rank-b.rank)
    }
    // Ask every source at once. Once one has answered, give the rest `patience` ms, then answer without them.
    // A late source still finishes in the background and fills the cache for the next caller.
    async function consult(options,{patience=4000,grace=patience,needs,quorum=1,settled,within=Infinity}={}){
      const began=clock(),answers=[],failures=[],waiting=new Set(options.map(o=>o.source))
      await new Promise(done=>{
        if(!waiting.size)return done()
        let timer=null,firm=false
        const leave=early=>{
          clearTimeout(timer)
          for(const late of waiting){
            if(!early)failures.push({source:late,error:new MinerError(503,'source_slow',late+' was too slow to include')})
            provenance.push({source:late,url:null,license:null,retrieved_at:new Date(clock()).toISOString(),cache:'miss',ms:clock()-began,sha256:null,ok:false,error:early?'not_needed':'source_slow'})
          }
          waiting.clear();done()
        }
        for(const {source,read} of rank(options)){
          Promise.resolve().then(read).then(value=>{
            if(!waiting.delete(source))return
            if(value!=null)answers.push({source,value})
            // `needs` names a source the answer cannot do without, so the countdown starts only after it.
            // `grace` is how long to hold a sufficient answer for the remaining sources.
            // Below the quorum, wait twice as long before giving up on the rest.
            const enough=answers.length>=quorum
            // `settled` recognises an answer that later sources cannot improve, so nobody waits for them.
            if(enough&&waiting.size&&settled?.(answers))return leave(true)
            if(!answers.length||!waiting.size||firm||waiting.has(needs)||(timer!==null&&!enough))return
            clearTimeout(timer);firm=enough
            // `within` caps the whole search, counted from its start, when one slow source has already used up the time.
            timer=setTimeout(()=>leave(false),Math.max(0,Math.min(enough?grace:patience*2,within-(clock()-began))))
          },error=>{
            if(waiting.delete(source))failures.push({source,error:error instanceof MinerError?error:new MinerError(502,'bad_source_data',source+' returned unexpected data')})
          }).finally(()=>{if(!waiting.size){clearTimeout(timer);done()}})
        }
      })
      // Settle order depends on the network, so restore the declared order.
      const order=options.map(o=>o.source)
      answers.sort((x,y)=>order.indexOf(x.source)-order.indexOf(y.source))
      return {answers,failures}
    }
    return {get,consult,provenance,now:clock,close(){closed=true;return provenance}}
  }
  const report=()=>Object.fromEntries([...health].map(([source,h])=>[source,{requests:h.ok+h.failed,succeeded:h.ok,
    success_rate:h.ok+h.failed?+(h.ok/(h.ok+h.failed)).toFixed(4):null,latency_ms:h.latency,
    paused:h.openUntil>clock(),last_error:h.last_error}]))
  return {session,report}
}

export function median(values){
  const v=[...values].sort((a,b)=>a-b),m=v.length>>1
  return v.length%2?v[m]:(v[m-1]+v[m])/2
}
// Compare independent readings. The middle value wins; disagreement is reported, never averaged away.
export function agree(readings,tolerance){
  expect(readings.length,'No readings to compare')
  const middle=median(readings.map(r=>r.value)),scale=Math.abs(middle)||1
  const checks=readings.map(r=>({source:r.source,value:r.value,difference_pct:+(100*(r.value-middle)/scale).toFixed(4),
    agrees:Math.abs(r.value-middle)/scale<=tolerance}))
  const agreeing=checks.filter(c=>c.agrees).length
  const status=readings.length===1?'single_source':agreeing===readings.length||(readings.length>2&&agreeing>readings.length/2)?'corroborated':'conflict'
  return {value:middle,verification:{status,method:'median of independent readings',tolerance_pct:tolerance*100,checks}}
}
