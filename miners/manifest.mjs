// Builds the public Telegraph miner files. Usage: node miners/manifest.mjs <https base URL> <output folder>
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {miners,held} from './index.mjs'
import {portalErrors} from './portal.mjs'
export {held}
// Telegraph checks every question type of a new miner and refuses all of them if one fails, so a long first list is a gamble.
// The first file holds only types with one exact, official answer. Once it is active, an update with the second file adds the rest:
// updates to an active miner go live at once. Both files share one slug, because they describe the same miner at two times.
const exact=['CVE_LOOKUP_CVSS','VULNERABILITY_TRIAGE_GENERAL','MACRO_ECONOMIC_INDICATOR_GENERAL','WEATHER_CHECK_TEMPERATURE','FX_NOW_EUR','FX_NOW_CAD','FX_NOW_SEK','CURRENCY_EXCHANGE_CONVERT']
// Added after the second file was published. Each has a file of its own in docs/registration/single.
export const later=['certificate']
const every=miners.filter(m=>!Object.hasOwn(held,m.slug)&&!later.includes(m.slug)).flatMap(m=>Object.keys(m.intents))
const about='Answers from official and openly available records, checked against a second source where one exists, with every source listed.'
export const bundles={
  'intelmesh-first':['intelmesh','IntelMesh',about,exact],
  'intelmesh-all':['intelmesh','IntelMesh',about,[...exact,...every.filter(i=>!exact.includes(i))]]
}
// The type of each answer field. A field is null when the source has no value for it.
const types={
  boolean:['certificate_valid','active','valid','disrupted','has_record'],array:['references','paper_titles','dois'],
  number:['cvss_score','cvss_base_score','rate_pct','temperature_c','rate','converted_amount','total_matches','temp_max_c','temp_min_c','precipitation_probability_pct','risk_score','peak_gust_kmh','precipitation_mm','lmp_usd_per_mwh','hashprice_sats_per_ph_day','block_height','hashrate_eh_s','total_supply','balance','delay_minutes']
}
const typeOf=field=>Object.keys(types).find(t=>types[t].includes(field))??'string'
// The portal wants one schema for all requests and one for all replies, although each question type has its own.
// Nothing is marked required there, because no input is shared by every question type. Each endpoint lists its own required inputs.
function schemas(pairs){
  const inputs={},answers={}
  for(const {intent,i} of pairs){
    for(const [k,p] of Object.entries(i.params)){const x=inputs[k]??={type:p.type,uses:new Map()},d=p.description??k;x.uses.set(d,[...(x.uses.get(d)??[]),intent])}
    for(const f of i.answer)(answers[f]??=[]).push(intent)
  }
  const text=(description,intents)=>description.replace(/\.?$/,'. ')+'Used by '+intents.join(', ')+'.'
  return {
    input_schema:{type:'object',properties:Object.fromEntries(Object.entries(inputs).map(([k,x])=>[k,{type:x.type,description:[...x.uses].map(([d,intents])=>text(d,intents)).join(' ')}]))},
    output_schema:{type:'object',properties:{
      miner:{type:'string',description:'The service that answered.'},intent:{type:'string',description:'The question type answered.'},version:{type:'string',description:'Version of the service.'},
      result:{type:'object',description:'The answer. Each question type fills its own fields.',properties:Object.fromEntries(Object.entries(answers).map(([f,intents])=>{
        const type=typeOf(f);return [f,{type:[type,'null'],description:'Returned by '+intents.join(', ')+'.',...(type==='array'?{items:{type:'string'}}:{})}]}))},
      verification:{type:'object',description:'Whether a second source agreed, and how that was checked.'},
      provenance:{type:'array',description:'Every source read, with its address, license, time and SHA-256.',items:{type:'object'}},
      limitations:{type:'array',description:'What the answer does not cover.',items:{type:'string'}},
      served_at:{type:'string',description:'Time of the answer, ISO 8601.'},ms:{type:'integer',description:'Milliseconds taken.'}
    }}
  }
}
export function manifest(file,base){
  if(!/^https:\/\/[a-z0-9.-]+$/.test(base))throw new Error('Give an https base URL without a path')
  const [slug,name,description,intents]=bundles[file],pairs=intents.map(intent=>{const m=miners.find(x=>Object.hasOwn(x.intents,intent));return {m,intent,i:m.intents[intent]}})
  return {version:'1',kind:'miner',slug,protocol:'generic',name,description,base_url:base,docs:{repository:'https://github.com/pawansatoshi/IntelMesh'},auth:{type:'none'},rate_limit_per_sec:5,circuit_threshold:5,circuit_cooldown_seconds:30,
    errors:{message_path:'error.message',code_path:'error.code'},
    endpoints:pairs.map(({m,intent,i})=>{
      const params=Object.entries(i.params).map(([key,p])=>[p.required,{name:key,type:p.type,intents:['*'],description:p.description??key}]),group=r=>params.filter(([q])=>!!q===r).map(([,p])=>p)
      const query={...(group(true).length?{required:group(true)}:{}),...(group(false).length?{optional:group(false)}:{})}
      return {path:'/v1/'+intent,external_path:'/v1/'+intent,method:'GET',description:m.summary+' '+(m.registered??m.limitations[0]),intents:[intent],params:{query}}
    }),
    ...schemas(pairs),
    semantics:{supported_intents:pairs.map(p=>p.intent)},
    intent_mapping:Object.fromEntries(pairs.map(({intent,i})=>[intent,{endpoint:'/v1/'+intent,
      input:Object.fromEntries(Object.entries(i.params).filter(([k])=>!['internet_facing','form','expected'].includes(k)&&!k.startsWith('forecast_')).map(([k,p])=>[k,{from:k,how:p.description??k}])),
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
  for(const file of Object.keys(bundles)){
    const text=yaml(manifest(file,base))+'\n',errors=portalErrors(text)
    if(errors.length)throw new Error(file+': '+errors.join('; '))
    writeFileSync(out+'/'+file+'.yaml',text)
  }
}
