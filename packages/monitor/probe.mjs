// Which public, keyless reads exist? Prints the shape of each reply, never a whole one.
const NODE='https://devnode.telegraphprotocol.com',SITE='https://anjoman.ai'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function get(url){
  try{const r=await fetch(url,{signal:AbortSignal.timeout(40_000),headers:{'user-agent':'IntelMesh monitor'}});return {status:r.status,type:r.headers.get('content-type'),text:await r.text()}}
  catch(e){return {status:0,text:String(e)}}
}
const shape=(v,d=0)=>Array.isArray(v)?[`${v.length}x`,d<5&&v.length?shape(v[0],d+1):null]:v&&typeof v==='object'?d>4?'{}':Object.fromEntries(Object.entries(v).slice(0,40).map(([k,x])=>[k,shape(x,d+1)])):typeof v==='string'?v.slice(0,90):v
const show=(name,r)=>{let v;try{v=JSON.stringify(shape(JSON.parse(r.text))).slice(0,2200)}catch{v=r.text.slice(0,120).replace(/\s+/g,' ')}
  console.log('PROBE',name,r.status,r.type,r.text.length,r.status===200?v:v.slice(0,120))}
const paths=['/','/health','/openapi.json','/docs','/api','/leaderboard','/leaderboard/miners?limit=2','/leaderboard/miners?epoch=258&limit=2','/leaderboard/epochs','/epochs','/epoch','/api/epochs','/api/epoch','/api/epochs/current',
  '/api/miners','/api/miners/1','/api/miners/1/validation','/api/stats','/stats','/api/leaderboard','/api/signals','/signals','/api/evalpool/status?intent_id=FX_NOW_EUR','/api/evalpool/status','/api/evalpool','/api/evalpool/submissions','/engine/v1/intents/FX_NOW_EUR','/engine/v1/miners','/api/intents','/api/adapters','/api/modules','/api/scoring/modules','/leaderboard/validators','/leaderboard/submitters','/leaderboard/evaluators','/api/validators']
for(const p of paths){show(p,await get(NODE+p));await wait(500)}
const files=new Set()
for(const p of ['/dashboard/explore','/dashboard/demand','/dashboard/eval','/dashboard/hackathon/season-2/part-2','/dashboard/hackathon/season-2/part-1','/dashboard/registrations']){
  const r=await get(SITE+p);console.log('PAGE',p,r.status,r.text.length)
  for(const m of r.text.matchAll(/(?:src|href)="([^"]+\.js[^"]*)"/g))files.add(new URL(m[1],SITE+p).href)
  await wait(500)
}
const seen=new Set()
for(const f of [...files].slice(0,90)){
  const r=await get(f)
  for(const m of r.text.matchAll(/["'`]((?:https:\/\/[a-z.]*(?:telegraphprotocol|anjoman)[a-z.]*)?\/(?:api|leaderboard|engine|epochs?|stats|signals|public|hackathon|v1|miners|intents)[a-zA-Z0-9\/_?=&${}().:-]*)/g))seen.add(m[1])
  await wait(150)
}
console.log('FILES',files.size);for(const s of [...seen].sort())console.log('PATH',s.slice(0,160))
