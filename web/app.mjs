import {catalog,run} from './core.mjs'
import {matches} from './evaluate.mjs'
import {understand} from './find.mjs'
import {plot} from './plots.mjs'
const $=q=>document.querySelector(q)
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
const link=(text,href)=>{const a=el('a',text);a.href=href;return a}
const say=k=>({rmse:'RMSE',sd:'Standard deviation',mae:'MAE',tx_count:'Account nonce',balance_gwei:'Balance in gwei',failing_tests:'New failures',regression_found:'Regression found',within_bounds:'Within bounds'}[k]||(k.length===1?k:k[0].toUpperCase()+k.slice(1).replaceAll('_',' ')))
const show=v=>typeof v==='number'?String(+v.toPrecision(8)):typeof v==='boolean'?(v?'Yes':'No'):Array.isArray(v)?(v.length?v.map(show).join(typeof v[0]==='object'?'; ':', '):'None'):
  v&&typeof v==='object'?Object.entries(v).map(([k,x])=>k.replaceAll('_',' ')+' '+show(x)).join(', '):String(v)
const hasLive=!!$('#live'),online=()=>import('./live.mjs')
let active=catalog[0],edited=false,record=null

// Tools
const toolHref=(id,input)=>'#/tools/'+id+(input?'?in='+encodeURIComponent(JSON.stringify(input)):'')
function groups(match=()=>true){
  const out=[]
  for(const name of new Set(catalog.map(t=>t.group))){
    const list=catalog.filter(t=>t.group===name&&match(t))
    if(list.length)out.push([name,list])
  }
  return out
}
function menu(){
  const words=$('#search').value.trim().toLowerCase(),nav=$('#toolnav')
  const near=words.length>2?understand(words,catalog).map(r=>r.id):[]
  nav.replaceChildren()
  for(const [name,list] of groups(t=>(t.title+' '+t.group).toLowerCase().includes(words)||near.includes(t.id))){
    nav.append(el('h2',name))
    for(const item of list){
      const a=link(item.title,toolHref(item.id))
      if(item===active)a.setAttribute('aria-current','page')
      nav.append(a)
    }
  }
  if(!nav.children.length)nav.append(el('p','No tool matches. Try “average”, “tests” or “schedule”.'))
}
function select(tool,given){
  active=tool;edited=!!given
  menu()
  $('#bench h2').textContent=tool.title
  $('#method').textContent=tool.method
  $('#fields').replaceChildren()
  const input=given||tool.sample
  for(const [k,sample] of Object.entries(tool.sample)){
    const v=input[k],array=Array.isArray(sample),obj=!array&&typeof sample==='object'
    const l=el('label',say(k)),f=el(obj?'textarea':'input')
    if(obj)f.rows=8
    f.name=k;f.autocomplete='off';f.spellcheck=false
    f.value=obj?JSON.stringify(v,null,2):array?v.join(', '):v
    if(typeof sample==='number'||String(sample).length<4)l.className='small'
    l.append(f)
    if(array)l.append(el('span','Separate with commas','hint'))
    if(obj)l.append(el('span','JSON','hint'))
    $('#fields').append(l)
  }
  calculate(true)
}
function clear(){
  record=null;$('#result').hidden=true;$('#problem').textContent='';$('#saved').textContent=''
  $('#status').textContent=edited?'Your input':'Synthetic example'
}
function calculate(loud){
  clear()
  try{
    const input={}
    for(const f of $('#fields').querySelectorAll('input,textarea')){
      const v=active.sample[f.name],s=f.value.trim()
      if(!s)throw Error('Enter a value for '+say(f.name)+'.')
      if(s.length>16384)throw Error('Shorten '+say(f.name)+'.')
      input[f.name]=Array.isArray(v)?s.split(',').map(x=>{if(!x.trim())throw Error('Remove the empty entry in '+say(f.name)+'.');return typeof v[0]==='number'?Number(x):x.trim()}):typeof v==='object'?JSON.parse(s):typeof v==='number'?Number(s):s
    }
    const output=run(active.id,input)
    record={tool:active.id,version:1,source:$('#status').textContent,method:active.method,input,output,computedAt:new Date().toISOString()}
    $('#result pre').textContent=JSON.stringify(record,null,2)
    $('#numbers').replaceChildren()
    for(const [k,v] of Object.entries(output)){
      const box=el('div'),text=show(v)
      if(text.length>22)box.className='long'
      box.append(el('dt',say(k)),el('dd',text));$('#numbers').append(box)
    }
    $('#result').hidden=false;paint()
  }catch(e){
    if(loud)$('#problem').textContent=e instanceof SyntaxError?'This is not valid JSON. Check quotes and commas.':e.message
    else $('#status').textContent='Waiting for complete input'
  }
}
function paint(){
  const fig=$('#plot');fig.replaceChildren()
  if(!record||!fig.clientWidth)return
  const art=plot(record.tool,record.input,record.output,fig.clientWidth,active.title+' chart. The values are listed above and in the calculation record.')
  fig.hidden=!art
  if(art)fig.append(art)
}
$('#search').oninput=menu
$('#reset').onclick=()=>{history.replaceState(null,'',toolHref(active.id));select(active)}
$('#fields').oninput=()=>{edited=true;calculate(false)}
$('#inputs').onsubmit=e=>{e.preventDefault();calculate(true)}
$('#save').onclick=()=>{
  if(!record)return
  const a=link('',URL.createObjectURL(new Blob([$('#result pre').textContent],{type:'application/json'})))
  a.download='IntelMesh-'+active.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  $('#saved').textContent='Saved'
}
$('#share').onclick=async()=>{
  if(!record)return
  const url=location.href.split('#')[0]+toolHref(active.id,record.input)
  if(url.length>4000){$('#saved').textContent='Too much data for a link. Save JSON instead.';return}
  try{await navigator.clipboard.writeText(url);$('#saved').textContent='Link copied. It contains your input.'}
  catch{history.replaceState(null,'',toolHref(active.id,record.input));$('#saved').textContent='Copy the link from the address bar.'}
}
let resizing
addEventListener('resize',()=>{cancelAnimationFrame(resizing);resizing=requestAnimationFrame(paint)})

// Ask. Local tools match as you type. Anything else goes to the server's router, which follows fixed rules too.
let routed={},asking=null,timer=0,go=false
const hrefFor=r=>r.kind==='tool'?toolHref(r.id,r.input):'#/live/'+r.id+'?'+new URLSearchParams(r.input)
const question=()=>$('#question').value.trim()
function answerable(){
  const local=understand(question(),catalog),far=routed.question===question()&&routed.found
  return far?local.some(r=>r.input)?[...local,far]:[far,...local]:local
}
function seek(){
  const q=question()
  clearTimeout(timer)
  if(!hasLive||q.length<4||routed.question===q||understand(q,catalog).some(r=>r.input))return asking=null
  return asking=online().then(m=>m.ask(q)).then(found=>({question:q,found}),()=>({question:q,failed:true})).then(r=>{if(q===question()){routed=r;asking=null;hear()}})
}
function hear(){
  const list=$('#routes'),asked=question(),found=answerable()
  list.replaceChildren()
  if(!asked){
    $('#heard').textContent='Or start with one of these.'
    const tries=hasLive?['250 USD to INR','temperature in London','is CVE-2021-44228 exploited','mean of 11, 18, 15, 19, 24','unemployment in India','3x + 2y = 12 and x - y = -1']:['32 F to C','3x + 2y = 12 and x - y = -1','trend 12, 18, 15, 24, 28','angle between 2, 3 and 4, 1']
    for(const t of tries){const b=el('button',t,'try');b.type='button';b.onclick=()=>{$('#question').value=t;seek();hear();$('#question').focus()};const li=el('li');li.append(b);list.append(li)}
    list.className='tries';return
  }
  list.className=''
  const more=hasLive&&asked.length>3&&routed.question!==asked&&!found.some(r=>r.input)
  $('#heard').textContent=found.length?(found.length===1?'One match':found.length+' matches, best first'):more?'Looking for a source…':routed.failed&&routed.question===asked?'No calculation fits, and live sources can’t be reached right now.':'Nothing fits that yet. Add a detail such as a place or a currency pair, or browse '+(hasLive?'Tools and Live.':'Tools.')
  for(const r of found){
    const a=link('',hrefFor(r)),li=el('li')
    a.append(el('strong',r.title),el('small',r.kind==='tool'?'On this device':'Asks '+r.from),el('span',r.using||'Opens with an example'))
    if(r.kind==='live')a.onclick=()=>{go=true}
    if(r.kind==='tool'&&r.input){
      try{a.append(el('b',Object.entries(run(r.id,r.input)).map(([k,v])=>k==='unit'?v:(k==='value'?'':say(k)+' ')+show(v)).join(r.id==='temperature'?' ':', ')))}
      catch(e){a.append(el('b',e.message))}
    }
    li.append(a);list.append(li)
  }
}
$('#question').oninput=()=>{hear();clearTimeout(timer);timer=setTimeout(seek,300)}
$('#ask').onsubmit=async e=>{
  e.preventDefault()
  const q=question();if(!q)return $('#question').focus()
  if(!understand(q,catalog).some(r=>r.input))await (asking||seek())
  if(q!==question())return
  const [best]=answerable()
  if(best){go=best.kind==='live';location.hash=hrefFor(best)}else{hear();$('#question').focus()}
}
function directory(){
  const box=$('#directory')
  const add=(name,rows)=>{const s=el('section'),ul=el('ul');s.append(el('h2',name));for(const [t,h] of rows){const li=el('li');li.append(link(t,h));ul.append(li)}s.append(ul);box.append(s)}
  for(const [name,list] of groups())add(name,list.map(t=>[t.title,toolHref(t.id)]))
}
if(hasLive){
  const guide=on=>{$('#how').hidden=!on;$('#howagain').hidden=on}
  let read=false;try{read=localStorage.getItem('guide')==='read'}catch{}
  guide(!read)
  $('#gotit').onclick=()=>{guide(false);try{localStorage.setItem('guide','read')}catch{}$('#question').focus()}
  $('#howagain button').onclick=()=>{guide(true);$('#how').scrollIntoView({block:'start'});$('#gotit').focus({preventScroll:true})}
}

// Reference checks. Cells fill as each batch really finishes.
let cases=null,checking=null
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function check300(){
  return checking??=(async()=>{
    const response=await fetch('./references.jsonl')
    if(!response.ok)throw Error()
    const rows=(await response.text()).trim().split('\n').map(line=>JSON.parse(line)).sort((a,b)=>catalog.findIndex(t=>t.id===a.tool)-catalog.findIndex(t=>t.id===b.tool))
    const cells=$('.cells');cells.replaceChildren(...rows.map(()=>el('i')))
    let spent=0
    for(let at=0;at<rows.length;at+=30){
      const began=performance.now()
      for(let i=at;i<Math.min(at+30,rows.length);i++){
        const row=rows[i];row.actual=run(row.tool,row.input);row.pass=matches(row.expected,row.actual,'numeric')
        row.state=!row.pass?'miss':same(row.expected,row.actual)?'same':'near'
      }
      spent+=performance.now()-began
      for(let i=at;i<Math.min(at+30,rows.length);i++)cells.children[i].className=rows[i].state
      await new Promise(done=>document.hidden?setTimeout(done):requestAnimationFrame(done))
    }
    cases=rows
    const ok=rows.filter(r=>r.pass).length
    $('#proof-title').textContent=ok+' of '+rows.length+' cases match Python'
    $('#proof-note').textContent='Recalculated on this device in '+Math.max(1,Math.round(spent))+' ms. Open the evidence.'
    return rows
  })().catch(e=>{checking=null;$('#proof-note').textContent='The reference file did not load. Open Evidence to retry.';throw e})
}
// Ask for a page's files together instead of one after another. Each step costs a full round trip on a slow phone.
const hint=(...files)=>{for(const f of files){const l=el('link');if(f.endsWith('.mjs'))l.rel='modulepreload';else{l.rel='preload';l.as='fetch';l.crossOrigin='anonymous'}l.href=f;document.head.append(l)}}
const settle=()=>document.body.classList.remove('loading')
async function evidence(){
  if($('#case').length)return
  $('#count').textContent='Checking…'
  try{
    const rows=await check300()
    if($('#case').length)return
    $('#count').textContent=rows.filter(r=>r.pass).length+' of '+rows.length+' match. The allowed difference is one part in a billion.'
    for(const tool of catalog){
      const batch=rows.map((r,i)=>[r,i]).filter(([r])=>r.tool===tool.id)
      if(!batch.length)continue
      const line=el('div'),cells=el('div','','cells')
      for(const [r,i] of batch){const c=el('i','',r.state);c.dataset.case=i;c.dataset.tip=r.id+', '+({same:'identical digits',near:'within tolerance',miss:'mismatch'})[r.state];cells.append(c)}
      line.append(el('h3',tool.title),el('span',batch.filter(([r])=>r.pass).length+' of '+batch.length),cells)
      $('#coverage').append(line)
    }
    $('#case').replaceChildren(...rows.map((c,i)=>new Option(c.id+(c.pass?'':' (mismatch)'),i)))
    $('#case').onchange=()=>inspect(rows[$('#case').value]);inspect(rows[0])
    $('#coverage').onclick=e=>{const i=e.target.dataset.case;if(i!==undefined){$('#case').value=i;inspect(rows[i])}}
    settle()
  }catch{
    settle()
    const again=el('button','Try again');again.type='button';again.onclick=evidence
    $('#count').replaceChildren('The reference file did not load. ',again)
  }
}
function inspect(c){
  const table=el('table'),head=el('tr');head.append(...['Value','Python','This device'].map(t=>{const h=el('th',t);h.scope='col';return h}));table.append(head)
  for(const k of Object.keys(c.expected)){const r=el('tr'),h=el('th',say(k));h.scope='row';r.append(h,el('td',typeof c.expected[k]==='number'?String(c.expected[k]):show(c.expected[k])),el('td',typeof c.actual[k]==='number'?String(c.actual[k]):show(c.actual[k])));table.append(r)}
  $('#compare').replaceChildren(table);$('#detail').textContent=JSON.stringify(c,null,2)
  for(const x of document.querySelectorAll('#coverage i'))x.toggleAttribute('data-on',x.dataset.case===$('#case').value)
}

// Views follow the address, so the phone's back button works.
const kept=new Map()
let shown=null,liveReady=false,networkReady=false
async function route(){
  const [path,query='']=location.hash.slice(1).split(/\?(.*)/s)
  let [,view='',id='']=path.split('/')
  const params=new URLSearchParams(query)
  view=view||'home'
  if(!['home','tools','evidence',...(hasLive?['live','network']:[])].includes(view))view='home'
  if(shown)kept.set(shown,scrollY)
  const first=!shown,key=view+'/'+id
  for(const s of document.querySelectorAll('[data-view]'))s.hidden=s.id!==view
  for(const a of document.querySelectorAll('[data-nav]')){if(a.dataset.nav===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  $('#tip').hidden=true
  document.body.classList.toggle('loading',view==='live'&&!liveReady||view==='network'&&!networkReady||view==='evidence'&&!$('#case').length)
  let title='',heading=$('#'+view+' h1')
  if(view==='tools'){
    const tool=catalog.find(t=>t.id===id)
    $('#tools').classList.toggle('open',!!tool)
    let given=null
    try{const v=JSON.parse(params.get('in'));if(v&&Object.keys(active.sample).length&&tool&&Object.entries(tool.sample).every(([k,s])=>k in v&&Array.isArray(s)===Array.isArray(v[k])))given=v}catch{}
    select(tool||active,given)
    title=tool?tool.title:'Tools'
    if(tool)heading=$('#bench h2')
    // The open tool is the page's main heading. On its own, the list is.
    $('#bench h2').setAttribute('aria-level',tool?1:2)
  }else if(view==='live'){
    title='Live sources';$('#live').classList.toggle('open',!!id)
    const auto=go;go=false
    if(first)hint('live.mjs','/v1/miners')
    if(!liveReady)$('#source').replaceChildren(el('p','Loading the source…'))
    if(!$('#livenav').children.length)$('#livenav').replaceChildren(el('p','Loading sources…'))
    try{
      const page=await (await online()).openLive(id,params,auto)
      if(location.hash.slice(1).split('?')[0]!==path)return
      liveReady=true;if(page)({title,heading}=page)
    }catch{
      const again=el('button','Try again');again.type='button';again.onclick=()=>route()
      $('#live').classList.remove('open')
      $('#livenav').replaceChildren(el('p','Live sources can’t be reached right now. Tools still work on this device.','bad'),again)
    }
    settle()
  }else if(view==='network'){
    title='Provider network'
    if(!networkReady)hint('network.mjs','/network.json',...(first?['live.mjs','/v1/miners']:[]))
    online().then(()=>import('./network.mjs')).then(m=>m.openNetwork()).then(()=>{networkReady=true},()=>{$('#netlead').textContent='The saved network readings did not load. Reload the page to retry.'}).then(settle)
  }else if(view==='evidence'){
    title='Evidence';evidence()
    if(hasLive)online().then(m=>m.readiness()).catch(()=>{$('#readiness').replaceChildren(el('p','Network evidence did not load. Reload the page to retry.','bad'))})
  }
  document.title=title?title+' · IntelMesh':'IntelMesh'
  shown=key
  if(!first){scrollTo(0,id?0:kept.get(key)||0);heading.focus({preventScroll:true})}
}
addEventListener('hashchange',route)
$('.skip').onclick=e=>{e.preventDefault();$('#main').focus()}

// Theme follows the system until the person chooses
const systemDark=matchMedia('(prefers-color-scheme: dark)'),root=document.documentElement
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':systemDark.matches
const nameTheme=()=>$('#theme').setAttribute('aria-label','Switch to '+(isDark()?'light':'dark')+' theme')
try{const t=localStorage.getItem('theme');if(t==='dark'||t==='light')root.dataset.theme=t}catch{}
$('#theme').onclick=()=>{root.dataset.theme=isDark()?'light':'dark';try{localStorage.setItem('theme',root.dataset.theme)}catch{}nameTheme()}
systemDark.addEventListener('change',nameTheme);nameTheme()

const tip=$('#tip')
document.addEventListener('pointerover',e=>{
  const t=e.target.closest?.('[data-tip]')
  if(!t){tip.hidden=true;return}
  tip.textContent=t.dataset.tip;tip.hidden=false
  const b=t.getBoundingClientRect(),w=tip.offsetWidth
  tip.style.left=Math.max(8,Math.min(innerWidth-w-8,b.left+b.width/2-w/2))+'px';tip.style.top=(b.top>50?b.top-tip.offsetHeight-8:b.bottom+8)+'px'
})
addEventListener('scroll',()=>{tip.hidden=true},{passive:true})
directory();hear();route()
if($('#home').hidden===false)(window.requestIdleCallback||setTimeout)(()=>check300().catch(()=>{}).then(()=>{if(hasLive&&!navigator.connection?.saveData)online().catch(()=>{})}))
