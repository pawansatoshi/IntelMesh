import {catalog,run} from './core.mjs'
const $=q=>document.querySelector(q)
let active=catalog[0], edited=false,record
const el=(tag,v)=>{const e=document.createElement(tag);e.textContent=v;return e}
const label=k=>({rmse:'RMSE',sd:'Standard deviation',mae:'MAE'}[k]||k[0].toUpperCase()+k.slice(1).replaceAll('_',' '))
function menu(){
  const nav=$('nav'),mobile=$('#mobile');mobile.replaceChildren()
  nav.replaceChildren()
  for(const group of new Set(catalog.map(p=>p.group))){
    const items=catalog.filter(p=>p.group===group&&(p.title+' '+group).toLowerCase().includes($('#search').value.trim().toLowerCase()))
    if(items.length)nav.append(el('small',group))
    for(const item of items){
      const b=el('button',item.title)
      mobile.add(new Option(item.title,item.id,false,item===active))
      b.setAttribute('aria-current',item===active)
      b.onclick=()=>{active=item;select();$('nav [aria-current=true]').scrollIntoView({block:'nearest',inline:'nearest'});$('nav [aria-current=true]').focus({preventScroll:true})}
      nav.append(b)
    }
  }
  if(!mobile.length)mobile.add(new Option('No matching tools',''))
  else if(![...mobile.options].some(o=>o.value===active.id))mobile.add(new Option('Choose a match','',true,true),0)
  if(!nav.children.length)nav.append(el('p','No matching tools.'))
}
function select(){
  menu()
  $('#group').textContent=active.group
  $('.layout h2').textContent=active.title
  $('#method').textContent=active.method
  $('#fields').replaceChildren()
  for(const [k,v] of Object.entries(active.sample)){
    const array=Array.isArray(v),obj=!array&&typeof v==='object'
    const l=el('label',label(k)+(array?' · comma separated':obj?' · JSON':''))
    const f=el(obj?'textarea':'input','')
    if(obj)f.rows=9
    f.name=k;f.value=obj?JSON.stringify(v,null,2):array?v.join(', '):v
    l.append(f);$('#fields').append(l)
  }
  edited=false;calculate()
}
function invalidate(){
  record=null;$('#result').hidden=true;$('[role=alert]').textContent=''
  $('#status').textContent=edited?'Edited input':'Synthetic example'
}
function calculate(){
  invalidate()
  try{
    const input={}
    for(const f of $('#fields').querySelectorAll('input,textarea')){
      const v=active.sample[f.name],s=f.value.trim()
      if(!s||s.length>16384)throw Error('Enter a bounded value for '+f.name+'.')
      input[f.name]=Array.isArray(v)?s.split(',').map(x=>{if(!x.trim())throw Error('Remove empty entries.');return typeof v[0]==='number'?Number(x):x.trim()}):typeof v==='object'?JSON.parse(s):typeof v==='number'?Number(s):s
    }
    const output=run(active.id,input)
    record={tool:active.id,version:1,source:$('#status').textContent,method:active.method,input,output,computedAt:new Date().toISOString()}
    $('#result pre').textContent=JSON.stringify(record,null,2)
    $('#numbers').replaceChildren()
    for(const [k,v] of Object.entries(output)){
      const box=el('div','')
      box.append(el('span',label(k)),typeof v==='number'?String(+v.toPrecision(8)):typeof v==='object'?JSON.stringify(v):String(v))
      $('#numbers').append(box)
    }
    $('#result').hidden=false;$('#plot').hidden=active.id!=='trend';paint()
  }catch(e){$('[role=alert]').textContent=e instanceof SyntaxError?'Check JSON syntax.':e.message}
}
function paint(){
  const dark=document.body.classList.contains('dark')
  function context(id){
    const c=$(id),w=c.clientWidth,h=c.clientHeight
    c.width=w*2;c.height=h*2
    const g=c.getContext('2d');g.scale(2,2);return [g,w,h]
  }
  const [g,w,h]=context('#mesh')
  for(let j=0;j<64;j++){
    g.beginPath()
    for(let i=0;i<=300;i++){
      const u=i/300,v=j/63
      g.lineTo(w*u,h*(.50+.30*Math.sin(u*6.6+v*2.8)*Math.sin(Math.PI*u)+.33*(v-.5)))
    }
    const grad=g.createLinearGradient(0,0,w,0)
    grad.addColorStop(0,'transparent');grad.addColorStop(.42,dark?'#86abff99':'#2257dd88');grad.addColorStop(.78,'#4473f388');grad.addColorStop(1,'transparent')
    g.strokeStyle=grad;g.lineWidth=.85;g.stroke()
  }
  if(!record||active.id!=='trend')return
  const [p,W,H]=context('#plot'),{x,y}=record.input,{slope,intercept}=record.output
  const lo=Math.min(...x),hi=Math.max(...x),ys=[...y,slope*lo+intercept,slope*hi+intercept],min=Math.min(...ys),max=Math.max(...ys)
  const X=n=>52+(W-62)*(n-lo)/(hi-lo),Y=n=>max===min?H/2:H-24-(H-36)*(n-min)/(max-min)
  p.strokeStyle=dark?'#414758':'#e4e7ef'
  for(let i=0;i<=4;i++){p.beginPath();p.moveTo(0,12+i*(H-36)/4);p.lineTo(W,12+i*(H-36)/4);p.stroke()}
  p.fillStyle=dark?'#c3cfe6':'#52617a';p.fillText(String(+max.toPrecision(4)),1,14);if(max!==min)p.fillText(String(+min.toPrecision(4)),1,H-24);p.fillText('x = '+lo,2,H-4);p.textAlign='right';p.fillText('x = '+hi,W-2,H-4)
  p.strokeStyle=dark?'#95b4ff':'#315ee8';p.lineWidth=2;p.beginPath();p.moveTo(X(lo),Y(slope*lo+intercept));p.lineTo(X(hi),Y(slope*hi+intercept));p.stroke()
  x.forEach((v,i)=>{p.beginPath();p.arc(X(v),Y(y[i]),4,0,Math.PI*2);p.fill()})
}
$('#search').oninput=menu
$('#reset').onclick=select
$('form').oninput=()=>{edited=true;invalidate()}
$('form').onsubmit=e=>{e.preventDefault();calculate()}
$('#theme').onclick=()=>{$('#theme').textContent=document.body.classList.toggle('dark')?'Light mode':'Dark mode';paint()}
$('#save').onclick=()=>{
  if(!record)return
  const a=el('a','');a.download='IntelMesh-'+active.id+'.json';a.href=URL.createObjectURL(new Blob([$('#result pre').textContent],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
window.onresize=paint
select()
import {matches} from './evaluate.mjs'
$('#mobile').onchange=e=>{
  const chosen=catalog.find(t=>t.id===e.target.value)
  if(chosen){active=chosen;select()}
}
function tab(review){
  $("#quotes").hidden=true;$("#markets").setAttribute("aria-pressed",false)
  $("#ethereum").hidden=true;$("#eth").setAttribute("aria-pressed",false)
  $("#station").hidden=true;$("#weather").setAttribute("aria-pressed",false)
  $('.layout').hidden=review
  $('#review').hidden=!review
  $('#studio').setAttribute('aria-pressed',!review)
  $('#checks').setAttribute('aria-pressed',review)
  paint()
}
$('#studio').onclick=()=>tab(false)
$('#checks').onclick=async()=>{
  tab(true)
  if($('#case').length)return
  $('#count').textContent='Checking fixtures…'
  try{
    const response=await fetch('./references.jsonl')
    if(!response.ok)throw Error()
    const cases=(await response.text()).trim().split('\n').map(line=>{
      const row=JSON.parse(line),actual=run(row.tool,row.input)
      return {...row,actual,pass:matches(row.expected,actual,'numeric')}
    })
    $('#count').textContent=cases.filter(row=>row.pass).length+' of '+cases.length+' passed · tolerance 10⁻⁹ × max(1, |reference|)'
    $('#coverage').replaceChildren()
    for(const item of catalog){
      const batch=cases.filter(c=>c.tool===item.id)
      if(batch.length)$('#coverage').append(el('div',item.title+' · '+batch.filter(c=>c.pass).length+' / '+batch.length))
    }
    $('#case').replaceChildren(...cases.map((c,i)=>new Option(c.id+(c.pass?' · Pass':' · Fail'),i)))
    $('#case').onchange=()=>{$('#detail').textContent=JSON.stringify(cases[$('#case').value],null,2)}
    $('#case').onchange()
  }catch{$('#count').textContent='References unavailable. Select Reference checks to retry.'}
}
const city=$('#city'),reading=$('#reading'),read=$('#read')
$('#weather').onclick=()=>{
  $("#quotes").hidden=true;$("#markets").setAttribute("aria-pressed",false)
  $("#ethereum").hidden=true
  $('.layout').hidden=$('#review').hidden=true
  $('#station').hidden=false
  for(const b of document.querySelectorAll('.tabs button'))b.setAttribute('aria-pressed',b.id==='weather')
  paint()
}
city.onchange=()=>reading.replaceChildren()
read.onclick=async()=>{
  read.disabled=city.disabled=true
  reading.textContent='Checking station…'
  try{
    const r=await fetch('/api/temperature?location='+encodeURIComponent(city.value))
    if(!r.ok)throw Error()
    const d=await r.json()
    const link=el('a','Open NWS observation feed')
    link.href=d.source
    link.target='_blank'
    link.rel='noopener noreferrer'
    reading.replaceChildren(el('strong',d.temperature_c+' °C'),el('p',d.station+' · Observed '+new Date(d.observed_at).toUTCString()),el('p','Retrieved '+new Date(d.retrieved_at).toUTCString()),link)
  }catch{reading.textContent='No recent station reading available. Try again later.'}
  finally{read.disabled=city.disabled=false}
}
const address=$('#account'),height=$('#height'),proof=$('#proof'),lookup=$('#lookup')
$('#eth').onclick=()=>{
  $("#quotes").hidden=true;$("#markets").setAttribute("aria-pressed",false)
  $('.layout').hidden=$('#review').hidden=$('#station').hidden=true
  $('#ethereum').hidden=false
  for(const b of document.querySelectorAll('.tabs button'))b.setAttribute('aria-pressed',b.id==='eth')
  paint()
}
address.oninput=height.oninput=()=>proof.replaceChildren()
lookup.onclick=async()=>{
  const block=height.value.trim(),account=address.value.trim()
  if(!/^0x[0-9a-f]{40}$/i.test(account)||(block&&(!/^\d+$/.test(block)||!Number.isSafeInteger(Number(block))))){
    proof.textContent='Check the public address and block number.'
    return
  }
  lookup.disabled=height.disabled=address.disabled=true
  proof.textContent='Comparing finalized records…'
  try{
    const response=await fetch('/api/ethereum',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({address:account,chain:1,metric:'balance',block:block?Number(block):'finalized'})})
    const result=await response.json()
    if(!response.ok){proof.textContent=result.error;return}
    const link=el('a','Inspect block on Etherscan')
    link.href='https://etherscan.io/block/'+result.block
    link.target='_blank';link.rel='noopener noreferrer'
    proof.replaceChildren(el('small','Both sources agree'),el('p',result.sources.join(' · ')),el('strong',result.balance_gwei+' Gwei'),
      el('p','Account nonce '+result.tx_count+' · Block '+result.block),el('p',result.block_hash),
      el('p','Checked '+new Date(result.checked_at).toUTCString()),link)
  }catch{proof.textContent='Unable to compare sources. Try again later.'}
  finally{lookup.disabled=height.disabled=address.disabled=false}
}
$('#markets').onclick=()=>{
  for(const sel of ['.layout','#review','#station','#ethereum'])$(sel).hidden=true
  $('#quotes').hidden=false
  for(const b of document.querySelectorAll('.tabs button'))b.setAttribute('aria-pressed',b.id==='markets')
  paint()
}
const from=$('#from'),to=$('#to'),amount=$('#amount'),asset=$('#asset')
for(const code of ['USD','INR','EUR','GBP','JPY','CAD','AUD','CHF','CNY','SGD','BRL','KRW','MXN','NZD','SEK','ZAR']){
  from.add(new Option(code,code))
  to.add(new Option(code,code))
}
to.value='INR'
const fxStatus=$('#fx [role=status]'),priceStatus=$('#spot [role=status]')
from.oninput=to.oninput=amount.oninput=()=>fxStatus.replaceChildren()
asset.oninput=()=>priceStatus.replaceChildren()
$('#swap').onclick=()=>{
  const prev=from.value
  from.value=to.value
  to.value=prev
  fxStatus.replaceChildren()
}
async function quote(spot){
  const box=spot?priceStatus:fxStatus
  const controls=$(spot?'#spot':'#fx').querySelectorAll('input,select,button')
  const params=new URLSearchParams(spot?{symbol:asset.value}:{from_currency:from.value,to_currency:to.value,amount:amount.value.trim()})
  controls.forEach(c=>c.disabled=true)
  box.textContent='Checking source…'
  try{
    const r=await fetch((spot?'/api/price?':'/api/convert?')+params)
    const d=await r.json()
    if(!r.ok){box.textContent=d.error;return}
    const value=spot?d.price_usd:d.converted_amount
    const link=el('a',spot?'Coinbase ticker':'ECB reference data')
    link.href=d.source;link.target='_blank';link.rel='noopener noreferrer'
    box.replaceChildren(el('strong',value.toLocaleString('en-US',{maximumSignificantDigits:12})+' '+(spot?'USD':to.value)),
      el('p',spot?'Trade · '+new Date(d.observed_at).toUTCString():'Reference date · '+d.reference_date),
      el('p','Retrieved · '+new Date(d.retrieved_at).toUTCString()),link)
  }catch{box.textContent='Source unavailable. Try again later.'}
  finally{controls.forEach(c=>c.disabled=false)}
}
$('#refresh').onclick=()=>quote(true)
$('#convert').onclick=()=>quote(false)
$('.tabs').addEventListener('click',event=>{
  if(event.target.id!=='research'){
    $('#lab').hidden=true
    $('#research').setAttribute('aria-pressed',false)
    return
  }
  for(const sel of ['.layout','#review','#station','#ethereum','#quotes'])$(sel).hidden=true
  $('#lab').hidden=false
  for(const b of document.querySelectorAll('.tabs button'))b.setAttribute('aria-pressed',b.id==='research')
  paint()
})
for(const name of ['papers','forecast']){
  const panel=$('#'+name),out=panel.querySelector('[role=status]')
  const fields=panel.querySelectorAll('button,input,select')
  panel.oninput=()=>out.replaceChildren()
  panel.querySelector('button').onclick=async()=>{
    const papers=name==='papers'
    const q=new URLSearchParams(papers?{query:$('#topic').value.trim()}:{location:$('#place').value,window_hours:$('#window').value})
    fields.forEach(x=>x.disabled=true)
    out.textContent='Fetching source…'
    try{
      const r=await fetch('/api/'+name+'?'+q)
      const d=await r.json()
      if(!r.ok){out.textContent=d.error;return}
      out.replaceChildren()
      function link(label,url){
        const a=el('a',label)
        a.href=url;a.target='_blank';a.rel='noopener noreferrer';out.append(a)
      }
      if(papers){
        out.append(el('p',d.total_matches+' matches · '+d.brief))
        d.dois.forEach((doi,i)=>link(d.paper_titles[i], 'https://doi.org/'+doi.split('/').map(encodeURIComponent).join('/')))
      }else{
        out.append(el('strong',d.temp_min_c.toFixed(1)+' – '+d.temp_max_c.toFixed(1)+' °C'),
          el('p',d.condition),el('p','Peak hourly precipitation chance '+d.precipitation_probability_pct+'%'),
          el('p',d.window_hours+' hours from '+new Date(d.when).toUTCString()),
          el('p','Issued '+new Date(d.issued_at).toUTCString()))
      }
      out.append(el('p','Retrieved '+new Date(d.retrieved_at).toUTCString()))
      link('View source data',d.source)
    }catch{out.textContent='Source unavailable. Try again later.'}
    finally{fields.forEach(x=>x.disabled=false)}
  }
}
