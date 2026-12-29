import {expect,invalid,missing,unavailable} from './kernel.mjs'
import {companyWords,countryCode,countryName,nameScore,similar,words} from './text.mjs'
const hour=3600000,GLEIF='GLEIF',NO='Brønnøysund Register Centre',FR='Annuaire des Entreprises',VIES='European Commission VIES'
const line=(...parts)=>parts.flat().filter(Boolean).join(', ')
const digits=v=>String(v??'').replace(/\D/g,'')

const forms={AG:'Aktiengesellschaft',AB:'Aktiebolaget|Aktiebolag','A/S':'Aktieselskab',Oy:'Osakeyhtiö',Oyj:'Oyj',NV:'Naamloze Vennootschap',BV:'Besloten Vennootschap'}
async function gleif(s,company,country,bare=false){
  const o={ttl:hour,stale:24*hour,license:'CC0 1.0',accept:'application/vnd.api+json',absent:[404]},base='https://api.gleif.org/api/v1/lei-records'
  const shape=r=>{
    const e=r.attributes.entity,a=e.legalAddress
    return {source:GLEIF,lei:r.attributes.lei,legal_name:e.legalName.name,other_names:(e.otherNames??[]).map(n=>n.name),number:e.registeredAs,active:e.status==='ACTIVE',branch:e.category==='BRANCH',jurisdiction:e.jurisdiction??a.country,
      country:a.country,address:line(a.addressLines,a.city,a.postalCode,a.country),incorporated:e.creationDate?.slice(0,10)??null,record_updated:r.attributes.registration?.lastUpdateDate}
  }
  const lei=company.trim().toUpperCase()
  if(/^[A-Z0-9]{18}\d\d$/.test(lei)){
    const d=await s.get(GLEIF,base+'/'+lei,o)
    return d?.data?[shape(d.data)]:[]
  }
  const query=async filter=>{
    const p=new URLSearchParams({'page[size]':'15',...filter})
    if(country)p.set('filter[entity.legalAddress.country]',country)
    const {data}=expect(await s.get(GLEIF,base+'?'+p,o))
    return expect(Array.isArray(data)&&data).map(shape)
  }
  if(digits(company).length>=5&&/^[A-Z]{0,3}[\d .-]+$/i.test(company.trim()))return query({'filter[entity.registeredAs]':company.trim()})
  const exact=await query({'filter[entity.legalName]':company}),wanted=companyWords(company),fits=list=>list.some(r=>nameScore(wanted,companyWords(r.legal_name))>=0.97)
  if(fits(exact)&&!bare)return exact
  // Registers often hold the legal form in full: "Siemens Aktiengesellschaft", not "Siemens AG".
  const wide=company.replace(/\b(AG|AB|A\/S|Oyj?|N\.?V\.?|B\.?V\.?)(?=[\s.,]*$)|^AB(?=\s)/,f=>forms[f.replace(/\./g,'')]??f)
  const spelled=wide.includes('|')?wide.match(/\S+\|\S+/)[0].split('|').map(f=>wide.replace(/\S+\|\S+/,f)):wide===company?[]:[wide]
  const more=spelled.length?(await Promise.all(spelled.map(n=>query({'filter[entity.legalName]':n})))).flat():await query({'filter[fulltext]':company})
  return [...exact,...more.filter(r=>!exact.some(x=>x.lei===r.lei))]
}
async function norway(s,company){
  const o={ttl:hour,stale:24*hour,license:'NLOD 2.0',absent:[404,410]},base='https://data.brreg.no/enhetsregisteret/api/enheter',id=digits(company)
  const shape=e=>({source:NO,legal_name:e.navn,number:e.organisasjonsnummer,branch:e.organisasjonsform?.kode==='NUF',active:!e.slettedato&&!e.konkurs&&!e.underAvvikling&&!e.underTvangsavviklingEllerTvangsopplosning,
    country:'NO',jurisdiction:'NO',address:line(e.forretningsadresse?.adresse,e.forretningsadresse?.postnummer,e.forretningsadresse?.poststed,'NO'),incorporated:e.stiftelsesdato??e.registreringsdatoEnhetsregisteret??null})
  if(id.length===9&&!/[a-z]{2}/i.test(company)){const e=await s.get(NO,base+'/'+id,o);return e?[shape(e)]:[]}
  return ((await s.get(NO,base+'?size=10&navn='+encodeURIComponent(company),o))?._embedded?.enheter??[]).map(shape)
}
async function france(s,company){
  const d=await s.get(FR,'https://recherche-entreprises.api.gouv.fr/search?per_page=10&q='+encodeURIComponent(company),{ttl:hour,stale:24*hour,license:'Licence Ouverte 2.0'})
  return expect(Array.isArray(d.results)&&d.results).map(e=>({source:FR,legal_name:e.nom_raison_sociale??e.nom_complet,other_names:[e.nom_complet,e.sigle].filter(Boolean),number:e.siren,active:e.etat_administratif==='A',
    country:'FR',jurisdiction:'FR',address:e.siege?.adresse??null,incorporated:e.date_creation??null}))
}
const national={NO:[NO,norway],FR:[FR,france]}
export async function findCompany(s,company,country){
  const isId=/^[A-Z0-9]{18}\d\d$/i.test(company.trim())||(digits(company).length>=5&&!/\p{L}{4}/u.test(company)),wanted=companyWords(company)
  const bare=wanted.length===words(company).length,options=[{source:GLEIF,read:()=>gleif(s,company,country,bare)}]
  if(national[country])options.push({source:national[country][0],read:()=>national[country][1](s,company)})
  const {answers,failures}=await s.consult(options)
  const all=answers.flatMap(a=>a.value).map(r=>({...r,score:isId?1:Math.max(...[r.legal_name,...(r.other_names??[])].map(n=>nameScore(wanted,companyWords(n))))}))
    .filter(r=>!country||r.country===country||r.jurisdiction?.startsWith(country))
    // The full name with its legal form breaks ties between a parent and its namesakes.
    // Without a legal form, a group's companies all fit the name. The oldest is usually the parent, and the reply lists the others.
    .sort((a,b)=>b.score-a.score||(bare&&a.incorporated&&b.incorporated?a.incorporated.localeCompare(b.incorporated):0)||nameScore(words(company),words(b.legal_name))-nameScore(words(company),words(a.legal_name))||b.active-a.active)
  // A namesake with an extra word is another company: "Investor AB" is not "Beltran Investor AB". Only a short name such as "Toyota" may go on.
  const extra=r=>{
    const names=[r.legal_name,...(r.other_names??[])].map(companyWords)
    return !isId&&r.score<0.97&&!names.some(n=>n.length<=wanted.length||(wanted.length===words(company).length&&wanted.every((w,i)=>similar(w,n[i])>=0.85)))
  }
  for(let i=all.length-1;i>=0;i--)if(extra(all[i]))all[i].score=Math.min(all[i].score,0.8)
  // A foreign branch carries its parent's name. The parent is the company that was asked about, unless nothing else fits.
  const main=r=>r.score>=0.82&&!r.branch
  all.sort((a,b)=>main(b)-main(a)||b.score-a.score)
  if(!all.length||all[0].score<0.82){
    if(!answers.length)throw failures[0].error
    return {best:null,candidates:all.slice(0,5),failures}
  }
  const best=all[0]
  const peer=all.find(r=>r.source!==best.source&&(digits(r.number)&&digits(r.number)===digits(best.number)||(!digits(r.number)&&r.score>=0.97)))
  return {best,peer,candidates:all.filter(r=>r!==best&&r!==peer).slice(0,4),failures}
}
const brief=r=>({legal_name:r.legal_name,registration_id:r.number??r.lei,active:r.active,jurisdiction:r.jurisdiction,match_score:r.score,source:r.source})
export const registry={
  slug:'registry',name:'Company register lookup',summary:'Official registration details for a company, from the global LEI register and national registers.',
  missions:['institutional-markets','legal','asset-management','business-commerce'],
  sources:[{name:GLEIF,license:'CC0 1.0',terms:'https://www.gleif.org/en/meta/lei-data-terms-of-use'},{name:NO,license:'NLOD 2.0',terms:'https://data.norge.no/nlod/en/2.0'},{name:FR,license:'Licence Ouverte 2.0',terms:'https://www.etalab.gouv.fr/licence-ouverte-open-licence'}],
  limitations:['Outside Norway and France, only entities with a Legal Entity Identifier are covered.','An active registration does not show financial health.'],
  intents:{CORPORATE_REGISTRY_LOOKUP_GENERAL:{params:{company:{type:'string',required:true,minLength:2,maxLength:200,description:'Company name, company number or LEI'},
    jurisdiction:{type:'string',maxLength:80,description:'Country of registration, as a name or ISO code'}},
    answer:['legal_name','registration_id','active','jurisdiction','registered_address','incorporated'],example:{company:'Equinor ASA',jurisdiction:'Norway'}}},
  async run(s,q){
    const country=q.jurisdiction?countryCode(q.jurisdiction):null
    if(q.jurisdiction&&!country)throw invalid('Jurisdiction was not recognised. Use a country name or ISO code.')
    const {best,peer,candidates}=await findCompany(s,q.company,country)
    if(!best){
      const near=candidates.map(c=>c.legal_name).slice(0,3)
      // A search that ran and found nothing is an answer, as long as it says where it looked.
      const where=[GLEIF+' (global LEI register)',...(national[country]?[national[country][0]]:[])].join(' and '),answer=`No register record found for "${q.company}"${country?' in '+countryName(country):''}. Searched ${where}.${near.length?' Closest names, which are different companies: '+near.join('; ')+'.':''} This does not prove that the company is unregistered, because many small companies have no Legal Entity Identifier. Check the ${country?countryName(country)+' national':'national or state'} register before relying on it.`
      return {result:{legal_name:null,registration_id:null,lei:null,active:null,jurisdiction:country,registered_address:null,incorporated:null,found:false,answer,other_candidates:candidates.map(brief)},verification:{status:'single_source',method:'register search with no confident match',checks:[]}}
    }
    const checks=peer?[...(digits(best.number)&&digits(peer.number)?[{check:'registration number',source:peer.source,value:peer.number,agrees:digits(peer.number)===digits(best.number)}]:[]),
      {check:'active status',source:peer.source,value:peer.active,agrees:peer.active===best.active},
      {check:'legal name',source:peer.source,value:peer.legal_name,agrees:nameScore(companyWords(peer.legal_name),companyWords(best.legal_name))>=0.9}]:[]
    // A national register is the authority for its own companies. The LEI record follows it.
    const others=candidates.filter(c=>c.score>=0.97&&c.number!==best.number&&words(q.company).length===companyWords(q.company).length).slice(0,4)
    const lead=peer&&best.source===GLEIF?peer:best,lei=best.lei??peer?.lei??null,regId=lead.number??best.lei
    const since=lead.incorporated??best.incorporated
    // The register also keeps former and trading names. The reply says so when one of those matched, because the legal name then looks like another company.
    const alias=nameScore(companyWords(q.company),companyWords(lead.legal_name))<0.82?[...(lead.other_names??[]),...(best.other_names??[])].map(n=>({n,score:nameScore(companyWords(q.company),companyWords(n))})).filter(x=>x.score>=0.82).sort((a,b)=>b.score-a.score)[0]?.n:null
    // A name in another script is given in Latin letters first, when the register holds both.
    const latin=alias&&!/\p{Script=Latin}{2}/u.test(lead.legal_name),shown=latin?`${alias} (registered as ${lead.legal_name})`:lead.legal_name
    const answer=`${alias&&!latin?`"${alias}" is another or former name of ${lead.legal_name.replace(/\.$/,"")}. `:''}${shown} is ${lead.active?'an active':'an inactive'} company registered in ${countryName(lead.country)??lead.jurisdiction}${lead.jurisdiction&&lead.jurisdiction!==lead.country?' ('+lead.jurisdiction+')':''}. Registration number: ${regId}.${lei&&lei!==regId?' LEI: '+lei+'.':''}${since?' Incorporated: '+since+'.':''}${lead.address?' Registered address: '+lead.address+'.':''} Source: ${lead.source}${peer?', confirmed by '+(lead===peer?best:peer).source:''}. ${others.length?'Other companies share this name: '+others.map(c=>c.legal_name+' ('+(countryName(c.country)??c.country)+(c.branch?', branch':'')+')').join('; ')+'. Add the legal form or country to choose one. ':''}Directors and owners are not in this record.`
    return {result:{legal_name:lead.legal_name,registration_id:regId,lei,active:lead.active,jurisdiction:lead.jurisdiction,registered_address:lead.address,
      incorporated:lead.incorporated??best.incorporated,answer,match_score:best.score,other_candidates:candidates.map(brief)},
      verification:{status:!checks.length?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'register records compared',checks}}
  }
}

// Number formats of countries whose tax registers offer no free public lookup. A number that breaks the format is wrong; one that fits is still unconfirmed.
const digitSum=(d,weights)=>weights.reduce((t,w,i)=>t+w*+d[i],0)
const formats={AE:{name:'United Arab Emirates TRN',rule:'15 digits',ok:d=>/^\d{15}$/.test(d)},GB:{name:'UK VAT number',rule:'9 or 12 digits with a check number',ok:d=>/^\d{9}(\d{3})?$/.test(d)&&[0,55].some(x=>(digitSum(d,[8,7,6,5,4,3,2])+ +d.slice(7,9)+x)%97===0)},
  CH:{name:'Swiss UID',rule:'CHE and 9 digits with a check digit',ok:d=>{const n=d.replace(/^E/,'').replace(/(MWST|TVA|IVA)$/,'');return /^\d{9}$/.test(n)&&(11-digitSum(n,[5,4,3,2,7,6,5,4])%11)%11===+n[8]}},
  AU:{name:'Australian Business Number',rule:'11 digits with check digits',ok:d=>/^\d{11}$/.test(d)&&(digitSum(d,[10,1,3,5,7,9,11,13,15,17,19])-10)%89===0},IN:{name:'Indian GSTIN',rule:'15 characters: state code, PAN, entity, Z and a check character',ok:d=>/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(d)},
  SA:{name:'Saudi VAT number',rule:'15 digits that start and end with 3',ok:d=>/^3\d{13}3$/.test(d)},US:{name:'US EIN',rule:'9 digits',ok:d=>/^\d{9}$/.test(d)}}
async function outside(s,q,number){
  const result=(valid,name,address,decision,reason,answer,checks,extra={})=>({result:{vendor:q.vendor,vat_number:number||null,valid,registered_name:name,registered_address:address,name_matches:name?nameScore(companyWords(q.vendor),companyWords(name))>=0.82:null,decision,reason,answer:answer+' Bank details, certifications and sanctions were not checked.',...extra},
    verification:{status:checks.some(c=>!c.agrees)?'conflict':'single_source',method:'national register or number format, and company register',checks}})
  const nor=number.match(/^(?:NO)?(\d{9})(MVA)?$/)
  if(nor&&(number.startsWith('NO')||nor[2])){
    const e=await s.get(NO,'https://data.brreg.no/enhetsregisteret/api/enheter/'+nor[1],{ttl:hour,stale:24*hour,license:'NLOD 2.0',absent:[404,410]})
    if(!e)return result(false,null,null,'reject','No company has this number in Norway.',`${q.vendor} does not check out: organisation number ${nor[1]} does not exist in Norway's Brønnøysund register.`,[{check:'organisation number exists',source:NO,agrees:false}])
    const score=nameScore(companyWords(q.vendor),companyWords(e.navn)),inVat=e.registrertIMvaregisteret===true,active=!e.slettedato&&!e.konkurs&&!e.underAvvikling,address=line(e.forretningsadresse?.adresse,e.forretningsadresse?.postnummer,e.forretningsadresse?.poststed,'Norway')
    const good=score>=0.82&&inVat&&active,checks=[{check:'supplier name against the register',source:NO,value:e.navn,agrees:score>=0.82},{check:'in the Norwegian VAT register',source:NO,value:inVat,agrees:inVat},{check:'active company',source:NO,value:active,agrees:active}]
    return result(inVat,e.navn,address,good?'pass':'review',good?'The number, name and VAT registration match.':'Not every check passed.',
      good?`${q.vendor} checks out on tax identity: organisation number ${nor[1]} belongs to ${e.navn}, ${address}. The company is active and registered for VAT (MVA) in Norway. Source: ${NO}.`
        :`${q.vendor} needs review: organisation number ${nor[1]} belongs to ${e.navn}, which is ${active?'active':'not active'} and ${inVat?'registered':'not registered'} for VAT (MVA) in Norway${score<0.82?', and the name differs from the one given':''}. Source: ${NO}.`,checks,{organisation_number:nor[1]})
  }
  const land=number.match(/^(AE|GB|CH|AU|IN|SA|US)(.+)$/),kind=land&&formats[land[1]],fits=kind?kind.ok(land[2])||(land[1]==='IN'&&kind.ok(number)):null
  const found=await findCompany(s,q.vendor,land?.[1]).catch(()=>null),r=found?.best,checks=[...(kind?[{check:kind.name+' format',value:number,agrees:fits}]:[]),...(r?[{check:'active company in the register',source:r.source,value:r.legal_name,lei:r.lei??null,agrees:r.active}]:[])]
  const same=r?(found.candidates??[]).filter(c=>c.score>=0.97&&c.number!==r.number).slice(0,4):[]
  const known=r&&!/\p{Script=Latin}{2}/u.test(r.legal_name)?(r.other_names??[]).find(n=>/\p{Script=Latin}{2}/u.test(n)):null
  const company=r?` A company called ${known?known+' (registered as '+r.legal_name+')':r.legal_name} is ${r.active?'active':'inactive'} in the ${r.source} register (${r.number??r.lei}${r.address?', '+r.address:''}).${same.length?' Others share the name: '+same.map(c=>c.legal_name+' ('+(countryName(c.country)??c.country)+(c.branch?', branch':'')+')').join('; ')+'.':''}`:found?' No matching company was found in the global LEI register, which does not prove that it is unregistered.':''
  if(kind&&!fits)return result(false,null,r?.address??null,'reject','The number breaks the official format.',`${q.vendor} does not check out as given: ${number} is not a well-formed ${kind.name}, which has ${kind.rule}.${company} Ask the supplier for the tax certificate before onboarding or paying.`,checks)
  return result(null,null,r?.address??null,'review',number?'No free public register confirms this number.':'No tax number was given.',`${q.vendor} is not verified and needs a manual check: ${!number?'no tax number was given':kind?`${number} has the right format for a ${kind.name}, but no free public register confirms who holds it`:`${number} is not an EU VAT number, and its country could not be told from the number`}.${company} Ask the supplier for the tax certificate before onboarding or paying.`,checks)
}
const vat=/^(AT|BE|BG|CY|CZ|DE|DK|EE|EL|ES|FI|FR|HR|HU|IE|IT|LT|LU|LV|MT|NL|PL|PT|RO|SE|SI|SK|XI)([A-Z0-9+*]{2,12})$/
export const vendor={
  slug:'vendor',name:'EU supplier check',summary:'Confirms an EU VAT number and compares the registered name with the supplier’s name.',
  missions:['business-commerce'],sources:[{name:VIES,terms:'https://ec.europa.eu/taxation_customs/vies/#/disclaimer'},{name:GLEIF,license:'CC0 1.0',terms:'https://www.gleif.org/en/meta/lei-data-terms-of-use'}],
  limitations:['EU and Northern Ireland VAT numbers only.','Some countries do not disclose the trader’s name, so the name cannot be compared.','Does not check bank accounts, certifications or sanctions.'],
  intents:{VENDOR_VERIFY_GENERAL:{params:{vendor:{type:'string',required:true,minLength:2,maxLength:200,description:'Supplier name'},
    vat_number:{type:'string',required:true,lenient:true,maxLength:40,description:'VAT number with its country prefix, for example IE6388047V'}},
    answer:['vendor','vat_number','valid','registered_name','registered_address'],example:{vendor:'Google Ireland Limited',vat_number:'IE6388047V'}}},
  async run(s,q){
    const plain=(q.vat_number??'').toUpperCase().replace(/[\s.-]/g,'').replace(/^(?:VAT|TRN|CIF|NIF)(?:NO)?:?/,'').replace(/^GR/,'EL')
    // Spanish and Italian companies often quote the number without its country code. The legal form after the name settles which country it is.
    const number=/^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(plain)&&/\bS\.? ?(?:L|A)\.?(?: ?U\.?)?[\s.]*$/i.test(q.vendor)?'ES'+plain:/^\d{11}$/.test(plain)&&/\bS\.? ?(?:R\.? ?L|P\.? ?A)\.?[\s.]*$/i.test(q.vendor)?'IT'+plain:plain,m=number.match(vat)
    if(!m)return outside(s,q,number)
    // A busy national register answers "too many requests" inside a normal reply. That is not kept, and is asked again after a rest.
    const settled=d=>typeof d.valid==='boolean'&&(!d.userError||['VALID','INVALID'].includes(d.userError))
    let d,fault
    for(let i=0;i<6&&!(d&&settled(d));i++){
      if(i)await new Promise(r=>setTimeout(r,Math.min(1000*i,3000)))
      d=await s.get(VIES,'https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number',{body:{countryCode:m[1],vatNumber:m[2]},ttl:hour,keep:settled,timeout:12000,gap:500,license:'European Commission, source attribution'}).catch(error=>{fault=error;return null})
    }
    if(!d)throw fault
    if(!settled(d))throw unavailable('The national VAT register did not answer. This says nothing about the number.')
    const known=v=>v&&!/^-+$/.test(v.trim())?v.trim().replace(/\s*\n\s*/g,', '):null,name=known(d.name)
    const parts=name?name.split('||').map(x=>x.trim()).filter(Boolean):[]
    const score=parts.length?Math.max(...parts.map(p=>nameScore(companyWords(q.vendor),companyWords(p)))):null,checks=[]
    if(score!==null)checks.push({check:'supplier name against VAT register',source:VIES,value:name,score,agrees:score>=0.82})
    if(d.valid){
      const lei=await findCompany(s,name??q.vendor,m[1]==='EL'?'GR':m[1]==='XI'?'GB':m[1]).catch(()=>null)
      if(lei?.best)checks.push({check:'active company in the register',source:lei.best.source,value:lei.best.legal_name,lei:lei.best.lei??null,agrees:lei.best.active})
    }
    const nameOk=score===null?null:score>=0.82
    const decision=!d.valid?'reject':nameOk===false?'review':nameOk===null?'review':'pass'
    const reason=!d.valid?'The VAT number is not valid.':nameOk===false?'The VAT number belongs to a different name.':nameOk===null?'The number is valid, but the register does not disclose the name.':'The VAT number is valid and the name matches.'
    // Spain lists only firms that trade across the EU, so an unlisted number with a correct check digit is not a false one.
    const cif=!d.valid&&number.match(/^ES[A-Z](\d{7})([0-9A-J])$/),control=cif&&(10-[...cif[1]].reduce((t,c,i)=>t+(i%2?+c:Math.floor(c*2/10)+c*2%10),0)%10)%10
    if(cif&&[String(control),'JABCDEFGHI'[control]].includes(cif[2])){
      const lei=await findCompany(s,q.vendor,'ES').catch(()=>null),r=lei?.best
      return {result:{vendor:q.vendor,vat_number:number,valid:false,registered_name:null,registered_address:r?.address??null,name_matches:null,decision:'review',reason:'A well-formed Spanish tax number that is not in the EU VAT register.',
        answer:`${q.vendor} needs a manual check: ${number.slice(2)} is a well-formed Spanish company tax number, but it is not in the EU VAT register (VIES), which lists only Spanish firms registered for trade within the EU. The holder's name could not be confirmed.${r?` A company called ${r.legal_name} is ${r.active?'active':'inactive'} in the ${r.source} register.`:''} Ask the supplier for a tax agency certificate. Bank details, certifications and sanctions were not checked.`},
        verification:{status:'single_source',method:'VAT register and tax number check digit',checks:[{check:'in the EU VAT register',source:VIES,value:number,agrees:false},{check:'tax number check digit',value:cif[2],agrees:true}]}}
    }
    const held=checks.find(c=>c.check==='active company in the register'),place=known(d.address)
    const answer=(!d.valid?`${q.vendor} does not check out: VAT number ${number} is not valid in the EU VAT register (VIES). Do not onboard or pay on this number until the supplier corrects it.`
      :nameOk===false?`${q.vendor} needs review: VAT number ${number} is valid, but it belongs to ${name}${place?', '+place:''}, not to the name given.`
      :nameOk===null?`${q.vendor} needs a manual check: VAT number ${number} is valid in the EU VAT register (VIES), but that country does not disclose the holder's name, so the name could not be matched.`
      :`${q.vendor} checks out on tax identity: VAT number ${number} is valid in the EU VAT register (VIES) and belongs to ${name}${place?', '+place:''}.`)
      +(held?` Company register: ${held.value} is ${held.agrees?'active':'inactive'}.`:'')+' Bank details, certifications and sanctions were not checked.'
    return {result:{vendor:q.vendor,vat_number:number,valid:d.valid,registered_name:name,registered_address:known(d.address),name_matches:nameOk,
      decision,reason,answer},
      verification:{status:checks.some(c=>!c.agrees)?'conflict':nameOk!==null&&new Set(checks.map(c=>c.source)).size>1?'corroborated':'single_source',method:'VAT register, name comparison and company register',checks}}
  }
}

const SEC='US Securities and Exchange Commission'
export const filings={
  slug:'filings',name:'SEC filing monitor',summary:'Recent SEC filings for a US-listed company, with acceptance dates and direct links.',
  missions:['legal','asset-management','business-commerce'],sources:[{name:SEC,license:'US public domain',terms:'https://www.sec.gov/privacy#dissemination'}],
  limitations:['US issuers on EDGAR only.','Lists filings and links. It does not summarise their contents.'],
  intents:{REGULATORY_FILING_MONITOR_GENERAL:{params:{entity:{type:'string',required:true,maxLength:160,description:'Ticker, company name or CIK'},
    period:{type:'string',maxLength:40,description:'A year, a quarter such as 2026-Q3, or a number of days such as 90 days. Defaults to 365 days.'},
    form:{type:'string',maxLength:20,description:'Form type such as 10-K, 10-Q or 8-K'}},answer:['entity','filing_count','filings','urls'],example:{entity:'TSLA',period:'365 days',form:'10-Q'}}},
  async run(s,q){
    const o={ttl:600000,stale:24*hour,gap:150,limit:12000000,license:'US public domain'}
    const list=Object.values(await s.get(SEC,'https://www.sec.gov/files/company_tickers.json',{...o,ttl:24*hour,stale:7*24*hour}))
    const text=q.entity.trim(),cik=/^\d{1,10}$/.test(text)?+text:null
    let hit=cik?list.find(x=>x.cik_str===cik)??{cik_str:cik}:list.find(x=>x.ticker===text.toUpperCase().replace(/^\$/,'').replace('.','-'))
    if(!hit){
      const want=companyWords(text)
      if(!want.length)throw missing('No SEC registrant matches that name or ticker')
      const stem=want.reduce((a,b)=>b.length>a.length?b:a).slice(0,4)
      // Score only titles that share the start of the longest word. Scoring all 10,000 is needlessly slow.
      const best=list.filter(x=>x.title.toLowerCase().includes(stem)).map(x=>({x,score:nameScore(want,companyWords(x.title))})).reduce((a,b)=>b.score>a.score?b:a,{score:0})
      if(best.score<0.88)throw missing('No SEC registrant matches that name or ticker')
      hit=best.x
    }
    const data=await s.get(SEC,'https://data.sec.gov/submissions/CIK'+String(hit.cik_str).padStart(10,'0')+'.json',{...o,absent:[404]})
    if(!data)throw missing('No SEC registrant has that number')
    const now=new Date(s.now()).toISOString().slice(0,10),period=q.period?.trim()??''
    let from,to=now
    const year=period.match(/^(\d{4})$/),quarter=period.match(/^(\d{4})[- ]?Q([1-4])$/i)??period.match(/^Q([1-4])[- ]?(\d{4})$/i)?.toSpliced(1,2,period.slice(-4),period[1]),days=period.match(/(\d{1,4})\s*(day|week|month|year)/i)
    if(year)[from,to]=[year[1]+'-01-01',year[1]+'-12-31']
    else if(quarter){const k=+quarter[2];from=quarter[1]+'-'+String(k*3-2).padStart(2,'0')+'-01';to=new Date(Date.UTC(+quarter[1],k*3,0)).toISOString().slice(0,10)}
    else if(days||!period)from=new Date(s.now()-86400000*(days?+days[1]*{day:1,week:7,month:31,year:366}[days[2].toLowerCase()]:365)).toISOString().slice(0,10)
    else throw invalid('Use a year, a quarter such as 2026-Q3, or a span such as 90 days')
    const r=data.filings.recent,form=q.form?.trim().toUpperCase(),rows=[]
    r.accessionNumber.forEach((id,i)=>{
      if(r.filingDate[i]<from||r.filingDate[i]>to||(form&&r.form[i].toUpperCase().replace(/\/A$/,'')!==form))return
      rows.push({form:r.form[i],filed:r.filingDate[i],accepted:r.acceptanceDateTime[i],report_period:r.reportDate[i]||null,description:r.primaryDocDescription[i]||null,accession:id,
        url:'https://www.sec.gov/Archives/edgar/data/'+hit.cik_str+'/'+id.replaceAll('-','')+'/'+r.primaryDocument[i]})
    })
    // EDGAR keeps older filings in separate files, so a count that reaches past them would be wrong.
    const complete=!data.filings.files?.length||r.filingDate.at(-1)<from
    return {result:{entity:data.name,cik:hit.cik_str,tickers:data.tickers,period:from+' to '+to,filing_count:rows.length,complete,filings:rows.slice(0,25),urls:rows.slice(0,25).map(x=>x.url)},
      verification:{status:'single_source',method:'official EDGAR record',checks:[{check:'period is fully covered by the recent filings index',agrees:complete}]}}
  }
}
