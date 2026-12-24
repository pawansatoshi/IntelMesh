import {readText} from './upstream.mjs'
const symbols=['BTC','ETH','SOL','XRP','BNB']
const ecb='https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'
const day=86400000
function check(ok,status=502){
  if(!ok)throw Object.assign(new Error('Market check failed'),{status})
}
function decimal(s){
  check(typeof s==='string'&&/^\d{1,12}(?:\.\d{1,16})?$/.test(s)&&Number(s)>0)
  return Number(s)
}
export function markets(request=fetch,clock=Date.now){
  const cache=new Map(),pending=new Map(),retry=new Map()
  async function load(url,host,parse){
    const response=await request(url,{signal:AbortSignal.timeout(7000),redirect:'error'})
    if(response.status===429)retry.set(host,clock()+60000)
    check(response.ok,503)
    const text=await readText(response,65535)
    const now=clock()
    const {data,until}=parse(text,now)
    const value={...data,source:url,retrieved_at:new Date(now).toISOString()}
    cache.set(url,{value,until})
    return value
  }
  async function read(url,parse){
    const host=new URL(url).host,hit=cache.get(url)
    if(hit&&hit.until>clock())return hit.value
    check(!(retry.get(host)>clock()),429)
    if(!pending.has(url))pending.set(url,load(url,host,parse).finally(()=>pending.delete(url)))
    return pending.get(url)
  }
  return async (path,q)=>{
    if(path==='/api/price'){
      const symbol=q.get('symbol')?.toUpperCase()
      check(q.size===1&&symbols.includes(symbol),400)
      return {...await read('https://api.exchange.coinbase.com/products/'+symbol+'-USD/ticker',(raw,now)=>{
        const {price,time}=JSON.parse(raw),t=Date.parse(time)
        check(typeof time==='string'&&time.endsWith('Z')&&now>=t&&now-t<120000,503)
        const price_usd=decimal(price)
        check(price_usd>=0.000001&&price_usd<=10000000)
        return {data:{symbol,price_usd,observed_at:time},until:Math.min(t+120000,now+15000)}
      })}
    }
    const from=q.get('from_currency'),to=q.get('to_currency'),s=q.get('amount')??'1'
    check(path==='/api/convert'&&q.size===(q.has("amount")?3:2)&&[from,to].every(v=>v&&/^[A-Z]{3}$/.test(v))&&from!==to&&
      s&&/^\d{1,9}(?:\.\d{1,6})?$/.test(s)&&Number(s)>0,400)
    const {rates,...meta}=await read(ecb,(xml,now)=>{
      const date=xml.match(/<Cube\s+time=['"](\d{4}-\d\d-\d\d)['"]>/)?.[1],t=Date.parse(date)
      check(t<=now&&now-t<5*day&&new Date(t).toISOString().startsWith(date)&&xml.includes('</gesmes:Envelope>'),503)
      const rates=new Map([['EUR',1]])
      for(const [,code,v] of xml.matchAll(/<Cube\s+currency=['"]([A-Z]{3})['"]\s+rate=['"]([^'"]+)['"]\s*\/>/g)){
        check(!rates.has(code))
        rates.set(code,decimal(v))
      }
      check(rates.has('USD'))
      return {data:{rates,reference_date:date},until:Math.min(t+5*day,now+900000)}
    })
    check(rates.has(from)&&rates.has(to),400)
    const rate=rates.get(to)/rates.get(from)
    const converted_amount=Number(s)*rate
    check(converted_amount>=0.01&&converted_amount<=100000000,400)
    return {...meta,from_currency:from,to_currency:to,amount:Number(s),rate,converted_amount}
  }
}
