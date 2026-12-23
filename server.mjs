import {quality} from './quality.mjs'
import {nodeAdapter} from './miners/node.mjs'
import {research} from "./research.mjs"
import {markets} from "./markets.mjs"
import {ethereum,ethereumIntent} from "./ethereum.mjs"
import {weather,locations} from "./weather.mjs"
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {catalog,run} from './web/core.mjs'
import {matches} from './web/evaluate.mjs'

const assets=new Map(['index.html','app.mjs','style.css','core.mjs','evaluate.mjs','references.jsonl'].map(name=>
  ['/'+name,readFileSync(new URL('./web/'+name,import.meta.url))]))
export function server(observe=weather(),verify=ethereum(),market=markets(),lookup=research(),mine=nodeAdapter()){
  return createServer({requestTimeout:10000,headersTimeout:5000},async(req,res)=>{
    const path=req.url==='/'?'/index.html':req.url
    const send=(status,data,type='application/json')=>{
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
        'X-Content-Type-Options':'nosniff'})
      res.end(Buffer.isBuffer(data)?data:JSON.stringify(data))
    }
    if(!['127.0.0.1','localhost'].includes(req.headers.host?.split(':')[0]))return send(403,{error:'Local only'})
    if(path.startsWith('/v1/'))return mine(req,res)
    if(req.method==='GET'){
      const [route]=path.split("?")
      if(["/api/papers","/api/forecast"].includes(route)){
        try{return send(200,await lookup(route,new URLSearchParams(path.slice(route.length+1))))}
        catch(e){return send(e.status||503,{error:({400:"Check query or forecast window",429:"Please wait before retrying"})[e.status]||"Complete source evidence unavailable"})}
      }
      if(["/api/price","/api/convert"].includes(route)){
        try{return send(200,await market(route,new URLSearchParams(path.slice(route.length+1))))}
        catch(e){return send(e.status||503,{error:({400:"Check amount and currency selection",429:"Source rate limited"})[e.status]||"Recent market data unavailable"})}
      }
      if(path.startsWith('/api/temperature?')){
        const query=new URLSearchParams(path.slice(path.indexOf('?')+1))
        if(query.size!==1||!query.has('location'))return send(400,{error:'Expected location'})
        try{return send(200,await observe(query.get('location')))}
        catch(e){return send(e.status||503,{error:e.status?e.message:'Observation unavailable',locations})}
      }
      if(path==='/api/tools')return send(200,catalog.map(({fn,...item})=>item))
      if(assets.has(path))return send(200,assets.get(path),path.endsWith('jsonl')?'application/x-ndjson':path.endsWith('html')?'text/html':path.endsWith('css')?'text/css':'text/javascript')
    }
    if(req.method!=='POST'||!['/api/run','/api/quality','/api/evaluate','/api/ethereum','/api/intent/ethereum'].includes(path))return send(404,{error:'Unknown route'})
    if(req.headers['content-type']?.split(';')[0]!=='application/json')return send(415,{error:'Send JSON'})
    try{
      let size=0
      const chunks=[]
      for await(const chunk of req){
        size+=chunk.length
        if(size>32768)return send(413,{error:'32 KiB limit'})
        chunks.push(chunk)
      }
      const body=JSON.parse(Buffer.concat(chunks).toString())
      if(path==='/api/quality')return send(200,quality(body))
      if(path==='/api/ethereum'||path==='/api/intent/ethereum'){
        try{return send(200,path==='/api/ethereum'?await verify(body):await ethereumIntent(body,verify))}
        catch(e){return send(e.status||503,{error:({400:'Invalid chain, address, block or metric',409:'Conflicting or unfinalized evidence',429:'Please wait before retrying'})[e.status]||'Two-source check unavailable'})}
      }
      if(path==='/api/run')return send(200,{mode:'local',tool:body.tool,output:run(body.tool,body.input)})
      if(!Object.hasOwn(body,'reference')||!Object.hasOwn(body,'candidate')||!['labels','exact','numeric'].includes(body.policy))throw Error()
      return send(200,{mode:'local',matches:matches(body.reference,body.candidate,body.policy)})
    }catch{return send(400,{error:'Invalid input. Check the tool example or evaluation policy.'})}
  })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  server().listen(8765,'127.0.0.1',()=>console.log('http://127.0.0.1:8765'))
