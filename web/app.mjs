import {catalog,run} from './core.mjs'
const $=q=>document.querySelector(q)
let active=catalog[0], edited=false,record
const el=(tag,v)=>{const e=document.createElement(tag);e.textContent=v;return e}
const label=k=>({rmse:'RMSE',sd:'Standard deviation',mae:'MAE'}[k]||k[0].toUpperCase()+k.slice(1).replaceAll('_',' '))
function menu(){
  const nav=$('nav')
  nav.replaceChildren()
  for(const group of new Set(catalog.map(p=>p.group))){
    const items=catalog.filter(p=>p.group===group&&(p.title+' '+group).toLowerCase().includes($('#search').value.trim().toLowerCase()))
    if(items.length)nav.append(el('small',group))
    for(const item of items){
      const b=el('button',item.title)
      b.setAttribute('aria-current',item===active)
      b.onclick=()=>{active=item;select();$('nav [aria-current=true]').scrollIntoView({block:'nearest',inline:'nearest'});$('nav [aria-current=true]').focus({preventScroll:true})}
      nav.append(b)
    }
  }
  if(!nav.children.length)nav.append(el('p','No matching tools.'))
}
function select(){
  menu()
  $('#group').textContent=active.group
  $('h2').textContent=active.title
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
    $('pre').textContent=JSON.stringify(record,null,2)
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
  const X=n=>10+(W-20)*(n-lo)/(hi-lo),Y=n=>max===min?H/2:H-24-(H-36)*(n-min)/(max-min)
  p.strokeStyle=dark?'#414758':'#e4e7ef'
  for(let i=0;i<=4;i++){p.beginPath();p.moveTo(0,12+i*(H-36)/4);p.lineTo(W,12+i*(H-36)/4);p.stroke()}
  p.fillStyle=dark?'#c3cfe6':'#52617a';p.fillText('x = '+lo,2,H-4);p.textAlign='right';p.fillText('x = '+hi,W-2,H-4)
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
  const a=el('a','');a.download='IntelMesh-'+active.id+'.json';a.href=URL.createObjectURL(new Blob([$('pre').textContent],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
window.onresize=paint
select()
