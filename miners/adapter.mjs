// A fixed public address for the evaluator adapter's server, which runs on a machine that comes and goes.
// Telegraph drops a registration for good on a 4xx but retries a 503, so upstream failures return 503 (405/413 remain for bad requests). Scores pass through unchanged.
// packages/evaluators/serve.sh publishes the address on its own branch. The second copy is for when GitHub limits Cloudflare's
// shared addresses, the third is the one we set by hand if publishing fails.
const FILES=['https://raw.githubusercontent.com/pawansatoshi/IntelMesh/adapter-server/adapter-server.json',
  'https://cdn.jsdelivr.net/gh/pawansatoshi/IntelMesh@adapter-server/adapter-server.json',
  'https://raw.githubusercontent.com/pawansatoshi/IntelMesh/feat/science-workbench/docs/evaluators/adapter-server.json']
const LIMIT=1<<20                 // the largest request Telegraph's own runtime accepts
const MARK='x-intelmesh-adapter'   // set by packages/evaluators/relay.py, so a login or error page is never taken for a score
const reply=(status,error,extra={})=>new Response(JSON.stringify({error}),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...extra}})
const off=(why,text='The adapter server is not running. Try again later.')=>{console.log('adapter unavailable:',why);return reply(503,text,{'Retry-After':'1800'})}
// Only our own forwarded port on GitHub Codespaces, so this can't be used to reach anything else.
export const allowed=url=>typeof url==='string'&&/^https:\/\/[a-z0-9]+(?:-[a-z0-9]+)*-8080\.app\.github\.dev\/runnable$/.test(url)
async function address(fetcher){
  for(const file of FILES)try{
    const r=await fetcher(file,{signal:AbortSignal.timeout(5000),redirect:'manual'})
    if(!r.ok){r.body?.cancel()?.catch(()=>{});continue}
    const {url}=await r.json()
    if(allowed(url))return url
  }catch{}
}
async function body(request){
  const parts=[];let size=0
  for await(const part of request.body??[]){size+=part.length;if(size>LIMIT)return null;parts.push(part)}
  return new Blob(parts)
}
export async function adapter(request,{fetcher=fetch,wait=60000}={}){
  if(request.method!=='POST')return reply(405,'Send a POST request.',{Allow:'POST'})
  console.log('adapter called by',request.headers.get('user-agent'))
  const clock=new AbortController(),timer=setTimeout(()=>clock.abort(),wait)
  try{
    const sent=await body(request)
    if(!sent)return reply(413,'The request is over 1 MiB.')
    const url=await address(fetcher)
    if(!url)return off('no valid address')
    // Nothing from the caller goes along except the batch itself. The relay answers within 20 seconds and then sends a space every 10.
    const r=await fetcher(url,{method:'POST',body:sent,headers:{'Content-Type':'application/json'},redirect:'manual',signal:clock.signal})
    if(r.status!==200||!r.headers.get(MARK)){
      await r.body?.cancel()
      return off(`status ${r.status}`,r.headers.get(MARK)?'The adapter server is running but did not score this request.':undefined)   // serve.sh waits for this text
    }
    return new Response(r.body,{status:200,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})
  }catch(e){return off(e?.name)}
  finally{clearTimeout(timer)}
}
