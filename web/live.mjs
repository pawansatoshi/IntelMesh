// Panels that contact public sources through the local server, and the recorded network evidence.
import {sources,currencies} from './find.mjs'
const $=q=>document.querySelector(q)
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
const out=(text,href)=>{const a=el('a',text);a.href=/^https:\/\//.test(href)?href:'#';a.target='_blank';a.rel='noopener noreferrer';return a}
const when=t=>{const d=new Date(t);return isNaN(d)?String(t):d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}
const age=t=>{const m=Math.round((Date.now()-new Date(t))/60000);return m<1?'under a minute old':m<120?m+' min old':Math.round(m/60)+' hours old'}
function facts(rows){const d=el('dl','','facts');for(const [k,v] of rows){const b=el('div'),dd=el('dd');dd.append(v);b.append(el('dt',k),dd);d.append(b)}return d}
const ether=g=>{const [a,b='']=g.split('.'),w=(BigInt(a)*10n**9n+BigInt(b.padEnd(9,'0'))).toString().padStart(19,'0');return w.slice(0,-18).replace(/\B(?=(\d{3})+$)/g,',')+('.'+w.slice(-18)).replace(/\.?0+$/,'')}
const panels={
  papers:{url:'/api/papers',view(d){
    const list=el('ol','','found')
    d.dois.forEach((doi,i)=>{const li=el('li');li.append(out(d.paper_titles[i],'https://doi.org/'+doi.split('/').map(encodeURIComponent).join('/')),el('span',doi));list.append(li)})
    return [el('p',d.dois.length+' closest of '+d.total_matches.toLocaleString()+' records'),list,facts([['Retrieved',when(d.retrieved_at)],['Source',out('Crossref response',d.source)],['Not checked','Relevance, peer review or validity']])]
  }},
  temperature:{url:'/api/temperature',view:d=>[el('strong',d.temperature_c+' °C','big'),facts([['Station',d.station],['Observed',when(d.observed_at)+', '+age(d.observed_at)],['Retrieved',when(d.retrieved_at)],['Source',out('NWS station feed',d.source)]])]},
  forecast:{url:'/api/forecast',view:d=>[el('strong',d.temp_min_c.toFixed(1)+' to '+d.temp_max_c.toFixed(1)+' °C','big'),el('p',d.condition+'. Highest hourly chance of rain or snow is '+d.precipitation_probability_pct+'%.'),
    facts([['Covers',d.window_hours+' hours from '+when(d.when)],['Issued',when(d.issued_at)],['Retrieved',when(d.retrieved_at)],['Source',out('NWS forecast',d.source)]])]},
  convert:{url:'/api/convert',view:(d,f)=>[el('strong',d.converted_amount.toLocaleString('en-US',{maximumSignificantDigits:12})+' '+f.to_currency,'big'),
    facts([['From',f.amount+' '+f.from_currency],['Rate date',d.reference_date],['Retrieved',when(d.retrieved_at)],['Source',out('ECB reference rates',d.source)]])]},
  price:{url:'/api/price',view:(d,f)=>[el('strong',d.price_usd.toLocaleString('en-US',{maximumSignificantDigits:12})+' USD','big'),
    facts([['Asset',f.symbol],['Traded',when(d.observed_at)],['Retrieved',when(d.retrieved_at)],['Source',out('Coinbase ticker',d.source)]])]},
  ethereum:{url:'/api/ethereum',post:true,view:d=>[el('strong',ether(d.balance_gwei)+' ETH','big'),el('p','Both nodes returned the same balance, nonce and block hash.','good'),
    facts([['In gwei',d.balance_gwei],['Account nonce',String(d.tx_count)],['Block',out(String(d.block),'https://etherscan.io/block/'+d.block)],['Block hash',d.block_hash],['Nodes',d.sources.map(s=>s.replace('https://','')).join(' and ')],['Checked',when(d.checked_at)]])]}
}
const field=(id,name)=>$('#'+id+' [name='+name+']')
for(const name of ['from_currency','to_currency'])for(const c of currencies)field('convert',name).add(new Option(c,c))
field('convert','to_currency').value='INR'
$('#swap').onclick=()=>{const a=field('convert','from_currency'),b=field('convert','to_currency');[a.value,b.value]=[b.value,a.value];$('#convert .answer').replaceChildren()}
for(const [id,panel] of Object.entries(panels)){
  const form=$('#'+id+' form'),box=$('#'+id+' .answer'),button=form.querySelector('.primary')
  let busy=false,turn=0
  form.noValidate=true
  form.oninput=()=>{turn++;busy=false;button.removeAttribute('aria-disabled');box.replaceChildren()}
  function fail(message,retry=true){
    box.replaceChildren(el('p',message,'bad'))
    if(retry){const b=el('button','Try again');b.type='button';b.onclick=()=>form.requestSubmit(button);box.append(b)}
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    if(busy)return
    const f=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))
    if(id==='papers'&&!f.query)return fail('Enter a topic to search for.',false)
    if(id==='convert'&&!(/^\d{1,9}(\.\d{1,6})?$/.test(f.amount)&&Number(f.amount)>0))return fail('Enter a positive amount with up to six decimals.',false)
    if(id==='ethereum'&&!/^0x[0-9a-f]{40}$/i.test(f.address))return fail('A public address is 0x followed by 40 letters or digits.',false)
    if(id==='ethereum'&&f.block&&!(/^\d+$/.test(f.block)&&Number.isSafeInteger(Number(f.block))))return fail('Enter a whole block number, or leave it empty.',false)
    const mine=++turn;busy=true;button.setAttribute('aria-disabled','true')
    box.replaceChildren(el('p','Asking '+sources.find(s=>s.id===id).from+'…','wait'))
    try{
      const signal=AbortSignal.timeout(25000)
      const r=await(panel.post?fetch(panel.url,{method:'POST',signal,headers:{'content-type':'application/json'},body:JSON.stringify({address:f.address,chain:1,metric:'balance',block:f.block?Number(f.block):'finalized'})}):fetch(panel.url+'?'+new URLSearchParams(f),{signal}))
      const d=await r.json()
      if(mine!==turn)return
      if(!r.ok)fail((d.error||'The source did not answer')+'. No saved or sample value is shown in its place.')
      else box.replaceChildren(...panel.view(d,f))
    }catch{if(mine===turn)fail(navigator.onLine?'The source could not be reached. No saved or sample value is shown in its place.':'You are offline. Reconnect, then try again.')}
    finally{if(mine===turn){busy=false;button.removeAttribute('aria-disabled')}}
  }
}
const nav=$('#livenav')
for(const s of sources){const a=el('a',s.title);a.href='#/live/'+s.id;a.append(el('span',s.from));nav.append(a)}
export function openLive(id,params){
  const current=panels[id]?id:'papers'
  for(const s of sources){
    $('#'+s.id).hidden=s.id!==current
    const a=nav.querySelector('[href="#/live/'+s.id+'"]')
    if(s.id===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
  }
  let given=false
  for(const [k,v] of params)if(/^\w+$/.test(k)){const f=field(current,k);if(f&&(f.tagName!=='SELECT'||[...f.options].some(o=>o.value===v))){f.value=v;given=true}}
  if(given)$('#'+current+' .answer').replaceChildren()
}

let loaded=false
export async function network(){
  if(loaded)return
  loaded=true
  const box=$('#network')
  try{
    const r=await fetch('/evidence.json');if(!r.ok)throw Error()
    const d=await r.json(),day=new Date(d.at).toLocaleDateString(undefined,{dateStyle:'long',timeZone:'UTC'})
    const table=(names,rows)=>{const wrap=el('div','','scroll'),t=el('table'),h=el('tr');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',names[0]+' table');h.append(...names.map(n=>{const x=el('th',n);x.scope='col';return x}));t.append(h)
      for(const row of rows){const tr=el('tr');row.forEach((c,i)=>{const x=el(i?'td':'th');if(!i)x.scope='row';x.append(c);tr.append(x)});t.append(tr)}wrap.append(t);return wrap}
    const a=el('section'),b=el('section')
    a.append(el('h2','Telegraph readiness'),el('p','On '+day+' the official Telegraph MCP server ('+d.mcp+') returned these six published contracts, and IntelMesh’s sample answers matched their fields. No question has been routed to IntelMesh through Telegraph yet.'),
      table(['Contract','Providers listed','Typical response','Slowest 5%'],d.contracts.map(c=>[c.name,String(c.miners),c.p50_ms.toFixed(2)+' ms',c.p95_ms.toFixed(2)+' ms'])),
      el('p','Response times are '+d.contracts[0].n+' local requests per contract with synthetic source data. They exclude internet time.','hint'))
    b.append(el('h2','Prices and rates against a second source'),el('p','Nine readings from 18 and 20 December 2026, compared with Bitstamp for crypto and the Bank of Canada for currencies. A basis point is one hundredth of a percent. Our limit is 100 for crypto and 50 for currencies.'),
      table(['Pair','Difference','Limit used'],d.pairs.map(p=>{const used=p.bps/p.limit*100,text=used<1?'under 1%':Math.round(used)+'%',m=el('meter');m.max=p.limit;m.value=p.bps;m.setAttribute('aria-label',p.key+' limit used');const s=el('span','','share');s.append(m,text);return [p.key+' / USD',p.bps.toFixed(2)+' basis points',s]})))
    const src=el('p');src.append(out('Run that measured this','https://github.com/pawansatoshi/IntelMesh/actions/runs/'+d.run),' ',out('Telegraph discovery run','https://github.com/pawansatoshi/IntelMesh/actions/runs/'+d.mcpRun));src.className='links'
    b.append(src);box.replaceChildren(a,b)
  }catch{loaded=false;box.replaceChildren(el('p','Network evidence did not load. Reopen this page to retry.','bad'))}
}
