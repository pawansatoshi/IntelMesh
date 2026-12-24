// Edge entry point. One deployment serves the miner API, the public miner files and the website.
import {service,held} from './index.mjs'
import {adapter} from './adapter.mjs'
let app
const busy=()=>new Response(JSON.stringify({error:{code:'rate_limited',message:'Too many requests from this address. Try again in a minute.',retryable:true}}),
  {status:429,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Retry-After':'60','Access-Control-Allow-Origin':'*'}})
// Protects the free public sources from one busy caller. A fault in the limiter must not stop answers.
async function within(request,limiter){
  const caller=request.headers.get('cf-connecting-ip')
  if(!limiter||!caller||request.method==='OPTIONS')return true
  try{return (await limiter.limit({key:caller})).success}catch{return true}
}
export default {
  async fetch(request,env){
    const {pathname}=new URL(request.url)
    if(pathname==='/adapter/runnable')return adapter(request)
    if(pathname==='/v1'||pathname.startsWith('/v1/')){
      if(!await within(request,env.CALLERS))return busy()
      // Edge hosts do not let one request use another request's connections.
      app??=service({shared:false,commit:env.COMMIT,without:Object.keys(held)})
      return app.handle(request)
    }
    return env.ASSETS?env.ASSETS.fetch(request):new Response('Not found',{status:404})
  }
}
