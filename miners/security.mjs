import {expect,invalid,missing,unavailable} from './kernel.mjs'
const hour=3600000
const pattern=/CVE-\d{4}-\d{4,}/gi
const NVD='NIST National Vulnerability Database',CVE='CVE Program',EPSS='FIRST EPSS'

// NVD allows five requests in 30 seconds. FKIE copies its records every two hours, so a full queue or a slow reply doesn't hide a score.
const COPY='NVD records copied by Fraunhofer FKIE'
async function nvd(s,id){
  let done=false,timer
  const live=s.get(NVD,'https://services.nvd.nist.gov/rest/json/cves/2.0?cveId='+id,
    {ttl:6*hour,stale:72*hour,timeout:12000,burst:5,window:31000,gap:0,limit:3000000,retries:1,license:'US public domain'}).then(d=>{done=true;return d.vulnerabilities?.[0]?.cve})
  const copied=async()=>{
    await Promise.race([live.catch(()=>null),new Promise(r=>{timer=setTimeout(r,1500)})])
    clearTimeout(timer)
    if(done)return live
    const [,year,number]=id.split('-')
    const found=await s.get(COPY,'https://raw.githubusercontent.com/fkie-cad/nvd-json-data-feeds/main/CVE-'+year+'/CVE-'+year+'-'+number.slice(0,-2)+'xx/'+id+'.json',{ttl:6*hour,stale:72*hour,timeout:4000,retries:0,limit:3000000,absent:[404],license:'US public domain'})
    // A missing copy must not mask a live NVD failure as "no score published".
    if(!found)return live
    return found
  }
  // The official error says more than the copy's, so it is the one that is passed on.
  const c=await Promise.any([live,copied()]).catch(()=>live)
  if(!c)return null
  expect(c.id===id,'NVD returned another record')
  const scores=['cvssMetricV31','cvssMetricV30','cvssMetricV40','cvssMetricV2'].flatMap(k=>(c.metrics?.[k]??[]).map(m=>({version:m.cvssData.version,score:m.cvssData.baseScore,
    severity:m.cvssData.baseSeverity??m.baseSeverity,vector:m.cvssData.vectorString,by:m.source,primary:m.type==='Primary'})))
  // Prefer the newest 3.x score, primary assessor first. Fall back to 4.0, then 2.0.
  const best=['3.1','3.0','4.0','2.0'].map(v=>scores.filter(x=>x.version===v).sort((a,b)=>b.primary-a.primary)[0]).find(Boolean)
  return {score:best,status:c.vulnStatus,published:c.published,description:c.descriptions?.find(d=>d.lang==='en')?.value,
    references:(c.references??[]).map(r=>r.url),kev:c.cisaExploitAdd??null}
}
async function program(s,id){
  const data=await s.get(CVE,'https://cveawg.mitre.org/api/cve/'+id,{ttl:6*hour,stale:72*hour,absent:[404],limit:3000000,license:'CVE Program terms of use'})
  if(!data)return null
  expect(data.cveMetadata?.cveId===id,'CVE Program returned another record')
  const cna=data.containers?.cna??{},adp=data.containers?.adp??[]
  const scores=[cna,...adp].flatMap(c=>(c.metrics??[]).flatMap(m=>['cvssV3_1','cvssV3_0','cvssV4_0'].filter(k=>m[k]).map(k=>(
    {version:m[k].version,score:m[k].baseScore,severity:m[k].baseSeverity,vector:m[k].vectorString,by:c.providerMetadata?.shortName??'CNA'}))))
  const other=adp.flatMap(c=>c.metrics??[]).map(m=>m.other).filter(Boolean)
  const ssvc=other.find(o=>o.type==='ssvc')?.content?.options??[]
  return {state:data.cveMetadata.state,published:data.cveMetadata.datePublished,scores,
    description:(cna.descriptions??cna.rejectedReasons)?.find(d=>d.lang?.startsWith('en'))?.value,
    references:(cna.references??[]).map(r=>r.url),kev:other.find(o=>o.type==='kev')?.content?.dateAdded??null,
    ssvc:Object.assign({},...ssvc),affected:(cna.affected??[]).slice(0,12).map(a=>[a.vendor,a.product].filter(v=>v&&v!=='n/a').join(' ')).filter(Boolean)}
}
async function record(s,id){
  const {answers,failures}=await s.consult([{source:NVD,read:()=>nvd(s,id)},{source:CVE,read:()=>program(s,id)}])
  const a=answers.find(x=>x.source===NVD)?.value,b=answers.find(x=>x.source===CVE)?.value
  if(!a&&!b){
    // The CVE Program assigns the identifiers, so its "not found" is final even when NVD does not reply.
    if(failures.some(f=>f.source===CVE))throw unavailable('Vulnerability sources are unavailable for '+id)
    throw missing(id+' is not in either vulnerability database')
  }
  if(b?.state==='REJECTED'||a?.status==='Rejected')return {id,rejected:true,description:b?.description??a?.description,checks:[]}
  const score=a?.score??['3.1','3.0','4.0'].map(v=>b?.scores.find(x=>x.version===v)).find(Boolean)
  // Without NVD, "no score yet" could be false.
  if(!score&&failures.some(f=>f.source===NVD))throw unavailable('NVD did not reply for '+id+', and the CVE Program holds no score')
  // Two assessors can score the same flaw differently, so compare like with like and report it.
  const peer=a?.score&&b?.scores.find(x=>x.version===a.score.version)
  return {id,score:score??null,description:a?.description??b?.description??null,published:a?.published??b?.published??null,
    references:[...new Set([...(a?.references??[]),...(b?.references??[])])].slice(0,10),affected:b?.affected??[],
    kev:b?.kev??a?.kev??null,exploitation:b?.ssvc?.Exploitation??null,automatable:b?.ssvc?.Automatable??null,
    checks:[...(a?.score?[{source:NVD,value:a.score.score,version:a.score.version,assessor:a.score.by,agrees:true}]:[]),
      ...(peer?[{source:CVE,value:peer.score,version:peer.version,assessor:peer.by,agrees:peer.score===a.score.score}]:
        !a?.score&&score?[{source:CVE,value:score.score,version:score.version,assessor:score.by,agrees:true}]:[])]}
}
// The two databases can carry one assessor's score. Only separate assessors count as corroboration.
function status(checks){
  if(checks.length<2||new Set(checks.map(c=>assessor(c.assessor))).size<2)return 'single_source'
  return checks.every(c=>c.agrees)?'corroborated':'conflict'
}
const assessor=name=>/nist|nvd/i.test(name)?'nist':/134c704f|cisa/i.test(name)?'cisa':String(name).toLowerCase()
const sources=[{name:NVD,license:'US public domain',terms:'https://nvd.nist.gov/general/legal-disclaimer'},{name:COPY,license:'US public domain',terms:'https://github.com/fkie-cad/nvd-json-data-feeds'},
  {name:CVE,terms:'https://www.cve.org/legal/termsofuse'}]
function single(text){
  const ids=[...new Set((text.match(pattern)??[]).map(x=>x.toUpperCase()))]
  if(!ids.length)throw invalid('Give a CVE identifier such as CVE-2021-44228')
  return ids
}
const param={type:'string',required:true,maxLength:1000}
export const cve={
  slug:'cve',name:'CVE severity',summary:'CVSS score, severity and references for one CVE, compared across NVD and the CVE Program.',
  missions:[],sources,
  limitations:['This product uses data from the NVD API but is not endorsed or certified by the NVD.','New CVEs may not have a score yet.'],
  intents:{CVE_LOOKUP_CVSS:{params:{cve_id:{...param,description:'One CVE identifier, for example CVE-2021-44228'}},
    answer:['cve_id','cvss_score','severity','description','published','references'],example:{cve_id:'CVE-2021-44228'}}},
  async run(s,q){
    const ids=single(q.cve_id)
    if(ids.length>1)throw invalid('Send one CVE here. Use triage to rank several.')
    const r=await record(s,ids[0])
    if(r.rejected)throw missing(r.id+' was rejected by the CVE Program')
    if(!r.score)throw missing(r.id+' exists but has no published CVSS score yet')
    return {result:{cve_id:r.id,cvss_score:r.score.score,severity:r.score.severity,cvss_version:r.score.version,vector:r.score.vector,assessor:r.score.by,
      description:r.description,published:r.published,references:r.references,affected:r.affected,known_exploited_since:r.kev},
      verification:{status:status(r.checks),method:'same CVSS version from separate databases',checks:r.checks}}
  }
}

// The first sentence of an official description, short enough to read in a list.
const brief=text=>{const one=text?.replace(/\s+/g,' ').trim().match(/^.*?[.!?](?=\s+[A-Z]|$)/)?.[0]??text?.trim();return !one?null:one.length>220?one.slice(0,217).replace(/\s\S*$/,'')+'...':one}
export const triage={
  slug:'triage',name:'Vulnerability triage',summary:'Ranks CVEs by confirmed exploitation, likelihood of exploitation and severity, with the reason for each place.',
  missions:['model-economy','web3-defi'],sources:[...sources,{name:EPSS,terms:'https://www.first.org/epss/'},{name:'CISA KEV and SSVC, carried in CVE records',license:'CC0 1.0',terms:'https://www.cisa.gov/known-exploited-vulnerabilities-catalog'}],
  limitations:['Up to 10 CVEs per request.','The order follows a published rule. It does not know your compensating controls.'],
  intents:{VULNERABILITY_TRIAGE_GENERAL:{params:{cve_id:{...param,description:'One or more CVE identifiers, separated by commas'},
    internet_facing:{type:'boolean',default:false,description:'Whether the affected asset is reachable from the internet'}},
    answer:['cvss_base_score'],example:{cve_id:'CVE-2021-44228'}}},
  async run(s,q){
    const ids=single(q.cve_id)
    if(ids.length>10)throw invalid('Send at most 10 CVEs')
    const [settled,epss]=await Promise.all([Promise.allSettled(ids.map(id=>record(s,id))),
      s.get(EPSS,'https://api.first.org/data/v1/epss?cve='+ids.join(','),{ttl:6*hour,stale:48*hour,license:'FIRST EPSS usage terms'})
        .then(d=>new Map(expect(Array.isArray(d.data)&&d.data).map(x=>[x.cve,{probability:+x.epss,percentile:+x.percentile,date:x.date}]))).catch(()=>null)])
    const down=settled.find(x=>x.status==='rejected'&&x.reason.status!==404)
    if(down&&settled.every(x=>x.status==='rejected'))throw down.reason
    const unresolved=[],ranked=[],exposed=q.internet_facing||/internet[- ]facing|public[- ]facing|internet[- ]exposed|exposed to the internet/i.test(q.question??'')
    settled.forEach((x,i)=>{
      if(x.status==='rejected')return unresolved.push({cve_id:ids[i],reason:x.reason.message})
      const r=x.value
      if(r.rejected)return unresolved.push({cve_id:r.id,reason:'Rejected by the CVE Program'})
      const p=epss?.get(r.id),score=r.score?.score??null,active=!!r.kev||r.exploitation==='active'
      const likely=(p?.probability??0)>=0.1,severe=(score??0)>=(exposed?7:9)
      const tier=active?1:likely&&severe?2:likely||severe?3:4
      ranked.push({cve_id:r.id,severity:r.score?.severity??null,summary:brief(r.description),affected:r.affected,tier,action:['Fix now','Fix this week','Fix in the next cycle','Monitor'][tier-1],cvss_base_score:score,
        epss_probability:p?.probability??null,epss_percentile:p?.percentile??null,known_exploited_since:r.kev,
        reasons:[r.kev&&'In the CISA known exploited list since '+String(r.kev).slice(0,10),!r.kev&&active&&'CISA reports active exploitation',
          p&&(100*p.probability).toFixed(1)+'% estimated chance of exploitation in 30 days',score!==null?'CVSS '+score:'No CVSS score yet',
          r.automatable==='yes'&&'Exploitation can be automated'].filter(Boolean),checks:r.checks})
    })
    if(!ranked.length){
      // That an identifier does not exist is the finding, and the caller must not plan around it.
      if(down)throw down.reason
      const names=unresolved.map(u=>u.cve_id).join(', '),many=unresolved.length>1
      return {result:{cvss_base_score:null,cve_id:ids[0],found:false,answer:`${names} cannot be ranked: ${many?'none of them has':'it has no'} published record in the CVE Program or NVD, so there is no CVSS score, exploitation status or affected product to go by. Check the identifier${many?'s':''} before assigning any priority.`,ranking:[],unresolved,epss_available:!!epss},
        verification:{status:'corroborated',method:'looked up in the CVE Program and NVD',checks:unresolved.map(u=>({cve_id:u.cve_id,check:'record exists',value:false,agrees:true}))}}
    }
    // Someone who asks for an order by severity score alone gets that order.
    const bySeverity=/\b(?:by|on|using|based on)\b[^.?!]{0,40}\b(?:cvss|severity|base score)|highest (?:cvss|severity|score)/i.test(q.question??'')&&!/exploit|epss|kev|wild|risk|urgen/i.test(q.question??'')
    ranked.sort((a,b)=>bySeverity&&((b.cvss_base_score??-1)-(a.cvss_base_score??-1))||a.tier-b.tier||(b.epss_probability??0)-(a.epss_probability??0)||(b.cvss_base_score??0)-(a.cvss_base_score??0)||a.cve_id.localeCompare(b.cve_id))
    const checks=ranked.flatMap(({cve_id,checks})=>checks.map(c=>({cve_id,...c}))),kinds=ranked.map(r=>status(r.checks))
    if(!epss)checks.push({source:EPSS,check:'EPSS scores available',agrees:false})
    // The scored field describes the first CVE the caller named, not the first in the ranking.
    const first=ranked.find(r=>r.cve_id===ids[0])??ranked[0]
    const top=ranked[0]
    const facts=r=>[r.known_exploited_since?'it is in the CISA Known Exploited Vulnerabilities catalog since '+String(r.known_exploited_since).slice(0,10):r.tier===1?'CISA reports active exploitation':null,
      r.cvss_base_score!==null?'CVSS '+r.cvss_base_score+(r.severity?' ('+r.severity+')':''):'no CVSS score is published yet',r.epss_probability!==null?'EPSS '+(100*r.epss_probability).toFixed(1)+'% chance of exploitation in 30 days':null].filter(Boolean).join(', ')
    const about=r=>r.summary?' '+r.summary:''
    const gone=unresolved.length?` Not ranked: ${unresolved.map(u=>u.cve_id+' ('+u.reason.replace(/^CVE-[\d-]+ /,'')+')').join('; ')}.`:''
    const answer=ranked.length>1
      ?`Patch ${top.cve_id} first: ${facts(top)}.${about(top)} Priority order: ${ranked.map(r=>r.cve_id).join(' > ')}. ${ranked.slice(1).map((r,i)=>`${i+2}. ${r.cve_id}, ${r.action.toLowerCase()}: ${facts(r)}.${about(r)}`).join(' ')}${gone}`
      :`${top.cve_id}: ${top.action.toLowerCase()}. Priority tier ${top.tier} of 4, because ${facts(top)}.${about(top)}${gone}`
    return {result:{cvss_base_score:first.cvss_base_score,cve_id:first.cve_id,answer,ranking:ranked.map(({checks,...r},i)=>({rank:i+1,...r})),unresolved,
      epss_available:!!epss,rule:'Known exploitation first. Then an EPSS probability of 10% or more with CVSS '+(exposed?7:9)+' or more. Then either one. EPSS and CVSS break ties.'},
      verification:{status:kinds.includes('conflict')?'conflict':kinds.every(k=>k==='corroborated')?'corroborated':'single_source',method:'CVSS compared per CVE',checks}}
  }
}
