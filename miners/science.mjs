import {agree,expect,invalid,median,missing} from './kernel.mjs'
import {countryCode,nameScore,words} from './text.mjs'
import places from './data/places.mjs'
import {towns,airports} from './data/more-places.mjs'
const minute=60000,hour=3600000

const CR='Crossref',PMC='Europe PMC',OA='OpenAlex',AX='arXiv'
const stop=new Set('a an and are as at by for from in into is of on or the to with about using find show me papers paper articles article studies study literature research peer reviewed recent latest published publications search scholarly academic journal journals that what which'.split(' '))
const numbers={one:1,two:2,three:3,four:4,five:5,ten:10}
// Turn a request in plain words into search terms and a date range.
export function readQuery(text,now){
  const year=new Date(now).getUTCFullYear()
  // Drop instructions about the reply, such as "Give the title and DOI." They are not part of the subject.
  const subject=text.replace(/(^|[.?!]\s+)(?:please\s+)?(?:give|return|list|provide|include|state|show)\s+(?:me\s+)?(?:the|its|their|only|all)\b[^.?!]*\b(?:dois?|titles?|authors?|links?|citations?)\b[^.?!]*[.?!]?/gi,'$1').trim()||text
  let from=null,rest=subject.replace(/\bworks? on\b/gi,' '),held=null
  // "Short name (Krizhevsky, Sutskever, & Hinton, NeurIPS 2012)" is a reference: names first, then the venue and year.
  const cited=rest.match(/\(([\p{Lu}][\p{L}'’-]+)(?:,|\s*&|\s+and\b|\s+et al)[^()]*?((?:19|20)\d\d)[a-z]?\)/u)
  if(cited)rest=rest.replace(cited[0],' ')
  // "EMNLP 2025" names where a paper appeared. Titles rarely contain it, so it narrows the date instead.
  const venue=subject.match(/[,(]?\s*\b(?:(?:at|in|proceedings of)\s+)?(?!COVID|SARS|MERS|HIV|WHO|US|UK|EU|CRISPR|LLM|RAG|NLP|IPCC|IEEE|MRI|DNA|RNA|GPT|CUDA|BERT|API|SQL|CNN|RNN|GAN|VAE|SVM)([A-Z][A-Za-z]*[A-Z]{2,}[A-Za-z]*)[ '-]*((?:19|20)\d\d)\b\)?/)
  if(venue){held=+venue[2];rest=rest.replace(venue[0],' ')}
  const span=text.match(/\b(?:in|within|over|from)?\s*(?:the\s+)?(?:last|past)\s+(\d{1,2}|one|two|three|four|five|ten)?\s*years?\b/i)
  const since=text.match(/\b(?:since|after|from)\s+((?:19|20)\d\d)\b/i)
  if(span){from=year-(numbers[span[1]?.toLowerCase()]??+(span[1]??1));rest=rest.replace(span[0],' ')}
  else if(since){from=+since[1]+(/after/i.test(since[0])?1:0);rest=rest.replace(since[0],' ')}
  // "with Mihi as first author", "by Hinton", "Nový et al. (2013)": the name narrows the search and is not part of the subject.
  let author=cited?cited[1]:null,journal=null
  if(cited)held??=+cited[2]
  const by=cited?null:rest.match(/(?:\bwith\s+)?([\p{Lu}][\p{L}'’-]+)\s+as\s+(?:the\s+)?(?:first|lead|senior|corresponding)?\s*author/u)??rest.match(/\b(?:authored by|written by|papers? by|work by|study by|articles? by)\s+(?:[\p{Lu}][\p{L}.]*\s+)*([\p{Lu}][\p{L}'’-]+)(?:\s+et al\.?)?/u)??rest.match(/([\p{Lu}][\p{L}'’-]+)\s+et al\b\.?/u)
  if(by){
    author=by[1];rest=rest.replace(by[0],' ')
    const seen=rest.match(/,?\s*published in\s+(.+?)(?:\s*\([^)]*\))?(?=\s+in\s+(?:19|20)\d\d|[.?;]|$)/i),when=rest.match(/\(?\b(?:in\s+)?((?:19|20)\d\d)\b\)?/)
    if(seen){journal=seen[1].trim();rest=rest.replace(seen[0],' ')}
    if(when&&!held){held=+when[1];rest=rest.replace(when[0],' ')}
  }
  const title=rest.replace(/[\s.,;:?!]+$/,'').trim()
  const terms=[...new Set(words(rest).filter(w=>!stop.has(w)))]
  const reviewed=/peer[- ]?reviewed|journal/i.test(text)
  // Several words with no dates and no instructions read like the title of one paper.
  return {terms,from,reviewed,title,held,author,journal,titled:!author&&!from&&!reviewed&&terms.length>=4&&!/\?|\b(papers?|studies|articles|literature|research on|review of)\b/i.test(text)}
}
const doi=v=>typeof v==='string'?v.replace(/^https?:\/\/(dx\.)?doi\.org\//i,'').trim().toLowerCase():''
const plain=v=>String(v??'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<\/?(?:sub|sup|i|b|em|strong|scp|mml:[\w-]+|jats:[\w-]+|span|p)\b[^>]*>/gi,'').replace(/\s+/g,' ').trim().replace(/\.$/,'')
const indexes={
  [CR]:async(s,q)=>{
    const filter=[q.from&&'from-pub-date:'+q.from,q.author&&q.held&&'from-pub-date:'+(q.held-1)+',until-pub-date:'+(q.held+1),q.reviewed&&'type:journal-article'].filter(Boolean).join(',')
    const {message:m}=await s.get(CR,'https://api.crossref.org/works?'+new URLSearchParams({rows:'20',select:'DOI,title,issued,container-title,type,is-referenced-by-count,author',...(q.author?{'query.author':q.author}:{}),...(q.journal?{'query.container-title':q.journal}:{}),[q.titled?'query.title':'query.bibliographic']:q.titled?q.title:q.terms.join(' '),...(filter?{filter}:{})}),
      {ttl:hour,stale:24*hour,timeout:18000,gap:1000,limit:3000000,license:'Bibliographic facts, no restriction claimed'})
    return {total:m['total-results'],items:expect(Array.isArray(m.items)&&m.items).map(x=>({doi:doi(x.DOI),title:plain(x.title?.[0]),year:x.issued?.['date-parts']?.[0]?.[0]??null,venue:plain(x['container-title']?.[0])||null,cited:x['is-referenced-by-count']??null,authors:(x.author??[]).map(a=>a.family??a.name).filter(Boolean),
      retracted:/^\W*retracted/i.test(x.title?.[0]??''),part:['component','peer-review','journal-issue'].includes(x.type)}))}
  },
  [PMC]:async(s,q)=>{
    const ask=async(query,pageSize)=>{
      const d=await s.get(PMC,'https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+new URLSearchParams({query,format:'json',pageSize,resultType:'lite'}),{ttl:hour,stale:24*hour,timeout:8000,gap:60,limit:3000000,license:'EMBL-EBI terms of use'})
      return {total:d.hitCount,items:(d.resultList?.result??[]).map(x=>({doi:doi(x.doi),title:plain(x.title),year:+x.pubYear||null,venue:x.journalTitle??null,cited:x.citedByCount??null,authors:(x.authorString??'').split(/,\s*/).map(a=>a.replace(/\s+[A-Z]{1,3}\.?$/,'').replace(/\.$/,'')).filter(Boolean),retracted:/retract/i.test((x.pubType??'')+' '+String(x.title??'').slice(0,12))}))}
    }
    const limits=(q.from?' AND FIRST_PDATE:['+q.from+'-01-01 TO 3000-12-31]':'')+(q.reviewed?' NOT SRC:PPR':'')
    // A known title can rank below hundreds of papers that share its words, so it is also asked for as a phrase.
    const [named,broad]=await Promise.all([q.titled?ask('TITLE:"'+q.title.replace(/["\\]/g,' ').trim()+'"','5').catch(()=>null):null,ask(q.author?'AUTH:"'+q.author+'"'+(q.held?' AND PUB_YEAR:['+(q.held-1)+' TO '+(q.held+1)+']':'')+(q.terms.length?' AND ('+q.terms.join(' OR ')+')':''):q.loose?'('+q.terms.join(' OR ')+')'+limits:q.terms.join(' AND ')+limits,'20')])
    return {total:broad.total,items:[...(named?.items??[]),...broad.items.filter(x=>!named?.items.some(n=>n.doi===x.doi))]}
  },
  [OA]:async(s,q)=>{
    const filter=[q.from&&'from_publication_date:'+q.from+'-01-01',q.reviewed&&'type:article'].filter(Boolean).join(',')
    const d=await s.get(OA,'https://api.openalex.org/works?'+new URLSearchParams({search:q.terms.join(' '),'per-page':'20',select:'doi,display_name,publication_year,cited_by_count,is_retracted,primary_location',...(filter?{filter}:{})}),{ttl:hour,stale:24*hour,timeout:10000,limit:3000000,license:'CC0 1.0'})
    return {total:d.meta.count,items:d.results.map(x=>({doi:doi(x.doi),title:plain(x.display_name),year:x.publication_year,venue:x.primary_location?.source?.display_name??null,cited:x.cited_by_count,retracted:x.is_retracted}))}
  },
  // Preprints only, so it is skipped when the question asks for peer-reviewed work.
  [AX]:async(s,q)=>{
    if(q.reviewed||q.author)return null
    const phrase=q.title.replace(/[^\p{L}\p{N} -]+/gu,' ').trim()
    // arXiv limits shared addresses, so its register of identifiers is asked at the same moment.
    const spare=s.get(DC,'https://api.datacite.org/dois?'+new URLSearchParams({'client-id':'arxiv.content','page[size]':'20',query:(q.titled||q.terms.length<3?'titles.title:"'+phrase+'"':q.terms.map(t=>'titles.title:'+t).join(' AND '))+(q.from?' AND publicationYear:['+q.from+' TO *]':'')}),{ttl:24*hour,stale:72*hour,timeout:q.titled?22000:12000,retries:q.titled?0:1,limit:3000000,license:'CC0 1.0'})
      .then(r=>r.data.length?{total:r.meta?.total??r.data.length,items:r.data.map(({attributes:x})=>({doi:doi(x.doi),title:plain(x.titles?.[0]?.title),year:x.publicationYear??null,venue:'arXiv',cited:x.citationCount??null,authors:(x.creators??[]).map(c=>c.familyName??c.name.split(',')[0]).filter(Boolean),retracted:false}))}:Promise.reject(missing('No arXiv title fits')))
    spare.catch(()=>{})
    const own=arxiv(s,q,phrase)
    return Promise.any([spare,own.then(r=>r.items.length?r:Promise.reject(missing('No arXiv paper fits')))]).catch(()=>own)
  },
}
async function arxiv(s,q,phrase){
  const terms='(ti:"'+phrase+'" OR ('+q.terms.map(t=>'all:'+t).join(' AND ')+'))'+(q.from?' AND submittedDate:['+q.from+'01010000 TO 300012312359]':'')
  const xml=await s.get(AX,'https://export.arxiv.org/api/query?'+new URLSearchParams({search_query:terms,max_results:'100',sortBy:'relevance'}),{ttl:24*hour,stale:72*hour,timeout:8000,limit:3000000,gap:3000,parse:t=>t,accept:'application/atom+xml',license:'CC0 1.0 metadata'})
  const pick=(x,tag)=>x.match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>'))?.[1]
  return {total:+(pick(xml,'opensearch:totalResults')??0),items:[...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([,e])=>{
    const id=pick(e,'id')?.match(/abs\/(.+?)(?:v\d+)?$/)?.[1]
    return {doi:doi(pick(e,'arxiv:doi')??(id?'10.48550/arxiv.'+id:'')),title:plain(pick(e,'title')),year:+pick(e,'published')?.slice(0,4)||null,venue:'arXiv',cited:null,retracted:false}
  })}
}
const DC='DataCite'
const people=list=>list.length>6?list.slice(0,3).join(', ')+' and '+(list.length-3)+' others':list.length>1?list.slice(0,-1).join(', ')+' and '+list.at(-1):list[0]??''
// Everything the registers say about one DOI, in one sentence each.
async function named(s,id){
  const o={ttl:24*hour,stale:240*hour,absent:[404],limit:2000000},full=(a,b)=>[a,b].filter(Boolean).join(' ')
  const {answers,failures}=await s.consult([
    {source:CR,read:async()=>{const m=(await s.get(CR,'https://api.crossref.org/works/'+encodeURIComponent(id),{...o,timeout:10000,gap:1000,license:'Bibliographic facts, no restriction claimed'}))?.message;return m?{title:plain(m.title?.[0]),authors:(m.author??[]).map(a=>full(a.given,a.family)||a.name).filter(Boolean),venue:plain(m['container-title']?.[0])||null,year:m.issued?.['date-parts']?.[0]?.[0]??null,volume:m.volume??null,issue:m.issue??null,pages:m.page??null,publisher:m.publisher??null,type:m.type??null,cited:m['is-referenced-by-count']??null,retracted:/^\W*retracted/i.test(m.title?.[0]??'')||(m['updated-by']??[]).some(u=>u.type==='retraction')}:null}},
    {source:PMC,read:async()=>{const x=(await s.get(PMC,'https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+new URLSearchParams({query:'DOI:"'+id.replace(/"/g,'')+'"',format:'json',pageSize:'3',resultType:'lite'}),{...o,timeout:8000,gap:60,license:'EMBL-EBI terms of use'}))?.resultList?.result?.find(r=>doi(r.doi)===id);return x?{title:plain(x.title),authors:(x.authorString??'').replace(/\.$/,'').split(/,\s*/).filter(Boolean),venue:x.journalTitle??null,year:+x.pubYear||null,volume:x.journalVolume??null,issue:x.issue??null,pages:x.pageInfo??null,cited:x.citedByCount??null,pmid:x.pmid??null,pmcid:x.pmcid??null,open:x.isOpenAccess==='Y',retracted:/retract/i.test(x.pubType??'')}:null}},
    {source:DC,read:async()=>{const a=(await s.get(DC,'https://api.datacite.org/dois/'+encodeURIComponent(id),{...o,timeout:6000,retries:0,license:'CC0 1.0'}))?.data?.attributes;return a?{title:plain(a.titles?.[0]?.title),authors:(a.creators??[]).map(c=>c.name.includes(',')?c.name.split(/,\s*/).reverse().join(' '):c.name),venue:a.publisher?.name??a.publisher??null,year:a.publicationYear??null,type:a.types?.resourceTypeGeneral??null,cited:a.citationCount??null}:null}}],{patience:5000,quorum:2})
  if(!answers.length){
    if(failures.some(f=>f.source!==DC))throw failures.find(f=>f.source!==DC).error
    return {result:{answer:`No record exists for DOI ${id} in Crossref, Europe PMC or DataCite. The identifier is probably wrong.`,paper_titles:[],dois:[],total_matches:0,brief:'That DOI is not registered.',papers:[]},verification:{status:'single_source',method:'DOI looked up in three registers',checks:[]}}
  }
  const v=answers.map(a=>a.value),pick=k=>v.map(x=>x[k]).find(x=>Array.isArray(x)?x.length:x!==null&&x!==undefined&&x!==''),main=pick('title'),same=v.every(x=>nameScore(words(x.title),words(main))>=0.85),year=pick('year'),gone=v.some(x=>x.retracted),pm=answers.find(a=>a.source===PMC)?.value,cited=pick('cited')
  const where=[pick('venue'),pick('volume')&&'volume '+pick('volume')+(pick('issue')?', issue '+pick('issue'):''),pick('pages')&&'pages '+pick('pages')].filter(Boolean).join(', ')
  const answer=`${gone?'This paper has been RETRACTED. ':''}"${main}"${pick('authors')?' by '+people(pick('authors')):''}${where?', published in '+where:''}${year?' ('+year+')':''}. DOI: https://doi.org/${id}.${pm?.pmid?' PMID: '+pm.pmid+'.':''}${pm?' Open access in Europe PMC: '+(pm.open?'yes':'no')+'.':''}${cited!==undefined?' Cited by '+cited+' works ('+answers.find(a=>a.value.cited===cited).source+').':''}`
  return {result:{answer,paper_titles:[main],dois:[id],total_matches:1,brief:('Found: '+main).slice(0,80),retracted:gone,papers:[{doi:id,title:main,authors:pick('authors')??[],year:year??null,venue:pick('venue')??null,cited_by:cited??null,pmid:pm?.pmid??null,open_access:pm?.open??null,indexes:answers.map(a=>a.source)}]},
    verification:{status:v.length<2?'single_source':same?'corroborated':'conflict',method:'one DOI read from separate registers',checks:answers.map(a=>({source:a.source,value:a.value.title,agrees:nameScore(words(a.value.title),words(main))>=0.85}))}}
}
export const papers={
  slug:'papers',name:'Academic search',summary:'Finds papers across four scholarly indexes, removes retractions and shows which indexes agree on each one.',
  missions:['healthcare-life-sciences','science-engineering'],
  sources:[{name:CR,terms:'https://www.crossref.org/documentation/retrieve-metadata/rest-api/'},{name:PMC,terms:'https://www.ebi.ac.uk/about/terms-of-use/'},{name:OA,license:'CC0 1.0',terms:'https://docs.openalex.org/'},{name:AX,license:'CC0 1.0 metadata',terms:'https://info.arxiv.org/help/api/tou.html'}],
  limitations:['Titles and identifiers only, no abstracts.','Retractions are removed only when an index has recorded them.','Being indexed does not prove that a finding is correct.'],
  intents:{ACADEMIC_SEARCH_GENERAL:{params:{query:{type:'string',required:true,minLength:3,maxLength:300,description:'What to search for. Phrases such as "since 2023" or "last two years" limit the dates.'}},
    answer:['answer','paper_titles','dois','total_matches','brief'],example:{query:'peer-reviewed papers on perovskite solar cell stability since 2023'}}},
  async run(s,q){
    // A DOI names one record, whatever words stand around it.
    const id=q.query.match(/\b10\.\d{4,9}\/[^\s"<>]+/)?.[0].replace(/[.,;:)\]]+$/,'')
    if(id)return named(s,id.toLowerCase())
    const want=readQuery(q.query,s.now())
    if(!want.terms.length&&!want.author)throw invalid('Add a subject to search for')
    if(want.terms.length>16)want.terms=want.terms.slice(0,16)
    const search=()=>s.consult(Object.entries(indexes).map(([source,read])=>({source,read:()=>read(s,want)})),// Only Crossref holds the DOI of most published versions. When a venue is named, a preprint is not the answer, so wait for it.
      {patience:want.held?9000:want.titled?11000:4000,
        // Without arXiv a later copy can pass for the original, so a paper asked for by its title is given most of the time a browser waits.
        ...(want.titled&&!want.held?{grace:22000}:{}),within:23000,quorum:2,needs:CR,
        // The named paper is found in a published version. From 1992 on it may be a copy of an arXiv paper, so arXiv is heard first.
        settled:list=>want.titled&&!want.held&&list.some(a=>a.source!==AX&&a.value.items.some(x=>x.doi&&words(x.title).join(' ')===words(want.title).join(' ')&&(x.year<1992||list.some(b=>b.source===AX))))})
    let {answers,failures}=await search()
    if(!answers.length)throw failures[0].error
    const wantedName=want.author&&words(want.author).join(' '),hasAuthor=m=>(m.authors??[]).some(a=>words(a).join(' ').includes(wantedName))
    // An index that needs every word finds nothing when one word is off, so an empty reply is asked again with any of the words.
    const useful=list=>list.some(a=>a.value.items.some(x=>x.doi&&(want.author?hasAuthor(x):want.terms.filter(t=>words(x.title).includes(t)).length/want.terms.length>=0.34)))
    if(!useful(answers)){
      const wide=await indexes[PMC](s,{...want,loose:true,author:null}).catch(()=>null)
      if(wide?.items.length)answers=[...answers.filter(a=>a.source!==PMC),{source:PMC,value:wide}]
      // Papers are often known by a nickname that their title does not contain, so the author's own work is read too.
      const own=want.author?await indexes[CR](s,{...want,held:null}).catch(()=>null):null
      if(own?.items.length)answers=[...answers.filter(a=>a.source!==CR),{source:CR,value:own}]
    }
    const merged=new Map()
    for(const {source,value} of answers)value.items.forEach((item,i)=>{
      if(!/^10\.\d{4,9}\/\S+$/.test(item.doi)||!item.title||item.part||/^faculty opinions recommendation of/i.test(item.title)||(want.from&&(!item.year||item.year<want.from)))return
      const m=merged.get(item.doi)??{...item,indexes:[],titles:[],rank:0}
      if(!m.indexes.includes(source)){m.indexes.push(source);m.rank+=1/(20+i)}
      m.titles.push(item.title);m.retracted||=item.retracted;m.venue??=item.venue;if(!m.authors?.length)m.authors=item.authors;m.year??=item.year;m.cited=Math.max(m.cited??0,item.cited??0)
      merged.set(item.doi,m)
    })
    const asked=words(want.title).join(' ')
    for(const m of merged.values()){
      m.words=words(m.title);m.key=m.words.join(' ')
      const title=new Set(m.words),hits=want.terms.filter(t=>title.has(t)||[...title].some(w=>w.length>4&&t.length>4&&w.slice(0,5)===t.slice(0,5))).length
      m.match=want.terms.length?hits/want.terms.length:0
      if(want.author){const ok=hasAuthor(m);m.rank+=ok?0.5+(words(m.authors[0]??'').join(' ').includes(wantedName)?0.2:0):0;m.match=ok?Math.max(m.match,0.34):Math.min(m.match,0.3)}
      m.titles_agree=m.titles.every(t=>t===m.title||nameScore(words(t),m.words)>=0.9)
      m.rank+=0.12*m.match+(m.key===asked?1+Math.min(0.1,Math.log10(1+(m.cited??0))/50):0)+(want.held&&m.match>0.8&&Math.abs(m.year-want.held)<=1?0.1:0)
    }
    const found=[...merged.values()]
    let removed=found.filter(m=>m.retracted).length
    // One title can have several DOIs, such as a talk and the later article. The most cited one stands for all, or the earliest when neither is cited more.
    // An arXiv paper at least four years older is the original, however often a later copy of it is cited.
    const cited=m=>m.cited??0,original=m=>found.filter(o=>o.key===m.key&&!o.retracted&&(o.indexes.includes(AX)||o.doi.startsWith('10.48550/arxiv'))&&o.year&&o.year<=m.year-4).sort((a,b)=>a.year-b.year)[0]??m
    const top=found.filter(m=>!m.retracted&&m.match>=0.34).sort((a,b)=>b.rank-a.rank).filter((m,i,all)=>all.findIndex(o=>o.key===m.key)===i)
      .map(m=>found.filter(o=>o.key===m.key&&!o.retracted).reduce((x,y)=>cited(y)>2*cited(x)||(cited(x)<=2*cited(y)&&y.year&&y.year<x.year)?y:x,m)).map(original).slice(0,10)
    // Look up papers found in only one index by DOI in another, so each identifier is checked twice where possible.
    const confirm=async(source,list)=>{
      const ask=list.filter(m=>!m.indexes.includes(source)&&!/[,|]/.test(m.doi))
      if(!ask.length)return
      const rows=source===CR
        ?(await s.get(CR,'https://api.crossref.org/works?'+new URLSearchParams({rows:'20',select:'DOI,title',filter:ask.map(m=>'doi:'+m.doi).join(',')}),{ttl:24*hour,timeout:2500,retries:0,gap:1000,license:'Bibliographic facts, no restriction claimed'})).message.items.map(x=>[x.DOI,x.title?.[0]])
        :(await s.get(OA,'https://api.openalex.org/works?'+new URLSearchParams({filter:'doi:'+ask.map(m=>'doi:'+m.doi).join('|'),'per-page':'20',select:'doi,display_name,is_retracted'}),{ttl:24*hour,timeout:4000,retries:0,license:'CC0 1.0'})).results.map(x=>[x.doi,x.display_name,x.is_retracted])
      for(const [id,title,retracted] of rows){
        const m=ask.find(m=>m.doi===doi(id))
        if(!m||m.indexes.includes(source))continue
        m.indexes.push(source);m.retracted||=!!retracted||/^\W*retracted/i.test(title??'');if(title)m.titles_agree&&=nameScore(words(plain(title)),m.words)>=0.9
      }
    }
    const lone=()=>top.filter(m=>m.indexes.length===1)
    // Skip either confirmation index when it has just failed, or skip Crossref when the named paper is already found.
    const failed=src=>failures.some(f=>f.source===src&&/slow|timeout|429|paused/.test(f.error.code))
    await Promise.all([failed(OA)?null:confirm(OA,lone()).catch(()=>{}),(want.titled&&!want.held&&top[0]?.key===asked)||failed(CR)?null:confirm(CR,lone()).catch(()=>{})])
    for(let i=top.length-1;i>=0;i--)if(top[i].retracted){top.splice(i,1);removed++}
    // Crossref counts papers matching any word. The other two need every word, so their count means more.
    const counted=[OA,PMC,AX,CR].map(n=>answers.find(a=>a.source===n)).find(Boolean),total=counted.value.total,shared=top.filter(m=>m.indexes.length>1).length
    const none='No matching papers found in '+answers.map(a=>a.source).join(', ')+'.'+(failures.length?' '+failures.map(f=>f.source).join(' and ')+' did not answer, so this is not proof that none exists.':'')
    return {result:{answer:top.slice(0,8).map((m,i)=>(i+1)+'. '+m.title+'.'+(m.authors?.length?' '+m.authors[0]+(m.authors.length>2?' et al.':m.authors.length>1?' and '+m.authors[1]:'')+'.':'')+(m.venue?' '+m.venue+(m.year?',':'.'):'')+(m.year?' '+m.year+'.':'')+' https://doi.org/'+m.doi).join('\n')||none,
      paper_titles:top.map(m=>m.title),dois:top.map(m=>m.doi),total_matches:total,
      brief:top.length?top.length+' papers found, '+shared+' confirmed in more than one index.'+(want.titled&&top[0].key===asked&&!(top[0].year<1992)&&failures.some(f=>f.source===AX)?' arXiv did not answer, so an earlier original may be missing.':''):'No matching papers found.',
      coverage:'Searched '+answers.map(a=>a.source).join(', ')+(want.from?', published since '+want.from:'')+'.'+(removed?' '+removed+' retracted removed.':''),
      papers:top.map(m=>({doi:m.doi,title:m.title,year:m.year,authors:m.authors??[],venue:m.venue,cited_by:m.cited,indexes:m.indexes,title_match:+m.match.toFixed(2)})),total_matches_source:counted.source,search_terms:want.terms,from_year:want.from,retracted_removed:removed},
      verification:{status:shared&&shared>=top.length/2?(top.every(m=>m.titles_agree)?'corroborated':'conflict'):'single_source',method:'same DOI and title found in separate indexes',
        checks:[{check:'papers in more than one index',value:shared,of:top.length,agrees:shared>=top.length/2},{check:'titles agree between indexes',agrees:top.every(m=>m.titles_agree)},
          ...failures.map(f=>({check:'index answered',source:f.source,agrees:false}))]}}
  }
}

const table=places.split('\n').map(l=>{const [name,country,state,lat,lon]=l.split('|');return {name,country,state,lat:+lat,lon:+lon,key:words(name).join(' ')}})
const known={'bay area':'san francisco','san francisco bay area':'san francisco','new york':'new york city',nyc:'new york city',bangalore:'bengaluru',bombay:'mumbai',calcutta:'kolkata',madras:'chennai',la:'los angeles',sf:'san francisco',saigon:'ho chi minh city',kiev:'kyiv','washington dc':'washington'}
const states=Object.fromEntries('AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming,DC District of Columbia'
  .split(',').flatMap(x=>[[x.slice(3).toLowerCase(),x.slice(0,2)],[x.slice(0,2).toLowerCase(),x.slice(0,2)]]))
// Towns outside the main list. The table is searched as text, so it costs nothing until it is needed.
function smallTowns(key){
  const found=[]
  for(let at=key?towns.indexOf('\n'+key+'|'):-1;at>=0;at=towns.indexOf('\n'+key+'|',at+1)){
    const [,name,country,state,lat,lon]=towns.slice(at+1,towns.indexOf('\n',at+1)).split('|')
    found.push({name,country,state,lat:+lat,lon:+lon,key})
  }
  return found
}
// "Frankfurt" means Frankfurt am Main: the largest place whose name goes on with a river, a region or "City".
const onward=/^(?:am|an|im|in|ob|bei|upon|on|under|sur|en|les?|de|del|di|da|do|la|city|main|oder)\b/
const longer=key=>key.length<4?[]:table.filter(p=>p.key.startsWith(key+' ')&&onward.test(p.key.slice(key.length+1)))
function airportAt(code){
  const at=/^[A-Z]{3}$/.test(code)?airports.indexOf('\n'+code+'|'):-1
  if(at<0)return []
  const [,name,country,lat,lon]=airports.slice(at+1,airports.indexOf('\n',at+1)).split('|')
  return [{name:name+' ('+code+')',country,state:'',lat:+lat,lon:+lon}]
}
// `wide` also looks through small towns and airport codes. Free text is matched without it, because many small towns are named after common words.
export function findPlace(text,{wide=true}={}){
  const point=text.trim().match(/^(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)$/)
  if(point){
    const lat=+point[1],lon=+point[2]
    if(Math.abs(lat)>90||Math.abs(lon)>180)throw invalid('Latitude or longitude is out of range')
    return {name:lat+', '+lon,lat,lon}
  }
  const parts=text.split(',').map(p=>p.trim()).filter(Boolean),raw=words(parts[0]??'').join(' '),key=known[raw]??raw,tail=parts.slice(1)
  // "Korea, Republic of" is one country, although it holds a comma.
  const land=tail.length>1?countryCode(tail.slice(-2).join(', ')):null,limits=land?[...tail.slice(0,-2),land]:tail
  const narrow=list=>limits.reduce((left,part)=>{
    const state=states[words(part).join(' ')],country=countryCode(part)
    return left.filter(p=>(state&&p.country==='US'&&p.state===state)||(country&&p.country===country))
  },list)
  const exact=table.filter(p=>p.key===key)
  let options=[],listed=exact.length>0
  for(const look of [()=>exact,()=>longer(key),...(wide?[()=>smallTowns(key),()=>airportAt((parts[0]??'').trim())]:[])]){
    const found=look()
    listed||=found.length>0
    options=narrow(found)
    if(options.length)break
  }
  if(!options.length&&listed)throw missing('No place called '+parts[0]+' is listed in '+tail.join(', '))
  if(!options.length)throw missing('Place not found. Try "City, Country" or latitude,longitude.')
  const p=options[0]
  return {name:[p.name,p.state,p.country].filter(Boolean).join(', '),lat:p.lat,lon:p.lon,country:p.country,others:options.length-1}
}
const OSM='OpenStreetMap Nominatim',PHOTON='Photon, OpenStreetMap data'
// Our own list first, and an open geocoder for the villages, capes and lakes that it leaves out.
export async function locate(s,text){
  try{return findPlace(text)}catch(error){
    if(error.status!==404)throw error
    // "Detroit Metro" and "Greater Boston" mean the city. A geocoder would find a street of that name instead.
    const [first,...rest]=text.split(','),city=first.trim().replace(/^(?:greater|downtown|central|metropolitan)\s+/i,'').replace(/\s+(?:metro(?:politan)?(?:\s+area)?|area|region|downtown|city cent(?:er|re))$/i,'')
    if(city&&city!==first.trim())try{return findPlace([city,...rest].join(','))}catch{}
    const tries=[text,...(/\s+to\s+/i.test(text)?[text.split(/\s+to\s+/i)[0]]:[])],o={ttl:24*hour,stale:240*hour,timeout:5000,retries:0,gap:1100,limit:300000,license:'ODbL 1.0, © OpenStreetMap contributors'}
    for(const q of tries){
      const {answers}=await s.consult([{source:OSM,read:async()=>{const [r]=await s.get(OSM,'https://nominatim.openstreetmap.org/search?'+new URLSearchParams({q,format:'jsonv2',limit:'1',addressdetails:'1','accept-language':'en'}),o);return r?{name:[r.name||r.display_name.split(', ')[0],r.address?.state,r.address?.country].filter(Boolean).join(', '),lat:+r.lat,lon:+r.lon,country:r.address?.country_code?.toUpperCase()}:null}},
        {source:PHOTON,read:async()=>{const f=(await s.get(PHOTON,'https://photon.komoot.io/api/?'+new URLSearchParams({q,limit:'1',lang:'en'}),o)).features?.[0],p=f?.properties;return f?{name:[p.name,p.state,p.country].filter(Boolean).join(', '),lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0],country:p.countrycode}:null}}],{patience:1500})
      const hit=answers.map(a=>a.value).find(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon))
      if(hit){const short=hit.name.split(', ');return {...hit,name:q===text?[...new Set([short[0],...short.slice(-2)])].join(', '):text+' (read at '+short[0]+')',others:0}}
    }
    throw error
  }
}
export const distance=(a,b)=>km(a,b)
const km=(a,b)=>{const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lon-a.lon)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))}
const MET='MET Norway',AWC='NOAA Aviation Weather Center',NWS='US National Weather Service'
async function met(s,p){
  const d=await s.get(MET,'https://api.met.no/weatherapi/locationforecast/2.0/complete?lat='+p.lat.toFixed(3)+'&lon='+p.lon.toFixed(3),{ttl:30*minute,stale:2*hour,limit:3000000,license:'CC BY 4.0'})
  expect(d.properties?.meta?.units?.air_temperature==='celsius')
  return {updated:d.properties.meta.updated_at,series:expect(d.properties.timeseries?.length&&d.properties.timeseries).map(x=>({at:Date.parse(x.time),...x.data}))}
}
// `hours` widens the look back, for callers that need to know which stations exist rather than what they read now.
export async function nearbyStations(s,p,count=2,{hours,...o}={}){
  const dx=0.9/Math.max(0.2,Math.cos(p.lat*Math.PI/180))
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
  const box=[clamp(p.lat-0.7,-90,90),clamp(p.lon-dx,-180,180),clamp(p.lat+0.7,-90,90),clamp(p.lon+dx,-180,180)].map(v=>v.toFixed(2)).join(',')
  const d=await s.get(AWC,'https://aviationweather.gov/api/data/metar?format=json&bbox='+box+(hours?'&hours='+hours:''),{ttl:5*minute,limit:3000000,absent:[204,404],accept:'*/*',parse:t=>t.trim()?JSON.parse(t):[],license:'US public domain',...o})
  const latest=new Map()
  for(const m of d??[]){
    const at=m.obsTime*1000
    if(!Number.isFinite(at)||!Number.isFinite(m.lat)||!Number.isFinite(m.lon)||!Number.isFinite(m.temp)||m.temp<-90||m.temp>60||s.now()-at>(hours?hours*60:90)*minute||at-s.now()>10*minute)continue
    if(!(latest.get(m.icaoId)?.at>at))latest.set(m.icaoId,{station:m.icaoId,name:m.name,value:m.temp,at,distance_km:+km(p,m).toFixed(1)})
  }
  return [...latest.values()].filter(x=>x.distance_km<=60).sort((a,b)=>a.distance_km-b.distance_km).slice(0,count)
}
async function grid(s,p,o){
  return (await s.get(NWS,'https://api.weather.gov/points/'+p.lat.toFixed(4).replace(/\.?0+$/,'')+','+p.lon.toFixed(4).replace(/\.?0+$/,''),{...o,ttl:24*hour,absent:[404]}))?.properties??null
}
const usa=p=>!p.country||p.country==='US'
// Map a value onto the 0 to 1 scale through published thresholds.
const scale=(v,steps)=>{let last=[0,0];for(const step of [...steps,[steps.at(-1)[0]*1.5,1]]){if(v<step[0])return last[1]+(step[1]-last[1])*(v-last[0])/(step[0]-last[0]);last=step}return 1}
const windSteps=[[39,0.25],[62,0.5],[89,0.75],[118,0.95]],gustSteps=[[62,0.25],[90,0.5],[119,0.75],[150,0.95]],rainSteps=[[20,0.25],[50,0.5],[100,0.75],[200,0.95]]
const severity={Extreme:0.95,Severe:0.75,Moderate:0.5,Minor:0.25}
// Rip currents, fog, heat and similar notices are official alerts but not storms, so they do not raise the score.
const stormy=/hurricane|tropical|typhoon|tornado|storm|wind|gale|squall|blizzard|snow|ice |winter|flood|surge|hail/i
async function storm(s,p,hours){
  const start=Math.floor(s.now()/hour)*hour,end=start+hours*hour,o={ttl:5*minute,stale:30*minute,limit:5000000,accept:'application/geo+json',license:'US public domain'}
  // Official US warnings matter more than a fast reply, so they get longer to arrive.
  const {answers,failures}=await s.consult([{source:MET,read:async()=>{
    const {series}=await met(s,p),rows=series.filter(x=>x.at>=start&&x.at<end)
    expect(rows.length&&series.at(-1).at>=end-6*hour,'Forecast does not reach that far')
    const rainOf=(x,gap)=>gap<=hour?(x.next_1_hours?.details?.precipitation_amount??0):(x.next_6_hours?.details?.precipitation_amount??0)*Math.min(1,Math.max(0,gap)/(6*hour))
    let rain=0,worst=0
    rows.forEach((x,i)=>{
      rain+=rainOf(x,(rows[i+1]?.at??end)-x.at)
    })
    // Rain risk is judged on the wettest 24 hours, not on the whole window.
    for(let i=0;i<rows.length;i++){let sum=0;for(let j=i;j<rows.length&&rows[j].at<rows[i].at+24*hour;j++){sum+=rainOf(rows[j],Math.min(rows[j+1]?.at??end,rows[i].at+24*hour)-rows[j].at)}worst=Math.max(worst,sum)}
    const gusts=rows.map(x=>x.instant.details.wind_speed_of_gust).filter(Number.isFinite)
    return {wind:3.6*Math.max(...rows.map(x=>x.instant.details.wind_speed)),gust:gusts.length?3.6*Math.max(...gusts):null,rain,worst,thunder:rows.some(x=>/thunder/.test((x.next_1_hours??x.next_6_hours)?.summary?.symbol_code??''))}
  }},...(usa(p)?[{source:NWS,read:async()=>{
    const [info,alerts]=await Promise.all([grid(s,p,o),s.get(NWS,'https://api.weather.gov/alerts/active?point='+p.lat.toFixed(4)+','+p.lon.toFixed(4),{...o,ttl:minute,stale:0}).catch(()=>null)])
    if(!info||!alerts)return null
    expect(/^https:\/\/api\.weather\.gov\/gridpoints\//.test(info.forecastGridData))
    const raw=await s.get(NWS,info.forecastGridData,o).catch(()=>null)
    const g=raw?.properties?.windGust,gustScale={'wmoUnit:km_h-1':1,'wmoUnit:m_s-1':3.6,'wmoUnit:kn':1.852}[g?.uom],gusts=gustScale?g.values.filter(v=>{const [from,span]=v.validTime.split('/'),t=Date.parse(from),h=+(span.match(/T(\d+)H/)?.[1]??0)+24*+(span.match(/P(\d+)D/)?.[1]??0);return t<end&&t+h*hour>start&&Number.isFinite(v.value)}).map(v=>v.value*gustScale):[]
    return {gust:gusts.length?Math.max(...gusts):null,alerts:alerts.features.map(f=>f.properties).filter(a=>a.status==='Actual'&&(!a.onset||Date.parse(a.onset)<end)).map(a=>({event:a.event,severity:a.severity,headline:a.headline,starts:a.onset,ends:a.ends??a.expires,storm_related:stormy.test(a.event)}))}
  }}]:[])],{patience:p.country==='US'?12000:4000})
  const model=answers.find(a=>a.source===MET)?.value,us=answers.find(a=>a.source===NWS)?.value
  // Without the official feed, a US answer could miss a warning, so it must not look complete.
  const officialMissing=p.country==='US'&&!us
  if(!model&&!us)throw failures[0]?.error??missing('No forecast covers that place and window')
  const gust=Math.max(model?.gust??-1,us?.gust??-1),parts=[
    model&&['sustained wind '+Math.round(model.wind)+' km/h',scale(model.wind,windSteps)],gust>=0&&['gusts '+Math.round(gust)+' km/h',scale(gust,gustSteps)],
    model&&[model.worst.toFixed(1)+' mm of precipitation in the wettest 24 hours',scale(model.worst,rainSteps)],model?.thunder&&['thunderstorms forecast',0.35],
    ...(us?.alerts??[]).filter(a=>a.storm_related).map(a=>['official alert: '+a.event,severity[a.severity]??0.1])].filter(Boolean).sort((a,b)=>b[1]-a[1])
  const score=parts.length?+parts[0][1].toFixed(3):null,forecast=model?Math.max(0,...parts.filter(x=>!x[0].startsWith('official')).map(x=>x[1])):null,official=us?Math.max(0,...us.alerts.filter(a=>a.storm_related).map(a=>severity[a.severity]??0.1)):null
  const checks=[...(model?[{source:MET,check:'forecast risk',value:+forecast.toFixed(3),agrees:true}]:[]),...(us?[{source:NWS,check:'official alerts',value:us.alerts.filter(a=>a.storm_related).length,agrees:!model||Math.abs(official-forecast)<=0.5}]:[]),...(officialMissing?[{source:NWS,check:'official alerts could be read',agrees:false}]:[])]
  const dataComplete=Boolean(model)&&!officialMissing
  const riskLevel=score===null?'UNKNOWN':score>=0.75?'SEVERE':score>=0.5?'HIGH':score>=0.25?'MODERATE':'LOW'
  const win=new Date(start).toISOString()+' to '+new Date(end).toISOString()
  const stormAnswer=score===null
    ?`Storm risk for ${p.name} (${win}) is UNKNOWN: forecast model unavailable and no wind, gust, or storm-alert observations were returned.`
    :`Storm risk for ${p.name} (${win}) is ${riskLevel} (score ${score}).${us?us.alerts.length?' Active official alerts: '+us.alerts.slice(0,4).map(a=>a.headline??a.event).join('; ')+'.':' No official US National Weather Service alert is active there.':''}${gust>=0?' Peak gusts '+gust.toFixed(1)+' km/h.':''}${model?' Peak wind '+model.wind.toFixed(1)+' km/h, precipitation '+model.rain.toFixed(1)+' mm.':''}${officialMissing?' Official US NWS alerts could not be read.':''}`.trim()
  return {result:{location:p.name,risk_score:score,risk_level:riskLevel,data_complete:dataComplete,answer:stormAnswer,peak_gust_kmh:gust>=0?+gust.toFixed(1):null,peak_wind_kmh:model?+model.wind.toFixed(1):null,precipitation_mm:model?+model.rain.toFixed(1):null,
    window:win,drivers:parts.slice(0,4).map(([reason,value])=>({reason,risk:+value.toFixed(3)})),official_alerts:us?.alerts??null,official_alerts_checked:!!us,
    ...(score===null?{reason:'Forecast model unavailable and no wind, gust, or storm-alert observations were returned; risk cannot be rated LOW.'}:{}),
    rule:'The highest of: official alert severity, wind, gusts, wettest 24 hours, thunderstorms. 0.25 moderate, 0.5 high, 0.75 severe. Missing observations return UNKNOWN, never LOW.'},
    verification:{status:score===null?'insufficient_data':checks.length<2?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'forecast compared with official alerts where available',checks}}
}
async function nws(s,p,hours,start){
  const o={ttl:30*minute,stale:2*hour,limit:3000000,accept:'application/geo+json',license:'US public domain'}
  const url=(await grid(s,p,o))?.forecastHourly
  if(!url)return null
  expect(/^https:\/\/api\.weather\.gov\/gridpoints\//.test(url))
  const rows=(await s.get(NWS,url,o)).properties.periods.filter(x=>Date.parse(x.startTime)>=start&&Date.parse(x.startTime)<start+hours*hour)
  if(rows.length<hours*0.9)return null
  const c=rows.filter(x=>Number.isFinite(x.temperature)).map(x=>x.temperatureUnit==='F'?(x.temperature-32)*5/9:x.temperature)
  if(!c.length)return null
  const wettest=rows.reduce((a,b)=>(b.probabilityOfPrecipitation?.value??0)>(a.probabilityOfPrecipitation?.value??0)?b:a)
  return {max:Math.max(...c),min:Math.min(...c),rain:Math.max(...rows.map(x=>x.probabilityOfPrecipitation?.value??0)),condition:(wettest.probabilityOfPrecipitation?.value??0)>=50?wettest.shortForecast:mode(rows.map(x=>x.shortForecast))}
}
const mode=list=>{const n=new Map();for(const x of list)n.set(x,(n.get(x)??0)+1);return [...n].sort((a,b)=>b[1]-a[1])[0]?.[0]??null}
// The usual sky, plus the rain or snow of the wet hours: a mostly dry day with a downpour is not just "partly cloudy".
export function outlook(steps){
  const codes=steps.map(x=>x.code?.replace(/_(day|night|polartwilight)$/,'')).filter(Boolean),falls=/rain|sleet|snow/,wet=steps.filter(x=>x.mm>0&&falls.test(x.code??''))
  const total=steps.reduce((n,x)=>n+x.mm,0),sky=label(mode(codes.filter(c=>!falls.test(c))))??null
  if(!wet.length||total<0.2)return sky
  const hours=list=>list.reduce((n,x)=>n+x.hours,0),peak=Math.max(...wet.map(x=>x.mm/x.hours)),daily=total*24/Math.max(24,hours(steps)),main=wet.reduce((a,b)=>b.mm>a.mm?b:a).code
  const kind=(peak>=7.6||daily>=30?'heavy ':peak<2.5&&daily<10?'light ':'')+main.match(falls)[0]+(/showers/.test(main)?' showers':'')+(wet.some(x=>/thunder/.test(x.code))?' and thunder':'')
  const often=hours(wet)/hours(steps)
  return often>=0.6||!sky?kind:sky.replace(/^(clear sky|fair)$/,'mostly clear')+' with '+kind+(often<0.3?' at times':'')
}
// Rough chance of rain where no official one is published, in steps of 10. Fitted to US National Weather Service chances
// by scripts/rain_chance_fit.py. In steps of 10 it was 13.1 points off at 42 other US places and 15.0 at 25 Nordic ones.
export const rainChance=(mm,humidity)=>Math.min(95,Math.max(5,10*Math.round(10/(1+Math.exp(4.08-2.5*Math.log10(1+10*mm)-0.84*Math.max(0,humidity-70)/30)))))
const roughly=pct=>pct<10?'under 10':pct>90?'over 90':'roughly '+pct
const label=code=>code?.replace(/_(day|night|polartwilight)$/,'').replace('lightssnow','lightsnow').replace('lightssleet','lightsleet').replace('andthunder',' and thunder').replace('showers',' showers').replace('clearsky','clear sky').replace('partlycloudy','partly cloudy').replace(/^(light|heavy)/,'$1 ')
const place={type:'string',required:true,minLength:2,maxLength:120,description:'City, "City, Country", or latitude,longitude'}
export const weather={
  slug:'weather',name:'Weather and storm risk',summary:'Current temperature from nearby stations checked against a model, forecasts for up to 10 days, and storm risk with official US alerts.',
  missions:[],
  sources:[{name:MET,license:'CC BY 4.0',terms:'https://api.met.no/doc/License'},{name:AWC,license:'US public domain',terms:'https://aviationweather.gov/data/api/'},{name:NWS,license:'US public domain',terms:'https://www.weather.gov/disclaimer'},{name:'GeoNames',license:'CC BY 4.0',terms:'https://www.geonames.org/about.html'}],
  limitations:['Not for safety-critical decisions. Follow official warnings.','Official storm alerts are read for US places only.','Station readings are taken at airports, which can differ from a city centre.','Outside the United States and the Nordic region the chance of rain is our rough estimate from the forecast model\'s rain and humidity. It was 13 points off on average at 42 US places and 15 at 25 Nordic places, and on average 6 to 8 too low.'],
  intents:{
    WEATHER_CHECK_TEMPERATURE:{params:{location:place},answer:['temperature_c'],example:{location:'London'}},
    WEATHER_FORECAST_GENERAL:{params:{location:place,window_hours:{type:'integer',min:1,max:240,default:24,description:'Hours ahead, up to 240'}},
      answer:['location','when','temp_max_c','temp_min_c','precipitation_probability_pct','condition'],example:{location:'Boston, US',window_hours:24}},
    STORM_ALERT_GENERAL:{params:{location:place,window_hours:{type:'integer',min:1,max:216,default:24,description:'Hours ahead to assess, up to 216'}},
      answer:['location','risk_score','risk_level','peak_gust_kmh','precipitation_mm','window'],example:{location:'Miami, Florida'}}
  },
  async run(s,q,intent){
    if(intent==='STORM_ALERT_GENERAL')return storm(s,await locate(s,q.location),q.window_hours)
    const p=await locate(s,q.location),now=s.now(),round=v=>+v.toFixed(1)
    if(intent==='WEATHER_CHECK_TEMPERATURE'){
      const {answers,failures}=await s.consult([{source:AWC,read:async()=>{const r=await nearbyStations(s,p);return r.length?r:null}},
        {source:MET,read:async()=>{
          const {series}=await met(s,p),i=series.findLastIndex(x=>x.at<=now),a=series[Math.max(i,0)],b=series[Math.max(i,0)+1]
          expect(Math.abs(a.at-now)<2*hour,'Model data is out of date')
          const t=x=>x.instant.details.air_temperature,f=b&&a.at<=now?(now-a.at)/(b.at-a.at):0
          return t(a)+(b?(t(b)-t(a))*f:0)
        }}],{patience:2500})
      const near=answers.find(a=>a.source===AWC)?.value??[],model=answers.find(a=>a.source===MET)?.value
      const readings=[...near.map(r=>r.value),...(model!==undefined?[model]:[])]
      if(!readings.length)throw failures[0]?.error??missing('No recent reading within 60 km')
      const middle=median(readings),ok=v=>Math.abs(v-middle)<=3
      const checks=[...near.map(r=>({source:AWC,station:r.station,value:r.value,distance_km:r.distance_km,observed_at:new Date(r.at).toISOString(),agrees:ok(r.value)})),...(model!==undefined?[{source:MET,value:round(model),agrees:ok(model)}]:[])]
      return {result:{temperature_c:round(middle),location:p.name,latitude:p.lat,longitude:p.lon,observed_at:near[0]?new Date(near[0].at).toISOString():null,basis:near.length?'station observations'+(model!==undefined?' and model':''):'model analysis'},
        verification:{status:near.length&&model!==undefined?checks.every(c=>c.agrees)?'corroborated':'conflict':'single_source',method:'median of the two nearest stations and the model, within 3 °C',checks}}
    }
    const start=Math.floor(now/hour)*hour,end=start+q.window_hours*hour
    const options=[{source:MET,read:async()=>{
      const {series}=await met(s,p),rows=series.filter(x=>x.at>=start&&x.at<end),reach=series.at(-1).at+6*hour
      // The feed ends nine to ten days ahead, so a ten-day question gets the days there are, and the reply says which.
      expect(rows.length&&reach>=Math.min(end,start+204*hour),'Forecast does not reach that far')
      // Beyond about 60 hours the feed is six-hourly, so include its six-hour extremes.
      const sparse=rows.filter((x,i)=>rows[i+1]?rows[i+1].at-x.at>hour:x.next_1_hours===undefined).map(x=>x.next_6_hours?.details??{})
      // A six-hour block can run past the end of the window. Its rain counts by the share inside, its chance only when all of it is.
      const steps=rows.map((x,i)=>{const hours=x.next_1_hours&&!(rows[i+1]?.at-x.at>hour)?1:6,d=hours===1?x.next_1_hours:x.next_6_hours,inside=Math.min(1,(end-x.at)/hour/hours);return d&&{hours:hours*inside,chance:inside===1?d.details?.probability_of_precipitation:null,mm:(d.details?.precipitation_amount??0)*inside,code:d.summary?.symbol_code}}).filter(Boolean),mm=steps.reduce((n,x)=>n+x.mm,0)
      const t=rows.map(x=>x.instant.details.air_temperature),rain=steps.map(x=>x.chance).filter(Number.isFinite)
      return {max:Math.max(...t,...sparse.map(d=>d.air_temperature_max).filter(Number.isFinite)),min:Math.min(...t,...sparse.map(d=>d.air_temperature_min).filter(Number.isFinite)),rain:rain.length?Math.max(...rain):null,mm,condition:outlook(steps),until:Math.min(end,reach),
        estimate:rainChance(mm,Math.max(...rows.map(x=>x.instant.details.relative_humidity).filter(Number.isFinite),0))}
    }}]
    if((!p.country||p.country==='US')&&q.window_hours<=150)options.push({source:NWS,read:()=>nws(s,p,q.window_hours,start)})
    const {answers,failures}=await s.consult(options)
    if(!answers.length)throw failures[0]?.error??missing('No forecast covers that place and window')
    const mid=k=>{const v=answers.map(a=>a.value[k]).filter(Number.isFinite);return v.length?round(median(v)):null},max=mid('max'),min=mid('min'),official=mid('rain'),model=answers.find(a=>a.source===MET)?.value,rainPct=official??model?.estimate??null,mm=model?round(model.mm):null,cond=answers.find(a=>a.value.condition)?.value.condition??null,until=Math.max(...answers.map(a=>a.value.until??end)),when=new Date(start).toISOString()+' to '+new Date(until).toISOString()
    const checks=answers.map(a=>({source:a.source,high_c:round(a.value.max),low_c:round(a.value.min),precipitation_probability_pct:a.value.rain,agrees:Math.abs(a.value.max-max)<=2&&Math.abs(a.value.min-min)<=2}))
    const answer=`Forecast for ${p.name} (${when}): high ${max} °C, low ${min} °C${rainPct!==null?', chance of precipitation '+(official===null?roughly(rainPct):rainPct)+'%'+(official===null?' (our estimate from the model\'s rain)':''):''}${mm!==null?', '+mm+' mm expected':''}${cond?', '+cond:''}. Sources: ${answers.map(a=>a.source).join(', ')}.`
    return {result:{location:p.name,when,temp_max_c:max,temp_min_c:min,precipitation_probability_pct:rainPct,condition:cond,precipitation_mm:mm,precipitation_probability_basis:rainPct===null?null:official===null?'rough estimate from model rain and humidity':'official forecast probability',answer,window_hours:Math.round((until-start)/hour),latitude:p.lat,longitude:p.lon},
      verification:{status:answers.length<2?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'forecasts compared, highs and lows within 2 °C of the middle',checks}}
  }
}
