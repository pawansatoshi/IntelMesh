// Fixed, free metadata requests only. No arbitrary methods or caller credentials.
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
const home=mkdtempSync(join(tmpdir(),'intelmesh-mcp-'))
const url='https://devnode.telegraphprotocol.com'
const child=spawn(process.execPath,[process.argv[2]],{env:{HOME:home,TELEGRAPH_HOME:home,TELEGRAPH_URL:url,
  TELEGRAPH_MAX_ASK_USD:'0',TELEGRAPH_DAILY_LIMIT_USD:'0',TELEGRAPH_ALLOW_AGENT_DEPOSIT:'0'},stdio:['pipe','pipe','inherit']})
const stream=createInterface({input:child.stdout})[Symbol.asyncIterator]()
let id=0
function write(obj){child.stdin.write(JSON.stringify({jsonrpc:'2.0',...obj})+'\n')}
async function send(method,params){
  const timer=setTimeout(()=>child.kill(),45000)
  try{
    write({id:++id,method,params})
    for(;;){
      const line=await stream.next()
      assert(!line.done,'MCP closed before response')
      const rpc=JSON.parse(line.value)
      if(rpc.id===undefined)continue
      assert.equal(rpc.id,id)
      assert(!rpc.error&&rpc.result&&!rpc.result.isError,JSON.stringify(rpc.error||rpc.result?.content)?.slice(0,200))
      return rpc.result
    }
  }finally{clearTimeout(timer)}
}
try{
  const clientInfo={name:'intelmesh-discovery',version:'1.0.0'}
  const init=await send('initialize',{protocolVersion:'2025-06-18',clientInfo,capabilities:{}})
  assert.equal(init.serverInfo.version,'2.4.2')
  write({method:'notifications/initialized'})
  const listed=await send('tools/list',{})
  assert(listed.tools.some(t=>t.name==='telegraph_intent'))
  const report={clientInfo,url,version:init.serverInfo.version,protocol:init.protocolVersion,at:new Date().toISOString(),results:[]}
  for(const intent of ['WEATHER_CHECK_TEMPERATURE','ONCHAIN_METRIC_VERIFY_GENERAL','CRYPTO_PRICE_USD','CURRENCY_EXCHANGE_CONVERT','ACADEMIC_SEARCH_GENERAL','WEATHER_FORECAST_GENERAL']){
    const params={name:'telegraph_intent',arguments:{intent}}
    const result=await send('tools/call',params)
    const data=JSON.parse(result.content[0].text)
    assert.equal(data.intent,intent)
    const entry={params,kind:data.kind,miners:data.miners,input:data.params.map(p=>[p.name,p.type,!!p.required]),output:data.answer_fields.map(f=>[f.name,f.type])}
    console.log('DISCOVERY',JSON.stringify(entry))
    report.results.push(entry)
  }
  writeFileSync('discovery.json',JSON.stringify(report,null,2))
}finally{child.kill();rmSync(home,{recursive:true,force:true})}
