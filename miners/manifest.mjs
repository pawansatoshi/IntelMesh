// Builds the public Telegraph miner files. Usage: node miners/manifest.mjs <https base URL> <output folder>
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {miners} from './index.mjs'
// One signature per file. Each stays within nine intents.
// Only miners that pass at the public address belong here. The rest wait in `held`, with the reason.
export const held={filings:'The SEC refuses requests without a contact'}
export const bundles={
  'intelmesh-records':['IntelMesh Official Records','Company, vulnerability, research, economic, airport and token supply answers, each checked against official records.',['papers','cve','triage','registry','vendor','macro','airport','supply']],
  'intelmesh-measures':['IntelMesh Verified Measures','Weather, storm risk, exchange rates, power prices, and hashprice, compared across independent sources.',['weather','fx','power','hashprice']],
  'intelmesh-checks':['IntelMesh Independent Checks','Wallet balances, DNS records and past forecasts, each checked against at least two independent readings where they exist.',['wallet','dns','observed']]
}
export function manifest(slug,base){
  if(!/^https:\/\/[a-z0-9.-]+$/.test(base))throw new Error('Give an https base URL without a path')
  const [name,description,slugs]=bundles[slug],pairs=slugs.flatMap(s=>{const m=miners.find(x=>x.slug===s);return Object.entries(m.intents).map(([intent,i])=>({m,intent,i}))})
  return {version:'1',kind:'miner',slug,protocol:'generic',name,description,base_url:base,docs:{repository:'https://github.com/pawansatoshi/IntelMesh'},auth:{type:'none'},rate_limit_per_sec:5,circuit_threshold:5,circuit_cooldown_seconds:30,
    errors:{message_path:'error.message',code_path:'error.code'},
    endpoints:pairs.map(({m,intent,i})=>{
      const params=Object.entries(i.params).map(([key,p])=>[p.required,{name:key,type:p.type,intents:['*'],description:p.description??key}]),group=r=>params.filter(([q])=>!!q===r).map(([,p])=>p)
      const query={...(group(true).length?{required:group(true)}:{}),...(group(false).length?{optional:group(false)}:{})}
      return {path:'/v1/'+intent,external_path:'/v1/'+intent,method:'GET',description:m.summary+' '+m.limitations[0],intents:[intent],params:{query}}
    }),
    semantics:{supported_intents:pairs.map(p=>p.intent)},
    intent_mapping:Object.fromEntries(pairs.map(({intent,i})=>[intent,{endpoint:'/v1/'+intent,
      input:Object.fromEntries(Object.entries(i.params).filter(([k])=>!['internet_facing','form'].includes(k)&&!k.startsWith('forecast_')).map(([k,p])=>[k,{from:k,how:p.description??k}])),
      output:Object.fromEntries(i.answer.map(f=>[f,{path:'result.'+f}]))}]))}
}
// Plain YAML with quoted strings, so no value can be misread as a number, date or boolean.
export function yaml(value,pad=''){
  const scalar=v=>typeof v==='string'?JSON.stringify(v):String(v)
  const block=(v,p)=>typeof v!=='object'?' '+scalar(v):'\n'+yaml(v,p)
  if(Array.isArray(value))return value.map(v=>typeof v==='object'?pad+'- '+yaml(v,pad+'  ').trimStart():pad+'- '+scalar(v)).join('\n')
  return Object.entries(value).map(([k,v])=>pad+k+':'+block(v,pad+'  ')).join('\n')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [base,out]=process.argv.slice(2)
  mkdirSync(out,{recursive:true})
  for(const slug of Object.keys(bundles))writeFileSync(out+'/'+slug+'.yaml',yaml(manifest(slug,base))+'\n')
}
