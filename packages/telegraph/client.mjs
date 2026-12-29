// Client for the official Telegraph MCP server, run as a local child process over stdio.
// Discovery calls are free. Paid calls stay off unless the caller passes paid:true, a key and a home folder.
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'

const FREE_MS=70_000,ASK_MS=125_000,SCHEMA_MS=5*60_000
const NODE_URL='https://devnode.telegraphprotocol.com',API_URL='https://backend.telegraphprotocol.com'

/** code: bad_input | paid_off | over_limit | tool_error | timeout | closed. mayBeBilled: do not resend when true. */
export class TelegraphError extends Error{
  constructor(code,message,{mayBeBilled=false,status}={}){
    super(message)
    Object.assign(this,{name:'TelegraphError',code,mayBeBilled,status})
  }
}
const bad=message=>new TelegraphError('bad_input',message)
const upper=value=>{
  if(typeof value!=='string'||!value.trim())throw bad('An intent name is required')
  return value.trim().toUpperCase()
}

/** Problems with params against the schema from intent(). Empty when they fit. */
export function paramProblems(schema,params){
  const known=new Map(schema.params.map(p=>[p.name,p]))
  const problems=schema.params.filter(p=>p.required&&(params[p.name]===undefined||params[p.name]==='')).map(p=>`${p.name} is required`)
  for(const [name,value] of Object.entries(params)){
    const p=known.get(name)
    if(!p){problems.push(`${name} is not a parameter`);continue}
    if(value===undefined||value==='')continue
    const fits={string:()=>typeof value==='string',number:()=>Number.isFinite(value),integer:()=>Number.isSafeInteger(value),
      boolean:()=>typeof value==='boolean',list:()=>Array.isArray(value)}[p.type]
    if(fits&&!fits())problems.push(`${name} must be ${p.type}`)
    if(Array.isArray(p.allowed)&&p.allowed.length&&!p.allowed.includes(value))problems.push(`${name} must be one of ${p.allowed.join(', ')}`)
  }
  return problems
}

export async function telegraph({paid=false,apiKey,home,maxAskUsd=0.05,dailyLimitUsd=0.5,nodeUrl=NODE_URL,apiUrl=API_URL,entry}={}){
  if(paid&&(!apiKey||!home))throw bad('Paid calls need apiKey and a persistent home folder, which holds the daily count')
  // Zero means unlimited to the official server, so it is never passed on.
  if(!(maxAskUsd>=0.01&&maxAskUsd<=5&&dailyLimitUsd>=maxAskUsd))throw bad('Limits must be positive, with the daily limit at or above the ask limit')
  const temporary=paid?undefined:mkdtempSync(join(tmpdir(),'intelmesh-telegraph-'))
  const folder=paid?home:temporary
  entry??=fileURLToPath(import.meta.resolve('@telegraphprotocol/telegraph-protocol-mcp'))
  // Only these variables reach the child: no wallet key and no unrelated secret can leak in.
  const child=spawn(process.execPath,[entry],{stdio:['pipe','pipe','pipe'],env:{PATH:process.env.PATH??'',HOME:folder,TELEGRAPH_HOME:folder,
    TELEGRAPH_URL:nodeUrl,TELEGRAPH_API_URL:apiUrl,TELEGRAPH_MAX_ASK_USD:String(maxAskUsd),TELEGRAPH_DAILY_LIMIT_USD:String(dailyLimitUsd),
    TELEGRAPH_MAX_BUDGET_USDC:String(Math.round(maxAskUsd*1e6)),...(paid?{TELEGRAPH_API_KEY:apiKey}:{})}})
  const waiting=new Map(),schemas=new Map()
  const clean=text=>apiKey?String(text).replaceAll(apiKey,'[key]'):String(text)
  let id=0,closed=false,stderr=''
  const stop=()=>{
    if(closed)return
    closed=true
    for(const {reject,billable,timer} of waiting.values()){
      clearTimeout(timer)
      reject(new TelegraphError('closed',`Telegraph server stopped. ${clean(stderr).slice(-300)}`.trim(),{mayBeBilled:billable}))
    }
    waiting.clear()
    if(temporary)rmSync(temporary,{recursive:true,force:true})
  }
  child.on('error',stop)
  child.on('close',stop)
  child.stdin.on('error',()=>{})
  child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-2000)})
  createInterface({input:child.stdout}).on('line',line=>{
    let message
    try{message=JSON.parse(line)}catch{return}
    const call=waiting.get(message.id)
    if(!call)return
    waiting.delete(message.id)
    clearTimeout(call.timer)
    if(message.error)call.reject(new TelegraphError('tool_error',clean(message.error.message),{mayBeBilled:call.billable}))
    else call.resolve(message.result)
  })
  const write=message=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n')
  const send=(method,params,ms=FREE_MS,billable=false)=>new Promise((resolve,reject)=>{
    if(closed)return reject(new TelegraphError('closed','Telegraph server is not running'))
    const key=++id
    const timer=setTimeout(()=>{
      waiting.delete(key)
      reject(new TelegraphError('timeout',`No reply within ${ms/1000} seconds`,{mayBeBilled:billable}))
    },ms)
    waiting.set(key,{resolve,reject,billable,timer})
    write({id:key,method,params})
  })
  async function call(name,args,{billable=false}={}){
    const at=new Date().toISOString(),start=performance.now()
    const result=await send('tools/call',{name,arguments:args},billable?ASK_MS:FREE_MS,billable)
    const text=clean(result.content?.[0]?.text??'')
    if(result.isError){
      // The account answers 4xx before charging. No status, or 5xx, may follow a charge.
      const status=Number(text.match(/^(\d{3}) from /)?.[1])||undefined
      const refused=status<500||/Nothing was (asked|sent)|Unknown intent/.test(text)
      throw new TelegraphError(/daily limit/.test(text)?'over_limit':'tool_error',text.slice(0,1000),{status,mayBeBilled:billable&&!refused})
    }
    let data
    try{data=JSON.parse(text)}catch{data=text}
    return {data,meta:{tool:name,request:args,at,latencyMs:Math.round(performance.now()-start),server:version,node:nodeUrl}}
  }
  async function schema(name){
    const hit=schemas.get(name)
    if(hit&&Date.now()-hit.at<SCHEMA_MS)return hit.value
    const {data:value}=await call('telegraph_intent',{intent:name})
    schemas.set(name,{value,at:Date.now()})
    return value
  }
  function needPaid(){
    if(!paid)throw new TelegraphError('paid_off','Paid Telegraph calls are off')
  }
  // Params that do not fit are answered by a general model and still billed, so they are checked first for free.
  async function body({question,intent,params}){
    if(question!==undefined&&(typeof question!=='string'||!question.trim()))throw bad('question must be text')
    if(params&&!intent)throw bad('params need an intent')
    if(!question&&!params)throw bad('Give a question, or an intent with params')
    if(params){
      const problems=paramProblems(await schema(upper(intent)),params)
      if(problems.length)throw bad(problems.join('. '))
    }
    return {...(question?{question}:{}),...(intent?{intent:upper(intent)}:{}),...(params?{params}:{})}
  }
  const result=({data,meta})=>({
    answer:data.answer,complete:data.fulfillment?.status===undefined?null:data.fulfillment.status==='complete',
    miner:data.miner??null,intent:data.intent??null,costUsd:data.cost_usd??null,signalHash:data.signal_hash??null,
    receipt:data.receipt??null,payments:data.payments??[],fulfillment:data.fulfillment??null,fieldStatus:data.field_status??null,
    warnings:data.warnings??null,repeated:!!data.repeated,meta})

  let version,protocol,tools
  try{
    const init=await send('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'intelmesh',version:'0.1.0'}},30_000)
    version=init.serverInfo.version
    protocol=init.protocolVersion
    write({method:'notifications/initialized'})
    tools=(await send('tools/list',{},30_000)).tools.map(t=>t.name)
  }catch(error){child.kill();stop();throw error}

  return {
    server:{version,protocol,tools,node:nodeUrl},
    /** Free. Without search: {count, intents:["NAME (n miners)"]}. With search: matching rows. */
    findIntents:(search,limit)=>call('telegraph_find_intents',{...(search?{search}:{}),...(limit?{limit}:{})}),
    /** Free. Kind, params, answer_fields and top_ranked miners of one intent. */
    intent:name=>call('telegraph_intent',{intent:upper(name)}),
    /** Free. Miners of an intent with rank, score, price and endpoints. */
    miners:({intent,search,limit}={})=>call('telegraph_find_miners',{...(intent?{intent:upper(intent)}:{}),...(search?{search}:{}),...(limit?{limit}:{})}),
    /** Free. The latest completed epoch. */
    ranking:(intent,limit)=>call('telegraph_ranking',{...(intent?{intent:upper(intent)}:{}),...(limit?{limit}:{})}),
    /** Free. Balance, limits and recent asks. Needs the key. */
    async account(){needPaid();return call('telegraph_account',{})},
    /** Paid. The network routes to ranked miners. */
    async ask({maxBudgetUsd=maxAskUsd,...input}){
      needPaid()
      if(!(maxBudgetUsd>=0.01&&maxBudgetUsd<=maxAskUsd))throw bad(`maxBudgetUsd must be from 0.01 to ${maxAskUsd}`)
      return result(await call('telegraph_ask',{...await body(input),max_budget_usd:maxBudgetUsd},{billable:true}))
    },
    /** Paid. One named miner. That call has no network-side cap, so its listed price is checked first. */
    async askMiner({miner,endpoint,payload={},...input}){
      needPaid()
      if(typeof miner!=='string'||!miner)throw bad('miner must be a slug')
      if(!input.intent)throw bad('intent is required to look up the miner price')
      // An endpoint is called as it is: the intent is then only used to look up the price.
      const request=endpoint?{endpoint,method:'GET',payload}:await body(input)
      const {data}=await call('telegraph_find_miners',{intent:upper(input.intent),limit:100})
      const price=data.miners.find(m=>m.slug===miner)?.price_usd
      if(!(price<=maxAskUsd))throw new TelegraphError('over_limit',price===undefined?'Miner or price not listed for this intent':`Miner price ${price} is above ${maxAskUsd}`)
      return result(await call('telegraph_ask_miner',{miner,...request},{billable:true}))
    },
    close(){child.kill();stop()}
  }
}
