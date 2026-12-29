// Local tests. The official MCP server is real; the Telegraph node and account are local stubs.
// Nothing here reaches the network or is evidence of a live call.
import {after,before,test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {telegraph,paramProblems} from './client.mjs'

const KEY='anjoman_'+'x'.repeat(24)
const home=mkdtempSync(join(tmpdir(),'telegraph-test-'))
let http,url,asks=[],reply
const intent={intent_name:'TEMP_CHECK',class:'deterministic',miner_count:2,description:'Temperature of a place',
  request:{params:[{name:'location',type:'string',required:true},{name:'units',type:'enum',allowed:['c','f']}]},
  response:{fields:[{name:'temperature_c',type:'number'}]}}
const good={result:{result:{temperature_c:4},intent:'TEMP_CHECK',miner_name:'Alpha',miner_id:7,cost_usd:0.01,
  fulfillment:{status:'complete'},payments:[{amount:0.01}],signal_hash:'0xabc'},receipt:{id:'r1'}}
before(async()=>{
  http=createServer(async(req,res)=>{
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
    const path=req.url.split('?')[0]
    if(path==='/engine/v1/intents')return send(200,{intents:[intent]})
    if(path==='/engine/v1/intents/TEMP_CHECK')return send(200,intent)
    if(path.startsWith('/engine/v1/intents/'))return send(404,{error:'unknown'})
    if(path==='/leaderboard/miners')return send(200,{epoch:12,intents:{TEMP_CHECK:[{rank:1,miner_slug:'alpha',score:.9,activation_status:'active'}]}})
    if(path==='/api/epoch')return send(200,{time_until_next_epoch:'10m'})
    if(path==='/api/miners')return send(200,[{id:7,slug:'alpha',name:'Alpha',min_price_usdc:10000,scores:[{intent_id:'TEMP_CHECK',rank:1,score:.9}]},
      {id:8,slug:'costly',name:'Costly',min_price_usdc:900000,scores:[]}])
    if(path==='/engine/v1/miners')return send(200,{miners:[{id:7,slug:'alpha',name:'Alpha'}]})
    if(path.startsWith('/engine/ask')){
      let text='';for await(const c of req)text+=c
      asks.push({path,auth:req.headers.authorization,body:JSON.parse(text)})
      return send(...reply(req))
    }
    send(404,{error:'unknown'})
  })
  await new Promise(r=>http.listen(0,'127.0.0.1',r))
  url=`http://127.0.0.1:${http.address().port}`
})
after(()=>{http.closeAllConnections();http.close();rmSync(home,{recursive:true,force:true})})
async function using(options,run){
  asks=[];reply=()=>[200,good]
  const client=await telegraph({nodeUrl:url,apiUrl:url,...options})
  try{return await run(client)}finally{client.close()}
}
let homes=0
const paid=(more={})=>({paid:true,apiKey:KEY,home:join(home,String(++homes)),...more})
const code=(c,billed)=>e=>e.code===c&&(billed===undefined||e.mayBeBilled===billed)

test('free discovery works without a key',()=>using({},async c=>{
  assert.equal(c.server.version,'2.4.4')
  assert(!c.server.tools.includes('telegraph_deposit'))
  assert.equal((await c.findIntents()).data.count,1)
  assert.equal((await c.findIntents('temperature')).data[0].intent,'TEMP_CHECK')
  const one=await c.intent('temp_check')
  assert.equal(one.data.kind,'deterministic')
  assert.equal(one.meta.tool,'telegraph_intent')
  assert.equal((await c.ranking('TEMP_CHECK')).data.epoch,12)
  assert.equal((await c.miners({intent:'TEMP_CHECK'})).data.miners[0].price_usd,.01)
}))
test('paid calls are off by default and send nothing',()=>using({apiKey:KEY},async c=>{
  await assert.rejects(c.ask({question:'hello'}),code('paid_off'))
  await assert.rejects(c.askMiner({miner:'alpha',intent:'TEMP_CHECK',question:'hello'}),code('paid_off'))
  await assert.rejects(c.account(),code('paid_off'))
  assert.equal(asks.length,0)
}))
test('ask returns the answer with its receipt and sends the budget',()=>using(paid(),async c=>{
  const r=await c.ask({intent:'temp_check',params:{location:'Oslo'},maxBudgetUsd:.02})
  assert.deepEqual(r.answer,{temperature_c:4})
  assert.equal(r.complete,true)
  assert.equal(r.costUsd,.01)
  assert.deepEqual(r.receipt,{id:'r1'})
  assert.equal(asks[0].body.maxBudgetUsd,.02)
  assert.equal(asks[0].auth,`Bearer ${KEY}`)
  assert.equal((await c.ask({intent:'TEMP_CHECK',params:{location:'Oslo'},maxBudgetUsd:.02})).repeated,true)
  assert.equal(asks.length,1)
}))
test('partial and unlabelled answers are not called complete',()=>using(paid(),async c=>{
  reply=()=>[200,{...good,result:{...good.result,fulfillment:{status:'partial'}}}]
  assert.equal((await c.ask({question:'one'})).complete,false)
  reply=()=>[200,{result:{result:'text',cost_usd:.01}}]
  assert.equal((await c.ask({question:'two'})).complete,null)
}))
test('bad input is refused before any paid request',()=>using(paid(),async c=>{
  for(const input of [{},{params:{location:'Oslo'}},{intent:'TEMP_CHECK',params:{}},{intent:'TEMP_CHECK',params:{location:4}},
    {intent:'TEMP_CHECK',params:{location:'Oslo',units:'k'}},{intent:'TEMP_CHECK',params:{location:'Oslo',extra:1}},{question:'x',maxBudgetUsd:1}])
    await assert.rejects(c.ask(input),code('bad_input'))
  await assert.rejects(c.ask({intent:'NOPE',params:{a:1}}),code('tool_error',false))
  await assert.rejects(c.askMiner({miner:'costly',intent:'TEMP_CHECK',question:'x'}),code('over_limit'))
  await assert.rejects(c.askMiner({miner:'absent',intent:'TEMP_CHECK',question:'x'}),code('over_limit'))
  assert.equal(asks.length,0)
}))
test('a named miner within price is called',()=>using(paid(),async c=>{
  assert.equal((await c.askMiner({miner:'alpha',intent:'TEMP_CHECK',params:{location:'Oslo'}})).costUsd,.01)
  assert.equal(asks[0].path,'/engine/ask/alpha')
}))
test('a named miner can be called at one of its endpoints, within price',()=>using(paid(),async c=>{
  assert.deepEqual((await c.askMiner({miner:'alpha',intent:'TEMP_CHECK',endpoint:'/temp',payload:{location:'Oslo'}})).answer,{temperature_c:4})
  assert.equal(asks[0].path,'/engine/ask/7')
  assert.equal(asks[0].body.endpoint,'/temp')
  assert.deepEqual(asks[0].body.payload,{location:'Oslo'})
  await assert.rejects(c.askMiner({miner:'costly',intent:'TEMP_CHECK',endpoint:'/temp'}),code('over_limit'))
  assert.equal(asks.length,1)
}))
test('failures say whether money may have moved, and hide the key',()=>using(paid(),async c=>{
  reply=()=>[402,{message:`empty balance for ${KEY}`}]
  await assert.rejects(c.ask({question:'a'}),e=>code('tool_error',false)(e)&&e.status===402&&!e.message.includes(KEY))
  reply=()=>[500,{message:'boom'}]
  await assert.rejects(c.ask({question:'b'}),code('tool_error',true))
}))
test('the daily limit stops the next ask',()=>using(paid({maxAskUsd:.02,dailyLimitUsd:.02}),async c=>{
  await c.ask({question:'a'})
  await assert.rejects(c.ask({question:'b'}),code('over_limit',false))
  assert.equal(asks.length,1)
}))
test('a stopped server rejects open and later calls',()=>using(paid(),async c=>{
  reply=()=>{c.close();return [200,good]}
  await assert.rejects(c.ask({question:'a'}),code('closed',true))
  await assert.rejects(c.findIntents(),code('closed',false))
}))
test('unsafe settings are refused',async()=>{
  for(const o of [{paid:true},{paid:true,apiKey:KEY},{maxAskUsd:0},{dailyLimitUsd:0},{maxAskUsd:1,dailyLimitUsd:.5}])
    await assert.rejects(telegraph(o),code('bad_input'))
})
test('a missing server fails cleanly',async()=>{
  await assert.rejects(telegraph({entry:'/nonexistent.js'}),code('closed'))
})
test('paramProblems accepts optional omissions',()=>{
  assert.deepEqual(paramProblems({params:[{name:'a',type:'integer'}]},{}),[])
  assert.deepEqual(paramProblems({params:[{name:'a',type:'integer'}]},{a:1.5}),['a must be integer'])
})
