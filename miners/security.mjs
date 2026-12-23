import {expect,invalid,missing,unavailable} from './kernel.mjs'
const hour=3600000
const pattern=/CVE-\d{4}-\d{4,}/gi
const NVD='NIST National Vulnerability Database',CVE='CVE Program',EPSS='FIRST EPSS'

async function nvd(s,id){
  const data=await s.get(NVD,'https://services.nvd.nist.gov/rest/json/cves/2.0?cveId='+id,
    {ttl:6*hour,stale:72*hour,timeout:12000,burst:5,window:31000,gap:0,limit:3000000,retries:1,license:'US public domain'})
  const c=data.vulnerabilities?.[0]?.cve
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
    ssvc:Object.assign({},...ssvc),affected:(cna.affected??[]).slice(0,8).map(a=>[a.vendor,a.product].filter(Boolean).join(' '))}
}
async function record(s,id){
  const {answers,failures}=await s.consult([{source:NVD,read:()=>nvd(s,id)},{source:CVE,read:()=>program(s,id)}])
  const a=answers.find(x=>x.source===NVD)?.value,b=answers.find(x=>x.source===CVE)?.value
  if(!a&&!b){
    if(failures.length)throw unavailable('Vulnerability sources are unavailable for '+id)
    throw missing(id+' is not in either vulnerability database')
  }
  if(b?.state==='REJECTED'||a?.status==='Rejected')return {id,rejected:true,description:b?.description??a?.description,checks:[]}
  const score=a?.score??['3.1','3.0','4.0'].map(v=>b?.scores.find(x=>x.version===v)).find(Boolean)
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
const sources=[{name:NVD,license:'US public domain',terms:'https://nvd.nist.gov/general/legal-disclaimer'},
  {name:CVE,terms:'https://www.cve.org/legal/termsofuse'}]
function single(text){
  const ids=[...new Set((text.match(pattern)??[]).map(x=>x.toUpperCase()))]
  if(!ids.length)throw invalid('Give a CVE identifier such as CVE-2021-44228')
  return ids
}
const param={type:'string',required:true,maxLength:1000}
export const cve={
  slug:'cve',name:'CVE severity',summary:'CVSS score, severity and references for one CVE, compared across NVD and the CVE Program.',
  missions:['web3-defi','model-economy'],sources,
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

export const triage={
  slug:'triage',name:'Vulnerability triage',summary:'Ranks CVEs by confirmed exploitation, likelihood of exploitation and severity, with the reason for each place.',
  missions:['model-economy','web3-defi'],sources:[...sources,{name:EPSS,terms:'https://www.first.org/epss/'},{name:'CISA KEV and SSVC, carried in CVE records',license:'CC0 1.0',terms:'https://www.cisa.gov/known-exploited-vulnerabilities-catalog'}],
  limitations:['Up to 10 CVEs per request.','The order follows a published rule. It does not know your compensating controls.'],
  intents:{VULNERABILITY_TRIAGE_GENERAL:{params:{cve_id:{...param,description:'One or more CVE identifiers, separated by commas'},
    internet_facing:{type:'boolean',default:false,description:'Whether the affected asset is reachable from the internet'}},
    answer:['cvss_base_score'],example:{cve_id:'CVE-2021-44228, CVE-2024-3094, CVE-2019-0708',internet_facing:true}}},
  async run(s,q){
    const ids=single(q.cve_id)
    if(ids.length>10)throw invalid('Send at most 10 CVEs')
    const [settled,epss]=await Promise.all([Promise.allSettled(ids.map(id=>record(s,id))),
      s.get(EPSS,'https://api.first.org/data/v1/epss?cve='+ids.join(','),{ttl:6*hour,stale:48*hour,license:'FIRST EPSS usage terms'})
        .then(d=>new Map(expect(Array.isArray(d.data)&&d.data).map(x=>[x.cve,{probability:+x.epss,percentile:+x.percentile,date:x.date}]))).catch(()=>null)])
    if(settled.every(x=>x.status==='rejected'))throw settled[0].reason
    const unresolved=[],ranked=[]
    settled.forEach((x,i)=>{
      if(x.status==='rejected')return unresolved.push({cve_id:ids[i],reason:x.reason.message})
      const r=x.value
      if(r.rejected)return unresolved.push({cve_id:r.id,reason:'Rejected by the CVE Program'})
      const p=epss?.get(r.id),score=r.score?.score??null,active=!!r.kev||r.exploitation==='active'
      const likely=(p?.probability??0)>=0.1,severe=(score??0)>=(q.internet_facing?7:9)
      const tier=active?1:likely&&severe?2:likely||severe?3:4
      ranked.push({cve_id:r.id,tier,action:['Fix now','Fix this week','Fix in the next cycle','Monitor'][tier-1],cvss_base_score:score,
        epss_probability:p?.probability??null,epss_percentile:p?.percentile??null,known_exploited_since:r.kev,
        reasons:[r.kev&&'In the CISA known exploited list since '+String(r.kev).slice(0,10),!r.kev&&active&&'CISA reports active exploitation',
          p&&(100*p.probability).toFixed(1)+'% estimated chance of exploitation in 30 days',score!==null?'CVSS '+score:'No CVSS score yet',
          r.automatable==='yes'&&'Exploitation can be automated'].filter(Boolean),checks:r.checks})
    })
    if(!ranked.length)throw missing('None of these CVEs has a usable record')
    ranked.sort((a,b)=>a.tier-b.tier||(b.epss_probability??0)-(a.epss_probability??0)||(b.cvss_base_score??0)-(a.cvss_base_score??0)||a.cve_id.localeCompare(b.cve_id))
    const checks=ranked.flatMap(({cve_id,checks})=>checks.map(c=>({cve_id,...c}))),kinds=ranked.map(r=>status(r.checks))
    // The scored field describes the first CVE the caller named, not the first in the ranking.
    const first=ranked.find(r=>r.cve_id===ids[0])??ranked[0]
    return {result:{cvss_base_score:first.cvss_base_score,cve_id:first.cve_id,ranking:ranked.map(({checks,...r},i)=>({rank:i+1,...r})),unresolved,
      epss_available:!!epss,rule:'Known exploitation first. Then an EPSS probability of 10% or more with CVSS '+(q.internet_facing?7:9)+' or more. Then either one. EPSS and CVSS break ties.'},
      verification:{status:kinds.includes('conflict')?'conflict':kinds.every(k=>k==='corroborated')?'corroborated':'single_source',method:'CVSS compared per CVE',checks}}
  }
}

// A minimal DNS question in wire format (RFC 8484), because Quad9 serves JSON only on a non-standard port.
function question(host){
  const labels=host.split('.').flatMap(l=>[l.length,...Buffer.from(l)])
  return Buffer.from([0,0,1,0,0,1,0,0,0,0,0,0,...labels,0,0,1,0,1]).toString('base64url')
}
const dns={ttl:600000,limit:65535,gap:50}
const resolvers={
  // Quad9 answers a blocked name with NXDOMAIN and an empty authority section. A name that is really missing carries an SOA record.
  'Quad9 filtered DNS':async(s,source,host)=>{
    const r=await s.get(source,'https://dns.quad9.net/dns-query?dns='+question(host),{...dns,binary:true,accept:'application/dns-message',
      parse:b=>({code:expect(b.length>=12&&b,'Short DNS answer')[3]&15,authority:b[8]*256+b[9]})})
    expect([0,3].includes(r.code),'Resolver error')
    return r.code===3&&r.authority===0
  },
  'Cloudflare security DNS':async(s,source,host)=>{
    const d=await s.get(source,'https://security.cloudflare-dns.com/dns-query?type=A&name='+encodeURIComponent(host),{...dns,accept:'application/dns-json'})
    expect([0,3].includes(d.Status),'Resolver error')
    return (d.Answer??[]).some(a=>a.type===1&&a.data==='0.0.0.0')
  }
}
export const urlcheck={
  slug:'urlcheck',name:'Link reputation',summary:'Checks a link’s domain against two independent security blocklists.',
  missions:['consumer-platform','consumer-automation'],
  sources:[{name:'Quad9 filtered DNS',terms:'https://quad9.net/service/terms-of-service/'},{name:'Cloudflare security DNS',terms:'https://www.cloudflare.com/website-terms/'},{name:'Google Public DNS',terms:'https://developers.google.com/speed/public-dns/terms'}],
  limitations:['Checks the domain, not the page. A clean result does not prove that a page is safe.','The link itself is never opened.'],
  intents:{URL_SAFE_GENERAL:{params:{url:{type:'string',required:true,maxLength:2000,description:'Link or domain to check'}},
    answer:['url','verdict','detections','summary'],example:{url:'https://example.com/login'}}},
  async run(s,q){
    let host
    try{host=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(q.url)?q.url:'https://'+q.url).hostname.toLowerCase().replace(/\.$/,'')}catch{throw invalid('That is not a valid link')}
    if(!host.includes('.')||/^[\d.]+$|:|\.(local|internal|localhost|home|lan|onion)$/.test(host))throw invalid('Give a public domain name, not an address or private host')
    const plain=await s.get('Google Public DNS','https://dns.google/resolve?type=A&name='+encodeURIComponent(host),{...dns,accept:'application/dns-json'})
    if(plain.Status===3)return {result:{url:q.url,domain:host,verdict:'unresolvable',detections:0,flagged_by:[],summary:host+' does not exist in public DNS, so blocklists cannot be compared.'},
      verification:{status:'single_source',method:'public DNS lookup',checks:[]}}
    if(plain.Status!==0)throw unavailable('Public DNS could not resolve this domain')
    const {answers}=await s.consult(Object.entries(resolvers).map(([source,check])=>({source,read:async()=>({blocked:await check(s,source,host)})})))
    if(!answers.length)throw unavailable('Security resolvers are unavailable')
    const flagged=answers.filter(a=>a.value.blocked).map(a=>a.source),both=answers.length===2
    return {result:{url:q.url,domain:host,verdict:flagged.length===2?'malicious':flagged.length?'suspicious':'not_listed',detections:flagged.length,flagged_by:flagged,
      summary:flagged.length?host+' is blocked by '+flagged.join(' and ')+'.':host+' is not on the blocklists of '+answers.map(a=>a.source).join(' or ')+'.'},
      verification:{status:!both?'single_source':flagged.length===1?'conflict':'corroborated',method:'filtered DNS answers compared with public DNS',
        checks:answers.map(a=>({source:a.source,value:a.value.blocked?'blocked':'not blocked',agrees:!both||flagged.length!==1}))}}
  }
}
