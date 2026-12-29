import {agree,expect,invalid,median,missing} from './kernel.mjs'
const day=86400000,hour=3600000
const positive=v=>expect(Number.isFinite(+v)&&+v>0&&+v,'Rate is not a positive number')

// Every reader returns {date, rates}, where rates maps a currency to units per one US dollar.
const readers={
  'European Central Bank':async s=>{
    const xml=await s.get('European Central Bank','https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml',
      {parse:t=>t,limit:65535,ttl:900000,stale:day,timeout:6000,license:'ECB reuse policy, source attribution',accept:'application/xml'})
    const date=expect(xml.match(/time=['"](\d{4}-\d\d-\d\d)['"]/)?.[1]),euro=new Map([['EUR',1]])
    for(const [,code,rate] of xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g))euro.set(code,positive(rate))
    const usd=expect(euro.get('USD'))
    return {date,rates:new Map([...euro].map(([c,r])=>[c,r/usd]))}
  },
  'Bank of Canada':async s=>{
    const data=await s.get('Bank of Canada','https://www.bankofcanada.ca/valet/observations/group/FX_RATES_DAILY/json?recent=3',
      {ttl:900000,stale:day,timeout:6000,license:'Bank of Canada terms, source attribution'})
    const row=expect(data.observations?.filter(o=>o.FXUSDCAD?.v).sort((a,b)=>b.d.localeCompare(a.d))[0],'No US dollar rate'),usd=positive(row.FXUSDCAD?.v),rates=new Map([['CAD',usd],['USD',1]])
    for(const [key,cell] of Object.entries(row)){
      const code=key.match(/^FX([A-Z]{3})CAD$/)?.[1]
      if(code&&code!=='USD'&&cell?.v)rates.set(code,usd/positive(cell.v))
    }
    return {date:row.d,rates}
  },
  'Norges Bank':async s=>{
    const csv=await s.get('Norges Bank','https://data.norges-bank.no/api/data/EXR/B..NOK.SP?format=csv&locale=en&lastNObservations=1',
      {parse:t=>t,ttl:900000,stale:day,timeout:6000,license:'NLOD 2.0',accept:'text/csv'})
    const lines=csv.trim().split(/\r?\n/).map(l=>l.replace(/^\uFEFF/,'').split(';').map(v=>v.replace(/^"|"$/g,'')))
    const at=name=>{const i=lines[0].indexOf(name);expect(i>=0,'Missing column');return i}
    const [base,mult,time,value]=['BASE_CUR','UNIT_MULT','TIME_PERIOD','OBS_VALUE'].map(at)
    const rows=lines.slice(1).filter(l=>+l[value]>0),date=expect(rows.find(l=>l[base]==='USD')?.[time])
    // Discontinued currencies stay in the feed with old dates, so keep the dollar's date only.
    const nok=new Map([['NOK',1],...rows.filter(l=>l[time]===date).map(l=>[l[base],positive(l[value])/10**+l[mult]])])
    const usd=expect(nok.get('USD'))
    return {date,rates:new Map([...nok].map(([c,r])=>[c,usd/r]))}
  }
}
// The National Bank of Poland lists over 100 more currencies, some once a week. It is asked only when no bank above has the pair.
const NBP='National Bank of Poland'
async function wide(s,from,to){
  const read=table=>s.get(NBP,'https://api.nbp.pl/api/exchangerates/tables/'+table+'/?format=json',{ttl:hour,stale:2*day,timeout:6000,license:'National Bank of Poland, source attribution'})
  const tables=(await Promise.all(['A','B'].map(read))).map(t=>expect(t?.[0]?.rates&&t[0])),zloty=new Map([['PLN',{mid:1}]])
  for(const t of tables)for(const r of t.rates)zloty.set(r.code,{mid:positive(r.mid),date:t.effectiveDate})
  const a=zloty.get(from),b=zloty.get(to)
  if(!a||!b)return null
  const date=[a.date,b.date].filter(Boolean).sort()[0]
  expect(s.now()-Date.parse(date)<10*day,'Reference rate is out of date')
  return {rate:a.mid/b.mid,reference_date:date,verification:{status:'single_source',method:'cross rate from one central bank table',checks:[{source:NBP,value:a.mid/b.mid,reference_date:date,agrees:true}]}}
}
// Codes that ISO 4217 reserves for tests and for "no currency", and codes it never assigned, have no rate anywhere.
const assigned=new Set(Intl.supportedValuesOf('currency').filter(c=>!['XXX','XTS'].includes(c)))
async function quote(s,from,to){
  const unknown=[from,to].find(c=>!assigned.has(c))
  if(unknown)throw missing(unknown+' is not a currency that any central bank here publishes')
  const {answers,failures}=await s.consult(Object.keys(readers).map(source=>({source,read:async()=>{
    const {date,rates}=await readers[source](s),age=s.now()-Date.parse(date)
    expect(age>=-day&&age<6*day,'Reference rate is out of date')
    return rates.has(from)&&rates.has(to)?{date,rate:rates.get(to)/rates.get(from)}:null
  }})))
  const readings=answers.map(a=>({source:a.source,date:a.value.date,value:a.value.rate}))
  if(!readings.length){
    const found=await wide(s,from,to)
    if(found)return found
    throw failures.length?failures[0].error:missing('No central bank source publishes this currency pair')
  }
  const newest=readings.map(r=>r.date).sort().at(-1)
  const fresh=readings.filter(r=>r.date===newest),stale=readings.filter(r=>r.date!==newest)
  const rate=median(fresh.map(r=>r.value))
  const {verification}=agree(fresh,0.005)
  verification.checks.forEach((c,i)=>{c.reference_date=fresh[i].date})
  for(const r of stale){
    const diff=Math.abs(r.value-rate)/rate
    verification.checks.push({source:r.source,value:r.value,reference_date:r.date,difference_pct:+(100*diff).toFixed(3),agrees:diff<=0.005,older_date:true})
  }
  verification.method='median of the newest central bank reference rates'
  return {rate,reference_date:newest,verification}
}
// Units of a currency per US dollar, for other miners that convert prices.
export const dollarRate=(s,code)=>quote(s,'USD',code)
const currency={type:'string',pattern:/^[A-Za-z]{3}$/,description:'ISO 4217 code, for example EUR'}
const clean=v=>+v.toPrecision(10)
export const fx={
  slug:'fx',name:'Central bank exchange rates',
  summary:'Exchange rates and conversions checked across up to three central banks.',
  missions:['stablecoin','institutional-markets','commodities','personal-agent','business-commerce'],
  sources:[{name:'European Central Bank',terms:'https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html'},
    {name:'Bank of Canada',terms:'https://www.bankofcanada.ca/terms/'},{name:'Norges Bank',terms:'https://data.norge.no/nlod/en/2.0'},{name:NBP,terms:'https://api.nbp.pl/en.html'}],
  limitations:['Daily reference rates, not tradable live quotes. Check reference_date.','Weekends and holidays return the last published rate.'],
  intents:{
    ...Object.fromEntries(['EUR','CAD','SEK'].map(c=>['FX_NOW_'+c,{
      params:{currency:{...currency,required:false,default:c,description:'Quote currency per US dollar. Defaults to '+c+'.'}},answer:['rate'],example:{currency:c}}])),
    CURRENCY_EXCHANGE_CONVERT:{params:{from_currency:{...currency,required:true},to_currency:{...currency,required:true},
      amount:{type:'number',min:0,max:1e12,default:1,description:'Amount to convert. Defaults to 1.'}},answer:['converted_amount'],example:{from_currency:'USD',to_currency:'INR',amount:250}}
  },
  async run(s,q,intent){
    if(intent==='CURRENCY_EXCHANGE_CONVERT'){
      const from=q.from_currency.toUpperCase(),to=q.to_currency.toUpperCase()
      if(from===to&&assigned.has(from)){
        return {result:{converted_amount:clean(q.amount),rate:1,from_currency:from,to_currency:to,amount:q.amount,reference_date:new Date(s.now()).toISOString().slice(0,10)},
          verification:{status:'single_source',method:'same currency, so the amount is unchanged',checks:[]}}
      }
      const {rate,reference_date,verification}=await quote(s,from,to)
      return {result:{converted_amount:clean(q.amount*rate),rate:clean(rate),from_currency:from,to_currency:to,amount:q.amount,reference_date},verification}
    }
    const code=q.currency.toUpperCase()
    if(code==='USD')throw invalid('Choose a currency other than USD')
    const {rate,reference_date,verification}=await quote(s,'USD',code)
    return {result:{rate:clean(rate),unit:code+' per USD',currency:code,reference_date},verification}
  }
}
