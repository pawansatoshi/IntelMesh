// Whether a website's TLS certificate is valid, read from the certificate that the server itself presents.
import {createHash,randomBytes,X509Certificate} from 'node:crypto'
import {domainToASCII} from 'node:url'
import {invalid,missing,unavailable} from './kernel.mjs'
import {roots} from './data/roots.mjs'
const SERVER='The website’s own server',STORE='Mozilla root certificate list',day=86400000
const two=n=>[n>>8&255,n&255],three=n=>[n>>16&255,...two(n)]
// A TLS 1.2 greeting. That version sends the certificates in the open, so reading them needs no encryption.
export function greeting(host,random=randomBytes(32)){
  const name=[...Buffer.from(host)],ext=(type,body)=>[...two(type),...two(body.length),...body],list=ids=>ids.flatMap(two)
  const suites=list([0xc02b,0xc02f,0xc02c,0xc030,0xcca9,0xcca8,0xc009,0xc013,0xc00a,0xc014,0x009c,0x009d,0x002f,0x0035,0x000a])
  const groups=list([29,23,24,25]),kinds=list([0x0403,0x0503,0x0603,0x0804,0x0805,0x0806,0x0401,0x0501,0x0601,0x0203,0x0201])
  const extensions=[...ext(0,[...two(name.length+3),0,...two(name.length),...name]),...ext(10,[...two(groups.length),...groups]),...ext(11,[1,0]),...ext(13,[...two(kinds.length),...kinds]),...ext(23,[]),...ext(0xff01,[0])]
  const body=[3,3,...random,0,...two(suites.length),...suites,1,0,...two(extensions.length),...extensions]
  return Uint8Array.from([22,3,1,...two(body.length+4),1,...three(body.length),...body])
}
// The certificates in what the server sent so far: a list, null when more bytes are needed, or an error when it declined.
export function presented(bytes){
  const parts=[]
  for(let i=0;i+5<=bytes.length;){
    const type=bytes[i],size=bytes.readUInt16BE(i+3)
    if(type===21&&i+7<=bytes.length)throw Object.assign(new Error('declined'),{alert:bytes[i+6]})
    if(type!==22)throw new Error('not TLS')
    if(i+5+size>bytes.length){parts.push(bytes.subarray(i+5));break}
    parts.push(bytes.subarray(i+5,i+5+size));i+=5+size
  }
  const flow=Buffer.concat(parts)
  for(let i=0;i+4<=flow.length;){
    const size=flow.readUIntBE(i+1,3)
    if(i+4+size>flow.length)return null
    if(flow[i]===11){
      const out=[],end=i+4+size
      for(let j=i+7;j+3<=end;){const n=flow.readUIntBE(j,3);out.push(Buffer.from(flow.subarray(j+3,j+3+n)));j+=3+n}
      return out
    }
    i+=4+size
  }
  return null
}
async function socket(host){
  const edge=await import('cloudflare:sockets').catch(()=>null)
  if(edge)return edge.connect({hostname:host,port:443},{secureTransport:'off',allowHalfOpen:false})
  const {connect}=await import('node:net'),{Duplex}=await import('node:stream'),plain=connect(443,host)
  const {readable,writable}=Duplex.toWeb(plain)
  return {readable,writable,close:async()=>plain.destroy()}
}
async function ask(host){
  const line=await socket(host),reader=line.readable.getReader()
  let timer
  try{
    return await Promise.race([new Promise((_,fail)=>{timer=setTimeout(()=>fail(new Error('timeout')),10000)}),(async()=>{
      const writer=line.writable.getWriter();await writer.write(greeting(host));writer.releaseLock()
      let bytes=Buffer.alloc(0)
      for(;;){
        const {done,value}=await reader.read()
        if(done)throw new Error('closed')
        bytes=Buffer.concat([bytes,Buffer.from(value)])
        if(bytes.length>200000)throw new Error('too much data')
        const list=presented(bytes);if(list)return list
      }
    })()])
  }finally{clearTimeout(timer);reader.cancel().catch(()=>{});Promise.resolve(line.close()).catch(()=>{})}
}
// A second opinion: whether an ordinary HTTPS client accepts the site. Edge hosts report a refused certificate as status 525 or 526.
async function accepted(host){
  try{
    const r=await fetch('https://'+host+'/',{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(8000)})
    return [525,526].includes(r.status)?false:r.status>=520&&r.status<=530?null:true
  }catch(error){return /CERT|SELF_SIGNED|ALTNAME|UNABLE_TO/.test(error?.cause?.code??'')?false:null}
}
let trusted
// Reading 116 certificates takes too long for one request, so only those with the right name are read.
const anchors=()=>trusted??={rows:Map.groupBy(roots.map(r=>r.split('\t')),r=>r[0]),get(name){return (this.rows.get(name.replaceAll('\n','|'))??[]).map(r=>new X509Certificate(Buffer.from(r[1],'base64')))}}
const signed=(c,by)=>{try{return c.verify(by.publicKey)}catch{return false}}
const field=(text,key)=>text?.split('\n').find(l=>l.startsWith(key+'='))?.slice(key.length+1)??null
// The checks a browser makes, except revocation.
export function judge(host,list,now,store=anchors()){
  const chain=list.map(b=>new X509Certificate(b)),leaf=chain[0],from=Date.parse(leaf.validFrom),to=Date.parse(leaf.validTo),faults=[]
  if(now>to)faults.push('it expired on '+new Date(to).toISOString().slice(0,10))
  if(now<from)faults.push('it is not valid before '+new Date(from).toISOString().slice(0,10))
  if(!leaf.checkHost(host))faults.push('it was issued for '+((leaf.subjectAltName??field(leaf.subject,'CN')??'another name').replace(/DNS:/g,'').split(', ').slice(0,3).join(', '))+', not for '+host)
  const live=c=>now>=Date.parse(c.validFrom)&&now<=Date.parse(c.validTo)
  // Walk from the site's certificate up to an authority in the list. Servers may send extra or unordered certificates.
  let root=null
  const seen=new Set(),walk=c=>{
    if(seen.has(c.fingerprint256)||seen.size>10)return
    seen.add(c.fingerprint256)
    root??=(store.get(c.issuer)??[]).find(r=>live(r)&&signed(c,r))??null
    if(!root)for(const next of chain)if(next!==c&&next.ca&&next.subject===c.issuer&&live(next)&&signed(c,next))walk(next)
  }
  walk(leaf)
  const own=leaf.subject===leaf.issuer&&signed(leaf,leaf)
  if(!root)faults.push(own?'it is self-signed, so no certificate authority vouches for it':'its chain does not lead to a certificate authority that Mozilla trusts')
  return {valid:!faults.length,faults,trusted:!!root,self_signed:own,from,to,issuer:field(leaf.issuer,'O')??field(leaf.issuer,'CN'),subject:field(leaf.subject,'CN'),names:(leaf.subjectAltName??'').split(', ').filter(n=>n.startsWith('DNS:')).map(n=>n.slice(4)),root:root?field(root.subject,'CN')??field(root.subject,'O'):null}
}
export const certificate={
  slug:'certificate',name:'Website certificate check',summary:'Whether a website’s TLS certificate is currently valid and trusted, read from the server itself.',
  missions:[],sources:[{name:SERVER,terms:'https://www.rfc-editor.org/rfc/rfc5246'},{name:STORE,license:'MPL 2.0',terms:'https://www.mozilla.org/MPL/2.0/'}],
  limitations:['Revocation is not checked.','Port 443 only. A valid certificate does not show that a site is honest.'],
  intents:{SSL_VERIFICATION_CERT:{params:{host:{type:'string',required:true,minLength:3,maxLength:300,description:'Host name of the website, for example example.com'}},
    answer:['certificate_valid'],example:{host:'github.com'}}},
  async run(s,q,options={}){
    const host=domainToASCII(q.host.trim().replace(/^[a-z]+:\/\//i,'').replace(/[/?#].*$/,'').replace(/:443$/,'').replace(/\.$/,'')).toLowerCase()
    if(!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(host)||/\.(?:local|internal|localhost|lan|home|corp|arpa|onion)$/.test(host))throw invalid('Send a public host name such as example.com')
    const began=s.now(),second=(options.accepted??accepted)(host);let list,fault
    for(let i=0;i<3&&!list;i++)try{if(i)await new Promise(r=>setTimeout(r,500*i));list=await(options.certificates??ask)(host)}catch(error){fault=error}
    s.provenance.push({source:SERVER,url:'https://'+host,license:null,retrieved_at:new Date(s.now()).toISOString(),cache:'miss',ms:s.now()-began,sha256:list?.length?createHash('sha256').update(list[0]).digest('hex'):null,ok:!!list?.length,...(list?.length?{}:{error:'source_unreachable'})})
    const client=await second
    // Some networks, Cloudflare's own among them, can't be reached for a direct reading. An accepted connection still settles the question.
    if(!list?.length&&client!==null)return {result:{certificate_valid:client,host,answer:client?`Yes. An HTTPS client accepted the TLS certificate of ${host}, so it is current, matches the name and is trusted. Its issuer and expiry date could not be read.`:`No. An HTTPS client refused the TLS certificate of ${host}. The reason could not be read.`,
      reasons:[],issuer:null,subject:null,names:[],valid_from:null,valid_to:null,days_left:null,self_signed:null,trusted_root:null},verification:{status:'single_source',method:'HTTPS connection to the site',checks:[{check:'HTTPS client accepts the certificate',value:client,agrees:client}]}}
    if(!list?.length)throw fault?.alert!==undefined?unavailable(host+' does not offer TLS 1.2, which this check needs to read the certificate'):unavailable('No certificate could be read from '+host+' on port 443. The site may be down, may not exist, or may refuse this service.')
    const v=judge(host,list,s.now()),end=new Date(v.to).toISOString(),left=Math.floor((v.to-s.now())/day)
    return {result:{certificate_valid:v.valid,host,
      answer:v.valid?`Yes. The TLS certificate of ${host} is valid: it was issued by ${v.issuer}, matches the host name, leads to the trusted root ${v.root} and is valid until ${end.slice(0,10)} (${left} days left). Revocation was not checked.`
        :`No. The TLS certificate of ${host} is not valid: ${v.faults.join('; ')}. Issuer: ${v.issuer}.`,
      reasons:v.faults,issuer:v.issuer,subject:v.subject,names:v.names.slice(0,20),valid_from:new Date(v.from).toISOString(),valid_to:end,days_left:left,self_signed:v.self_signed,trusted_root:v.root},
      verification:{status:client===null?'single_source':client===v.valid?'corroborated':'conflict',method:'certificate read from the server, then its dates, name and signatures checked up to a trusted root',checks:[{check:'inside its validity dates',value:end,agrees:s.now()>=v.from&&s.now()<=v.to},{check:'issued by a trusted authority',source:STORE,value:v.root,agrees:v.trusted},...(client===null?[]:[{check:'an HTTPS client accepts the certificate',value:client,agrees:client===v.valid}])]}}
  }
}
