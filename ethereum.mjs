import {readText} from './upstream.mjs'
import {run} from './web/core.mjs'
const sources=['https://ethereum-rpc.publicnode.com','https://eth.drpc.org','https://eth.llamarpc.com']
function requireValue(ok,status=502){
  if(!ok)throw Object.assign(new Error('Evidence rejected'),{status})
}
function quantity(s){
  requireValue(typeof s==='string'&&/^0x(0|[1-9a-f][0-9a-f]{0,63})$/i.test(s))
  return BigInt(s)
}
export function ethereum(request=fetch,clock=Date.now){
  let next=0, cached, serial=0
  async function call(url,method,params=[]){
    const id=++serial
    const response=await request(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id,method,params})})
    if(response.status===429)next=clock()+60000
    if(!response.ok)console.warn('RPC error',url,method,response.status)
    requireValue(response.ok,503)
    const data=JSON.parse(await readText(response,524288))
    if(data.error)console.warn('RPC error',url,method,data.error.code)
    requireValue(data.jsonrpc==='2.0'&&data.id===id&&!data.error&&data.result!=null)
    return data.result
  }
  async function header(url,tag){
    const h=await call(url,'eth_getBlockByNumber',[tag,false])
    requireValue(typeof h.hash==='string'&&/^0x[0-9a-f]{64}$/i.test(h.hash))
    const number=Number(quantity(h.number))
    requireValue(Number.isSafeInteger(number)&&(tag==='finalized'||quantity(tag)===BigInt(number)))
    return {number,hash:h.hash.toLowerCase()}
  }
  return async input=>{
    requireValue(input&&Object.keys(input).length===4&&input.chain===1&&typeof input.address==='string'&&
      /^0x[0-9a-f]{40}$/i.test(input.address)&&['balance','tx_count'].includes(input.metric)&&
      (input.block==='finalized'||(Number.isSafeInteger(input.block)&&input.block>=0)),400)
    const address=input.address.toLowerCase(),key=address+'/'+input.block
    if(cached?.key===key&&cached.until>clock())return structuredClone(cached.result)
    requireValue(clock()>=next,429)
    next=clock()+5000
    const available=[]
    async function inspect(url){
      try{
      if(quantity(await call(url,'eth_chainId'))!==1n)throw Object.assign(new Error('Chain mismatch'),{status:409})
      return {url,head:await header(url,'finalized')}
      }catch(error){
        if(error.status===409||error.status===502)throw error
        console.warn('RPC error',url,error.status||error.name)
        return null
      }
    }
    available.push(...(await Promise.all(sources.slice(0,2).map(inspect))).filter(Boolean))
    if(available.length===1){
      const spare=await inspect(sources[2])
      if(spare)available.push(spare)
    }
    requireValue(available.length===2,503)
    const heads=available.map(v=>v.head)
    const selected=available.map(v=>v.url)
    const common=Math.min(...heads.map(h=>h.number))
    const block=input.block==='finalized'?common:input.block
    requireValue(block<=common,409)
    const tag='0x'+block.toString(16)
    const snapshots=await Promise.all(selected.map(async(source,i)=>{
      const h=heads[i].number===block?heads[i]:await header(source,tag)
      const wei=quantity(await call(source,'eth_getBalance',[address,tag])).toString()
      const nonce=Number(quantity(await call(source,'eth_getTransactionCount',[address,tag])))
      requireValue(Number.isSafeInteger(nonce))
      return {source,chain:1,address,block,hash:h.hash,wei,nonce}
    }))
    let answer
    try{answer=run('chain',{first:snapshots[0],second:snapshots[1]})}
    catch{requireValue(false,409)}
    const result={...answer,block_hash:snapshots[0].hash,sources:selected,checked_at:new Date(clock()).toISOString()}
    cached={key,result,until:clock()+30000}
    return structuredClone(result)
  }
}

// Restricted Ethereum subset. Keep the original evidence route unchanged.
export async function ethereumIntent(body,verify){
  requireValue(body && typeof body==='object' &&
    Object.keys(body).every(k=>['address','block','chain','metric'].includes(k)) &&
    Number.isSafeInteger(body.block)&&body.block>=0 &&
    (body.chain===undefined||body.chain==='ethereum') &&
    (body.metric===undefined||['balance','tx_count'].includes(body.metric)),400)
  const data=await verify({...body,chain:1,metric:body.metric??'balance'})
  requireValue(data.chain===1&&data.block===body.block&&data.address===body.address.toLowerCase()&&
    typeof data.balance_gwei==='string'&&/^(0|[1-9]\d*)\.\d{9}$/.test(data.balance_gwei)&&
    Number.isSafeInteger(data.tx_count)&&data.tx_count>=0)
  // Reject if decimal parsing would change even one wei on a JSON round trip.
  const [digits,exp='0']=Number(data.balance_gwei).toString().split('e')
  const [whole,fraction='']=digits.split('.')
  const power=9+Number(exp)-fraction.length
  requireValue(Number.isFinite(Number(data.balance_gwei)) && power>=0 &&
    BigInt(whole+fraction)*10n**BigInt(power)===BigInt(data.balance_gwei.replace('.','')),409)
  return {balance_gwei:JSON.rawJSON(data.balance_gwei),chain:'ethereum',block:String(data.block),
    address:data.address,tx_count:data.tx_count}
}
