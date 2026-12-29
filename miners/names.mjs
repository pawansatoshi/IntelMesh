// DNS records, asked of two independent public resolvers.
import {domainToASCII} from 'node:url'
import {expect,invalid} from './kernel.mjs'
const CF='Cloudflare 1.1.1.1',GOOGLE='Google Public DNS'
const resolvers={[CF]:'https://cloudflare-dns.com/dns-query',[GOOGLE]:'https://dns.google/resolve'}
const types={A:1,AAAA:28,CNAME:5,MX:15,NS:2,TXT:16,SOA:6,CAA:257,SRV:33,PTR:12}
const outcomes={0:'NOERROR',2:'SERVFAIL',3:'NXDOMAIN',5:'REFUSED'}
// Resolvers differ in quoting, letter case and trailing dots. Compare the value, not the notation.
function tidy(type,data){
  if(type==='TXT')return /^".*"$/s.test(data)?data.slice(1,-1).replace(/" ?"/g,'').replace(/\\(["\\])/g,'$1'):data
  if(type==='CAA')return data
  return data.toLowerCase().replace(/(?<=.)\.$/,'')
}
function read(type,d){
  expect(d&&Number.isInteger(d.Status)&&(d.Answer===undefined||Array.isArray(d.Answer)))
  const mine=(d.Answer??[]).filter(a=>a.type===types[type])
  return {status:outcomes[d.Status]??'RCODE '+d.Status,signed:d.AD===true,ttl:mine.length?Math.min(...mine.map(a=>a.TTL)):null,
    records:[...new Set(mine.map(a=>tidy(type,String(a.data))))].sort()}
}
export const dns={
  slug:'dns',name:'DNS record check',summary:'Whether a domain has a DNS record of one type, and its values, compared across two independent resolvers.',
  missions:[],
  sources:[{name:CF,terms:'https://developers.cloudflare.com/1.1.1.1/terms-of-use/'},{name:GOOGLE,terms:'https://developers.google.com/speed/public-dns/terms'}],
  limitations:['Large sites give different addresses to different resolvers, so differing addresses are listed and not treated as an error.','A resolver may hold an old answer until its time to live runs out.','When a domain’s setup is broken, resolvers answer SERVFAIL. That counts as no usable record.'],
  intents:{DNS_RECORD_LOOKUP_GENERAL:{params:{
    name:{type:'string',required:true,minLength:3,maxLength:253,description:'Domain name, for example example.com or _dmarc.example.com. For PTR, an IPv4 address also works.'},
    record_type:{type:'string',required:true,maxLength:5,pattern:new RegExp('^('+Object.keys(types).join('|')+')$','i'),description:'One of: '+Object.keys(types).join(', ')},
    expected:{type:'string',maxLength:1000,description:'Optional. A value the record should contain. Send it to get a verdict.'}},
    answer:['has_record'],example:{name:'cloudflare.com',record_type:'MX'}}},
  async run(s,q){
    const type=q.record_type.toUpperCase(),given=q.name.trim().replace(/^https?:\/\/([^/?#:]+).*$/i,'$1').replace(/\.$/,'')
    // Reverse records are filed under the address written backwards.
    const ip=type==='PTR'&&given.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/),name=ip&&ip.slice(1).every(n=>+n<256)?ip.slice(1).reverse().map(Number).join('.')+'.in-addr.arpa':domainToASCII(given).toLowerCase()
    if(name.length>253||!/^(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(name))throw invalid('Send a domain name such as example.com, without a path')
    const {answers,failures}=await s.consult(Object.entries(resolvers).map(([source,url])=>({source,
      read:async()=>read(type,await s.get(source,url+'?'+new URLSearchParams({name,type}),{ttl:30000,stale:300000,timeout:5000,gap:20,accept:'application/dns-json'}))})),{quorum:2})
    if(!answers.length)throw failures[0].error
    // SERVFAIL can be a passing fault at one resolver. A definite answer from the other one stands.
    const definite=answers.filter(a=>['NOERROR','NXDOMAIN'].includes(a.value.status)),held=definite.find(a=>a.value.records.length)??definite[0]??answers[0]
    const has=held.value.records.length>0,records=[...new Set(answers.flatMap(a=>a.value.records))].sort()
    const checks=answers.map(({source,value:v})=>({source,has_record:v.records.length>0,status:v.status,records:v.records.slice(0,30),agrees:(v.records.length>0)===has&&v.status===held.value.status}))
    const same=answers.length>1&&answers.every(a=>a.value.records.join('\n')===answers[0].value.records.join('\n'))
    const want=q.expected&&tidy(type,q.expected.trim()).toLowerCase(),expOk=want?records.some(r=>r.toLowerCase().includes(want)):null
    const kind={TXT:'TXT',MX:'MX (mail server)',NS:'NS (name server)',A:'A (IPv4)',AAAA:'AAAA (IPv6)'}[type]??type,listed=records.slice(0,25).join(type==='TXT'?' | ':', ')+(records.length>25?' and '+(records.length-25)+' more':''),who=answers.map(a=>a.source).join(' and ')
    const answer=has?`${expOk===null?'Yes':expOk?'Yes, the expected value is there':'No, the expected value is not there'}. ${name} has ${records.length} ${kind} record${records.length>1?'s':''}: ${listed}. TTL ${held.value.ttl} seconds. Checked with ${who}.`
      :`No. ${name} has no ${kind} record. ${held.value.status==='NXDOMAIN'?'The domain name does not exist (NXDOMAIN)':held.value.status==='NOERROR'?'The domain exists, but nothing is published for this record type (NOERROR, empty answer)':'The resolvers answered '+held.value.status}. Checked with ${who}.`
    return {result:{has_record:has,name,record_type:type,answer,records:records.slice(0,60),record_count:records.length,ttl_seconds:held.value.ttl,response_code:held.value.status,dnssec_validated:answers.every(a=>a.value.signed),
      identical_values:answers.length>1?same:null,...(want?{expected_found:expOk}:{})},
      verification:{status:answers.length<2?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'same question to two independent resolvers',checks}}
  }
}
