// Name matching shared by the company and screening miners.
const legal=new Set('inc incorporated corp corporation co company ltd limited llc llp lp plc gmbh ag sa sas sarl srl spa bv nv ab as asa oy oyj aps kg se the aktiengesellschaft aktiebolaget aktiebolag aktieselskab aktieselskabet osakeyhtio aksjeselskap allmennaksjeselskap naamloze besloten vennootschap'.split(' '))
export function words(text){
  return String(text).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/ø/g,'o').replace(/æ/g,'ae').replace(/ß/g,'ss').replace(/ł/g,'l').replace(/đ/g,'d')
    .replace(/(?<=\b\p{L})\.(?=\p{L}\b)/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ').filter(Boolean)
}
export function companyWords(text){
  const all=words(text),core=all.filter(w=>!legal.has(w))
  return core.length?core:all
}
// Jaro-Winkler similarity, 0 to 1.
export function similar(a,b){
  if(a===b)return 1
  const reach=Math.max(0,(Math.max(a.length,b.length)>>1)-1),used=new Array(b.length).fill(false),left=[]
  for(let i=0;i<a.length;i++)for(let j=Math.max(0,i-reach);j<Math.min(b.length,i+reach+1);j++)
    if(!used[j]&&a[i]===b[j]){used[j]=true;left.push(a[i]);break}
  if(!left.length)return 0
  const right=[...b].filter((_,j)=>used[j]),m=left.length
  const swaps=left.filter((c,i)=>c!==right[i]).length/2
  const jaro=(m/a.length+m/b.length+(m-swaps)/m)/3
  let prefix=0
  while(prefix<4&&a[prefix]&&a[prefix]===b[prefix])prefix++
  return jaro+prefix*0.1*(1-jaro)
}
// Order-free token match. Every word on both sides counts, weighted by length.
export function nameScore(left,right){
  if(!left.length||!right.length)return 0
  const one=(xs,ys)=>{
    let total=0,weight=0
    for(const x of xs){
      const best=Math.max(...ys.map(y=>similar(x,y)))
      total+=(best>=0.85?best:best*0.4)*x.length;weight+=x.length
    }
    return total/weight
  }
  return +((one(left,right)+one(right,left))/2).toFixed(4)
}
const regions=new Intl.DisplayNames(['en'],{type:'region'})
const aliases={uk:'GB','great britain':'GB',england:'GB',scotland:'GB',wales:'GB',usa:'US',america:'US',us:'US','united states of america':'US',
  'south korea':'KR','north korea':'KP',russia:'RU',vietnam:'VN','viet nam':'VN',myanmar:'MM',naoero:'NR','puerto rico us':'PR','somalia fed rep':'SO','russian federation':'RU','russian':'RU','macao':'MO','micronesia fed states':'FM',turkey:'TR',turkiye:'TR','czech republic':'CZ','ivory coast':'CI',holland:'NL',uae:'AE',delaware:'US',california:'US',
  'hong kong':'HK',macau:'MO',taiwan:'TW',palestine:'PS',burma:'MM',korea:'KR','korea south':'KR','korea north':'KP',
  'democratic peoples republic korea':'KP','dem peoples republic korea':'KP','korea dem peoples rep':'KP','korea rep':'KR',
  'democratic republic congo':'CD','dr congo':'CD','congo dem rep':'CD','congo democratic republic':'CD',drc:'CD',congo:'CG','republic congo':'CG','congo rep':'CG','congo republic':'CG',
  'kyrgyz republic':'KG','slovak republic':'SK','lao pdr':'LA','lao peoples democratic republic':'LA',lao:'LA','cabo verde':'CV',swaziland:'SZ','timor leste':'TL','east timor':'TL',
  'cote divoire':'CI','brunei darussalam':'BN','syrian arab republic':'SY','west bank gaza':'PS','state palestine':'PS','taiwan province china':'TW','micronesia federated states':'FM','micronesia fed sts':'FM','federated states micronesia':'FM',
  macedonia:'MK','virgin islands us':'VI','virgin islands u s':'VI','british virgin islands':'VG','st martin french part':'MF','sint maarten dutch part':'SX','vatican':'VA','holy see':'VA'}
let names
// "Bosnia & Herzegovina" and "Saint Vincent and the Grenadines" are written in many ways, so small words don't count.
const plainName=text=>words(String(text).replace(/['’ʼ]/g,'')).filter(w=>!['and','the','of'].includes(w)).map(w=>w==='saint'?'st':w).join(' ')
// Official long forms, such as "Iran, Islamic Republic of" or "Venezuela, RB".
const longForm=/\b(?:(?:islamic|arab|peoples|people s|bolivarian|plurinational|united|socialist|federal|democratic)\s+)*(?:republic|state|states|federation|rep|rb|sar|kingdom)\b/g
export function countryCode(text){
  const plain=plainName(text)
  if(aliases[plain])return aliases[plain]
  if(!names){
    names=new Map()
    for(let i=65;i<91;i++)for(let j=65;j<91;j++){
      const code=String.fromCharCode(i,j),name=regions.of(code)
      if(name!==code&&!['EU','EZ','UN','UK','XA','XB','ZZ','QO','DD','FX','SU','YU','CS','TP','ZR','BU','AN','NT','DY','HV','NH','RH','VD','YD'].includes(code)&&!names.has(plainName(name)))names.set(plainName(name),code)
    }
  }
  const [first,...rest]=String(text).split(',')
  const turned=rest.length?plainName(rest.join(' ')+' '+first):plain,short=plain.replace(longForm,' ').replace(/\s+/g,' ').trim()
  return names.get(plain)??aliases[turned]??names.get(turned)??aliases[short]??names.get(short)??(/^[a-z]{2}(-[a-z0-9]{1,3})?$/i.test(text.trim())?text.trim().slice(0,2).toUpperCase():null)
}
export const countryName=code=>regions.of(code)
