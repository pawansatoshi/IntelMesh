// Compare providers on the Telegraph network, from two recorded readings of its public leaderboard.
import {catalogue,el,out,when,words} from './live.mjs'
const $=q=>document.querySelector(q)
const score=n=>n===null?'Not ranked':n.toFixed(2)
const groups=[['both','Ranked both times'],['first','Only the first time'],['second','Only the second time'],['none','Neither time']]
let started=false
export async function openNetwork(){
  if(started)return
  started=true
  try{
    const r=await fetch('/network.json');if(!r.ok)throw Error()
    const {epochs,miners,intents}=await r.json(),[one,two]=epochs
    const all=intents.map(([intent,kind,count,a,b])=>{
      const top=list=>list.map(([m,s])=>({name:miners[m],score:s})),first=top(a),second=top(b)
      return {intent,name:words(intent),kind,count,first,second,a:first[0]?.score??null,b:second[0]?.score??null,group:first.length?second.length?'both':'first':second.length?'second':'none'}
    })
    const day=new Date(two.at).toLocaleDateString(undefined,{dateStyle:'long'})
    $('#netlead').textContent='Telegraph sends each question to independent providers and scores them every epoch. These are two readings of its public testnet leaderboard from '+day+', saved for comparison. They are not live.'
    // Share of question types by whether they were ranked. Each part is also a filter.
    const share=$('#share-bar'),chosen=new Set()
    for(const [id,label] of groups){
      const n=all.filter(x=>x.group===id).length,b=el('button','','part '+id);b.type='button';b.setAttribute('aria-pressed','false')
      b.style.setProperty('--n',n);b.append(el('i'),el('strong',String(n)),el('span',label))
      b.onclick=()=>{const on=!chosen.has(id);chosen.clear();if(on)chosen.add(id);for(const x of share.children)x.setAttribute('aria-pressed',String(x===b&&on));draw()}
      share.append(b)
    }
    const ours=new Map(),list=$('#netlist'),find=$('#netfind'),sort=$('#netsort'),mine=$('#netmine')
    const best=x=>x.b??x.a??-1
    const orders={count:(p,q)=>q.count-p.count,few:(p,q)=>p.count-q.count,high:(p,q)=>best(q)-best(p),low:(p,q)=>(best(p)<0?2:best(p))-(best(q)<0?2:best(q)),name:(p,q)=>p.name.localeCompare(q.name)}
    function providers(x){
      const box=el('div','','epochs')
      for(const [e,top] of [[one,x.first],[two,x.second]]){
        const s=el('section');s.append(el('h3','Epoch '+e.epoch))
        if(!top.length)s.append(el('p','No provider was ranked for this question in this epoch.'))
        else{const ol=el('ol');for(const p of top){const li=el('li'),bar=el('i');bar.style.setProperty('--to',p.score*100+'%');li.append(el('span',p.name),el('b',p.score.toFixed(4).replace(/0{1,2}$/,'')),bar);ol.append(li)}s.append(ol)}
        box.append(s)
      }
      const slug=ours.get(x.intent)
      if(slug){const a=el('a','Try IntelMesh’s answer');a.href='#/live/'+slug+'?intent='+x.intent;box.append(a)}
      return box
    }
    function draw(){
      const q=find.value.trim().toLowerCase(),shown=all.filter(x=>(!chosen.size||chosen.has(x.group))&&(!mine.checked||ours.has(x.intent))&&(!q||(x.name+' '+x.intent.replaceAll('_',' ')+' '+[...x.first,...x.second].map(p=>p.name)).toLowerCase().includes(q))).sort((p,r)=>orders[sort.value](p,r)||p.name.localeCompare(r.name))
      $('#netcount').textContent=shown.length===all.length?all.length+' question types':shown.length+' of '+all.length+' question types'
      list.replaceChildren(...shown.map(x=>{
        const d=el('details'),s=el('summary'),name=el('strong',x.name),track=el('span','','track')
        if(ours.has(x.intent))name.append(el('small','IntelMesh answers this'))
        for(const [k,v] of [['a',x.a],['b',x.b]])if(v!==null){const i=el('i','',k);i.style.setProperty('--from',v*100+'%');i.style.setProperty('--to',v*100+'%');track.append(i)}
        if(x.a!==null&&x.b!==null){const l=el('b');l.style.setProperty('--from',Math.min(x.a,x.b)*100+'%');l.style.setProperty('--to',Math.max(x.a,x.b)*100+'%');track.prepend(l)}
        track.setAttribute('aria-hidden','true')
        const says=el('span',x.a===null&&x.b===null?'Not ranked':x.a===null?score(x.b)+' in '+two.epoch:x.b===null?score(x.a)+' in '+one.epoch:score(x.a)+' then '+score(x.b),'says')
        s.append(name,el('span',x.count+' providers','count'),track,says);d.append(s)
        d.ontoggle=()=>{if(d.open&&d.children.length===1)d.append(providers(x))};return d
      }))
      if(!shown.length)list.append(el('p','No question type matches these filters.'))
    }
    find.oninput=sort.onchange=mine.onchange=draw
    draw();$('#netbody').hidden=false
    $('#netsource').append(out('Reading of epoch '+one.epoch+', '+when(one.at),one.run),out('Reading of epoch '+two.epoch+', '+when(two.at),two.run))
    catalogue().then(miners=>{
      for(const m of miners)for(const i of m.intents)ours.set(i.intent,m.slug)
      mine.closest('label').hidden=false;draw()
    }).catch(()=>{})
  }catch{started=false;$('#netlead').textContent='The saved network readings did not load. Reopen this page to retry.'}
}
