import assert from 'node:assert/strict'
import {ethereum} from '../ethereum.mjs'
import {server} from '../server.mjs'
import {once} from 'node:events'
const input={chain:1,address:'0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',metric:'balance',block:'finalized'}
let count=0,now=1000
function mock(fault){
  return ethereum(async(url,options)=>{
    count++
    const {id,method,params}=JSON.parse(options.body)
    const second=!url.includes('publicnode')
    if(fault==="offline" && url.includes("drpc"))throw new TypeError("offline")
    const bad=second?fault:''
    const number=params[0]==='finalized'?(second?'0xa':'0xb'):params[0]
    if(method==='eth_getBalance'||method==='eth_getTransactionCount')assert.equal(params[1],'0xa')
    const result={
      eth_chainId:bad==='chain'?'0x2':'0x1',
      eth_getBlockByNumber:{number,hash:'0x'+(bad==='hash'?'b':'a').repeat(64)},
      eth_getBalance:bad==='value'?'0x2':'0x1',
      eth_getTransactionCount:bad==='nonce'?'0x1':'0x0'
    }[method]
    return Response.json({jsonrpc:'2.0',id:bad==='id'?0:id,result},{status:bad==='limit'?429:200})
  },()=>now)
}
const test=mock()
await assert.rejects(test({...input,address:'invalid'}))
assert.equal(count,0)
const result=await test(input)
assert.equal(result.block,10)
assert.equal(result.balance_gwei,'0.000000001')
const before=count
assert.deepEqual(await test(input),result)
assert.equal(before,count)
await assert.rejects(test({...input,block:10}),{status:429})
now+=31000
assert.equal((await test({...input,block:10})).block,10)
await assert.rejects(mock()({...input,block:11}),{status:409})
for(const f of ['chain','hash','value','nonce','id','limit'])await assert.rejects(mock(f)(input))
assert.deepEqual((await mock("offline")(input)).sources,["https://ethereum-rpc.publicnode.com","https://eth.llamarpc.com"])
const live=process.env.PUBLIC_ETH==='yes'
const s=server(undefined,live?undefined:mock()).listen(0,'127.0.0.1')
await once(s,'listening')
try{
 const r=await fetch('http://127.0.0.1:'+s.address().port+'/api/ethereum',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)})
 const data=await r.json()
 console.log(live?'RPC live':'Synthetic',JSON.stringify(data))
 assert.equal(r.status,200)
 assert.equal(data.address,input.address.toLowerCase())
 assert.equal(data.sources.length,2)
}finally{s.close()}
