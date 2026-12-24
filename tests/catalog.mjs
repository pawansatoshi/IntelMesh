// Public metadata only. No ask, account or paid routes.
for(const name of ['CRYPTO_PRICE_USD','CURRENCY_EXCHANGE_CONVERT']){
  try{
    const r=await fetch('https://devnode.telegraphprotocol.com/engine/v1/intents/'+name,{signal:AbortSignal.timeout(6000),redirect:'error'})
    if(!r.ok)throw Error(String(r.status))
    const body=await r.json()
    console.log('Intent',name,JSON.stringify({...body,miners:undefined,evaluation:body.evaluation?.comparator}).slice(0,5000))
  }catch(e){console.log('Intent unavailable',name,e.message)}
}
