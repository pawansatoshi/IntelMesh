// What can the existing account key do on its own? Free calls only: every request reads or checks, none registers,
// uploads, submits, signs or pays. Prints statuses, error text and field names, never account details.
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const KEY=process.env.TELEGRAPH_API_KEY??'',PORTAL='https://anjoman.ai/api',BACKEND='https://backend.telegraphprotocol.com',NODE='https://devnode.telegraphprotocol.com'
const PUBLISHED_WALLET='0x9544ca3319bff138bb9e75329d2297a1ee70eb32' // already public as the payer of our published test run
const clean=s=>(KEY?String(s).replaceAll(KEY,'[key]'):String(s)).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'[email]')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function call(method,url,{body,key=true}={}){
  try{
    const r=await fetch(url,{method,redirect:'manual',signal:AbortSignal.timeout(90_000),headers:{...(key?{authorization:`Bearer ${KEY}`}:{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})
    return {status:r.status,text:await r.text()}
  }catch(e){return {status:0,text:String(e)}}
}
const names=v=>Array.isArray(v)?[v.length+'x',v.length?names(v[0]):null]:v&&typeof v==='object'?Object.keys(v):typeof v
function show(label,r,full=false){
  let v;try{v=JSON.parse(r.text)}catch{}
  const said=full||r.status>=400?clean(r.text).slice(0,full?6000:300):JSON.stringify(names(v))
  console.log('AUDIT',label,'|',r.status,'|',said.replace(/\s+/g,' '),'|',r.text.toLowerCase().includes(PUBLISHED_WALLET)?'names the published wallet':'')
}
const pack=(label,text)=>{const b=gzipSync(text).toString('base64');for(let i=0;i<b.length;i+=8000)console.log('PACK',label,b.slice(i,i+8000))}
// EMAIL accounts are signed for by Anjoman's server. WALLET accounts sign in the owner's own wallet.
if(KEY)try{console.log('AUDIT account type |',JSON.parse((await call('GET',BACKEND+'/agent/payment-methods')).text).accountType)}catch(e){console.log('AUDIT account type | unknown')}
if(KEY)for(const base of [PORTAL,BACKEND]){
  for(const p of ['/auth/me','/registrations/me','/hackathon/submissions','/hackathon/submissions/me','/hackathon/me','/faucet','/user/wallet','/engine/escrow/balance','/agent/payment-methods']){show(`GET ${base}${p} with key`,await call('GET',base+p));await wait(2100)}
  const yaml=readFileSync(new URL('../../web/miner-v1.yaml',import.meta.url),'utf8')
  show(`POST ${base}/registrations/validate with key`,await call('POST',base+'/registrations/validate',{body:{yaml}}),true);await wait(2100)
  show(`POST ${base}/registrations/validate no key`,await call('POST',base+'/registrations/validate',{body:{yaml},key:false}),true);await wait(2100)
  show(`POST ${base}/registrations/yaml-hash with key`,await call('POST',base+'/registrations/yaml-hash',{body:{yamlUrl:'https://intelmesh.pawansatoshi.workers.dev/miner-v1.yaml'}}));await wait(2100)
}
for(const u of ['https://anjoman.ai/dashboard/validate',NODE+'/miner-dispatcher/validate'])show('POST '+u+' no key',await call('POST',u,{body:{yaml:readFileSync(new URL('../../web/miner-v1.yaml',import.meta.url),'utf8')},key:false}),true)
// An empty body carries no material, so nothing can be stored. It shows which credential the upload address wants first.
for(const key of [true,false])show(`POST evalpool/submissions, empty body, ${key?'with':'no'} key`,await call('POST',NODE+'/api/evalpool/submissions?intent_id=FX_NOW_EUR&submitter='+PUBLISHED_WALLET,{key}))
// The portal's own public code: who signs, and which addresses each button calls.
const scripts=new Set()
for(const p of ['earn','submit','eval','registrations','faucet','account','../auth','api-keys','hackathon/season-2/part-2']){
  const r=await call('GET','https://anjoman.ai/dashboard/'+p,{key:false})
  for(const m of r.text.matchAll(/\/_next\/static\/[^"'\\ ]+?\.js/g))scripts.add(m[0])
}
const hits=[],paths=new Set()
const MARKS=/evalpool\/sign|evalpool\/submitter|isEmailUser|smartWalletAddress|\/registrations\/wasm|registrations\/hash-remote|wasmRunnableUrl|exportWallet|gas sponsored|Gas sponsored|signTypedData|requalify"|embedded wallet|connectedWallet|link[-_ ]?wallet|linkWithSiwe|useLinkAccount|linkAccount|linkedAccounts|\/api\/auth\/|primaryAuth|delegat(?:e|ed)Signer|addSessionSigners|useDelegatedActions|merge[-_ ]?account|same email/gi
for(const s of scripts){
  const {text}=await call('GET','https://anjoman.ai'+s,{key:false})
  for(const m of text.matchAll(/["'`]\/(registrations|hackathon|evalpool|faucet|wallet|user|auth|engine|relay|session|sponsor|api|account|profile)[a-zA-Z0-9\/_?=&${}().:-]*/g))paths.add(m[0].slice(1))
  let end=-1
  for(const m of text.matchAll(MARKS)){if(m.index<end)continue;end=m.index+1200;if(hits.length<200)hits.push(s.split('/').pop()+' :: '+m[0]+' :: '+text.slice(Math.max(0,m.index-500),end))}
}
for(const p of [...paths].sort())console.log('PATH',p)
pack('code',hits.join('\n=====\n'))
const plain=h=>h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').replace(/<\/(p|li|h\d|tr|pre|div|code)>/g,'\n').replace(/<[^>]+>/g,'').replace(/&quot;/g,'"').replace(/&#x27;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\n\s*\n+/g,'\n')
const docs=[]
for(const p of ['using/hackathon-submission-api','using/api-keys','using/anjoman-skill','miners/validation-api','miners/miner-registration','miners/miner-validation','scoring/contribute-evaluation-data','scoring/train-a-scoring-adapter','protocol/addresses-and-params','using/escrow-inference','bounties/questions','bounties/season-two','bounties/rules-and-rewards','bounties/using-ai','protocol/roles','protocol/tokenomics','bounties/command-line','bounties/evaluation-material'])
  docs.push('##### '+p+'\n'+plain((await call('GET','https://anjoman.ai/docs/'+p,{key:false})).text))
pack('docs',docs.join('\n'))
