// Edge entry point. One deployment serves the miner API, the public miner files and the website.
import {service} from './index.mjs'
let app
export default {
  async fetch(request,env){
    const {pathname}=new URL(request.url)
    if(pathname==='/v1'||pathname.startsWith('/v1/')){
      // Edge hosts do not let one request use another request's connections.
      // The SEC refuses requests that do not name a contact, so filings stays out until one is set.
      app??=service({shared:false,commit:env.COMMIT,without:env.MINER_USER_AGENT?[]:['filings']})
      return app.handle(request)
    }
    return env.ASSETS?env.ASSETS.fetch(request):new Response('Not found',{status:404})
  }
}
