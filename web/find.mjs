// Turn a plain question into a prefilled tool. Fixed rules only, so the same words always give the same answer.
const toolWords={trend:'regression slope line fit least squares',spread:'mean median average standard deviation statistics',
  area:'integral auc trapezoid exposure under curve',temperature:'convert celsius fahrenheit kelvin degrees',gaps:'missing samples skipped timestamps',
  error:'mae rmse accuracy forecast model residual',poly:'polynomial derivative horner evaluate',linear:'simultaneous equations solve unknowns',
  angle:'vectors cosine dot product degrees',budget:'knapsack spend capacity choose items',schedule:'meetings overlap calendar intervals',
  minimum:'quadratic parabola lowest optimise optimize',suite:'tests failed ci build pass',sensor:'limits range calibration reading',chain:'ethereum snapshot hash compare'}
export function understand(text,tools){
  const q=text.trim().replace(/[−–]/g,'-').replace(/\s+/g,' '),low=q.toLowerCase(),found=[]
  if(!q)return found
  const tool=(id,input,using)=>found.push({kind:'tool',id,input,using,title:tools.find(t=>t.id===id).title})
  const numbers=s=>(s.match(/(?<![\w.])-?\d+(?:\.\d+)?(?![\w.]*\w)/g)||[]).map(Number)
  let m
  if(m=low.match(/(-?\d+(?:\.\d+)?)\s*(?:°|degrees?)?\s*(c|f|k|celsius|fahrenheit|kelvin)\s+(?:to|in|as|into)\s+(?:°|degrees?)?\s*(c|f|k|celsius|fahrenheit|kelvin)\b/)){
    const from=m[2][0].toUpperCase(),to=m[3][0].toUpperCase()
    tool('temperature',{value:Number(m[1]),from,to},m[1]+' '+from+' to '+to)
  }
  if(m=low.match(/angle between\s*[([]?([-\d.,\s]+?)[)\]]?\s+and\s+[([]?([-\d.,\s]+)/)){
    const a=numbers(m[1]),b=numbers(m[2])
    if(a.length>1&&a.length===b.length)tool('angle',{a,b},a.join(', ')+' and '+b.join(', '))
  }
  const line=/(-?)\s*(\d*)\s*\*?\s*x\s*([+-])\s*(\d*)\s*\*?\s*y\s*=\s*(-?\d+)/g,eqs=[...low.matchAll(line)]
  if(eqs.length===2){
    const [r,s]=eqs.map(e=>[(e[1]?-1:1)*Number(e[2]||1),(e[3]==='-'?-1:1)*Number(e[4]||1),Number(e[5])])
    tool('linear',{a:r[0],b:r[1],e:r[2],c:s[0],d:s[1],f:s[2]},eqs.map(e=>e[0].trim()).join(' and '))
  }
  const list=numbers(q.replace(/,/g,' '))
  if(list.length>1&&/\b(mean|average|median|sd|deviation|stats?|statistics|spread)\b/.test(low))tool('spread',{values:list},list.join(', '))
  if(list.length>1&&/\b(trend|slope|fit|regression)\b/.test(low))tool('trend',{x:list.map((_,i)=>i+1),y:list},list.join(', ')+' at x = 1 to '+list.length)
  const skip=new Set(['the','and','for','from','what','with','how','are','out','find','get','show']),words=[...new Set(low.match(/[a-z]{3,}/g)||[])].filter(w=>!skip.has(w))
  const score=t=>words.reduce((n,w)=>n+(t.title.toLowerCase().includes(w)?3:0)+(t.words.split(' ').some(x=>x.startsWith(w)||w.length>4&&x.length>3&&w.startsWith(x))?2:0)+(t.method?.toLowerCase().includes(w)?1:0),0)
  const rest=tools.map(t=>({kind:'tool',id:t.id,title:t.title,method:t.method,words:toolWords[t.id]||''}))
    .filter(t=>!found.some(f=>f.id===t.id)).map(t=>({t,n:score(t)})).filter(x=>x.n>1).sort((a,b)=>b.n-a.n)
  for(const {t} of rest)found.push({kind:'tool',id:t.id,title:t.title})
  return found.slice(0,4)
}
