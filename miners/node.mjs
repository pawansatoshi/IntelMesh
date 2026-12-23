// Connects the web handler to Node's http server.
import {service} from './index.mjs'
export function nodeAdapter(app=service()){
  return async(req,res)=>{
    const headers=new Headers()
    for(const [k,v] of Object.entries(req.headers))if(typeof v==='string'&&!k.startsWith(':'))headers.set(k,v)
    let body
    if(!['GET','HEAD'].includes(req.method)){
      const parts=[];let size=0
      for await(const part of req){
        // Stop reading just past the limit. The handler then answers 413.
        parts.push(part);size+=part.length
        if(size>32768)break
      }
      body=Buffer.concat(parts)
    }
    const response=await app.handle(new Request(new URL(req.url,'http://localhost'),{method:req.method,headers,body:body?.length?body:undefined}))
    res.writeHead(response.status,Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  }
}
