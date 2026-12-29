import {inflateRawSync} from 'node:zlib'
import {expect,invalid,missing,unavailable} from './kernel.mjs'
import {namehash} from './keccak.mjs'
import {dollarRate} from './money.mjs'
import {words} from './text.mjs'
import {otherWallet} from './ledgers.mjs'
import listed from './data/tokens.mjs'
const minute=60000,hour=3600000

const MP='mempool.space',BS='Blockstream Explorer'
const chainFacts={license:'Public blockchain facts',gap:300,timeout:5000},subsidyAt=height=>Math.floor(5e9/2**Math.floor(height/210000))
// Fees of the 15 blocks ending at `height`, read from what each miner paid itself. Used only when mempool.space, which sums them, is down.
async function paidBlocks(s,height,old){
  const lists=await Promise.all([height,height-10].map(h=>s.get(BS,'https://blockstream.info/api/blocks/'+h,old)))
  const rows=lists.flatMap(l=>l??[]).filter((b,i,all)=>b.height<=height&&b.height>height-15&&all.findIndex(x=>x.height===b.height)===i)
  if(!rows.some(b=>b.height===height))return null
  return Promise.all(rows.map(async b=>{
    const [first]=await s.get(BS,'https://blockstream.info/api/block/'+b.id+'/txs/0',{...chainFacts,gap:60,ttl:24*hour,retries:0})
    expect(first?.vin?.[0]?.is_coinbase&&Array.isArray(first.vout))
    const reward=first.vout.reduce((t,o)=>t+o.value,0)
    return {...b,extras:{reward,totalFees:reward-subsidyAt(b.height)}}
  }))
}
export const hashprice={
  slug:'hashprice',name:'Bitcoin hashprice',summary:'What one PH/s earns per day at any Bitcoin block, calculated from difficulty, subsidy and fees.',
  missions:['mining-power'],sources:[{name:MP,terms:'https://mempool.space/terms-of-service'},{name:BS,terms:'https://blockstream.info/'}],
  limitations:['Fees are averaged over the 15 blocks ending at the chosen height. Services that average a full day will differ slightly.','Gross revenue in satoshis. Pool fees, power and price are excluded.'],
  intents:{MINING_HASHPRICE_VERIFY_GENERAL:{params:{block_height:{type:'integer',min:14,max:1e8,description:'Bitcoin block height. Omit for the latest block.'}},
    answer:['hashprice_sats_per_ph_day','block_height','hashrate_eh_s'],example:{block_height:900000}}},
  async run(s,q){
    const newest=async()=>{
      const {answers,failures}=await s.consult([[MP,'mempool.space'],[BS,'blockstream.info']].map(([source,host])=>({source,read:()=>s.get(source,'https://'+host+'/api/blocks/tip/height',{...chainFacts,ttl:30000})})),{patience:250})
      // One explorer can be a block ahead. The lower height is known to both.
      if(!answers.length)throw failures[0].error
      return expect(Math.min(...answers.map(a=>a.value)))
    }
    const height=q.block_height??await newest()
    const old={...chainFacts,ttl:q.block_height?24*hour:minute,absent:[400,404]}
    const {answers,failures}=await s.consult([{source:MP,read:()=>s.get(MP,'https://mempool.space/api/v1/blocks/'+height,old)},{source:BS,read:()=>s.get(BS,'https://blockstream.info/api/blocks/'+height,old)}],{needs:MP})
    const at=source=>answers.find(a=>a.source===source)?.value?.find(b=>b.height===height),main=at(MP),down=failures.some(f=>f.source===MP)
    if(!main&&!at(BS)&&failures.length===2)throw failures[0].error
    const blocks=main?answers.find(a=>a.source===MP).value:at(BS)&&(down||!q.block_height)?await paidBlocks(s,height,old):null
    const tip=blocks?.find(b=>b.height===height),peer=main?at(BS):null
    if(!tip){
      if(down)throw failures.find(f=>f.source===MP).error
      throw missing('That block has not been mined yet')
    }
    const window=blocks.filter(b=>b.height<=height&&b.height>height-15)
    expect(window.length===15&&window.every(b=>Number.isFinite(b.extras?.totalFees)),'Fee data is incomplete')
    const subsidy=subsidyAt(height),fees=window.reduce((t,b)=>t+b.extras.totalFees,0)/15
    const work=tip.difficulty*2**32,value=reward=>reward*86400*1e15/work
    const checks=[{check:'block subsidy matches the height',value:subsidy,agrees:tip.extras.reward-tip.extras.totalFees===subsidy&&tip.extras.totalFees>=0},
      ...(peer?[{check:'block hash',source:BS,value:peer.id,agrees:peer.id===tip.id},{check:'difficulty',source:BS,value:peer.difficulty,agrees:Math.abs(peer.difficulty/tip.difficulty-1)<1e-9}]:[])]
    const hp=+value(subsidy+fees).toFixed(3),hr=+(work/600/1e18).toFixed(3),subHp=+value(subsidy).toFixed(3),avgFees=Math.round(fees)
    const answer=`At Bitcoin block ${height}, hashprice is ${hp} sats/PH/day (${+(hp/1000).toFixed(4)} sats/TH/day; subsidy-only ${subHp} sats/PH/day). Implied network hashrate: ${hr} EH/s (difficulty ${tip.difficulty}, 15-block avg fees ${avgFees} sats).`
    return {result:{hashprice_sats_per_ph_day:hp,hashprice_sats_per_th_day:+(hp/1000).toFixed(4),block_height:height,hashrate_eh_s:hr,subsidy_only_sats_per_ph_day:subHp,average_fees_sats:avgFees,
      difficulty:tip.difficulty,block_hash:tip.id,mined_at:new Date(tip.timestamp*1000).toISOString(),answer,formula:'(subsidy + average fees) × 86,400 × 10^15 ÷ (difficulty × 2^32)'},
      verification:{status:!peer?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'calculated from block data matched on two explorers',checks}}
  }
}

// Read the single file inside a ZIP through its central directory.
export function unzip(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  let end=bytes.length-22
  while(end>=0&&v.getUint32(end,true)!==0x06054b50)end--
  expect(end>=0,'Not a ZIP file')
  const dir=v.getUint32(end+16,true)
  expect(dir+46<=bytes.length&&v.getUint32(dir,true)===0x02014b50,'Invalid ZIP directory')
  const method=v.getUint16(dir+10,true),size=v.getUint32(dir+20,true),at=v.getUint32(dir+42,true)
  expect(at+30<=bytes.length,'Invalid ZIP entry offset')
  const from=at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true)
  expect(from+size<=bytes.length,'Truncated ZIP entry')
  const raw=bytes.subarray(from,from+size)
  expect(method===8||method===0)
  return new TextDecoder().decode(method?inflateRawSync(raw,{maxOutputLength:5000000}):raw)
}
const CAISO='California ISO',EC='Energy-Charts',SM='SMARD, Bundesnetzagentur'
const hubs={NP15:'TH_NP15_GEN-APND',SP15:'TH_SP15_GEN-APND',ZP26:'TH_ZP26_GEN-APND'}
// The default load areas of the three large Californian utilities, under the names people use.
const utilities=[[/SDG ?& ?E|SDGE|SAN DIEGO GAS/,'DLAP_SDGE-APND'],[/PG ?& ?E|PGAE|PACIFIC GAS/,'DLAP_PGAE-APND'],[/\bSCE\b|SOUTHERN CALIFORNIA EDISON/,'DLAP_SCE-APND']]
// "Statnett Norway" or "EPEX France day-ahead" names one country once the operator and market words are gone.
const countryOf=name=>{const rest=name.replace(/\b(?:STATNETT|ENERGINET|TENNET|AMPRION|50HERTZ|TRANSNET ?BW|RTE|APG|ELIA|SWISSGRID|TERNA|PSE|CEPS|MAVIR|ELES|EPEX|SPOT|NORD ?POOL|DAY[- ]AHEAD|BIDDING|ZONE|MARKET|GRID|PRICE|POWER|ELECTRICITY|THE)\b/g,' ').replace(/[^A-Z0-9-]+/g,' ').trim();return zones[rest]??(zoneNames.includes(rest)?rest:null)}
const zones={DE:'DE-LU',GERMANY:'DE-LU',LUXEMBOURG:'DE-LU',FRANCE:'FR',NETHERLANDS:'NL',BELGIUM:'BE',AUSTRIA:'AT',SWITZERLAND:'CH',POLAND:'PL',CZECHIA:'CZ',HUNGARY:'HU',SLOVENIA:'SI',DENMARK:'DK1',NORWAY:'NO2',ITALY:'IT-North'}
// SMARD publishes the day-ahead auction for these zones under CC BY 4.0. The numbers are its series ids.
const smard={'DE-LU':4169,AT:4170,BE:4996,NO2:4997,DK1:252,DK2:253,FR:254,'IT-North':255,NL:256,PL:257,CH:259,SI:260,CZ:261,HU:262}
const zoneNames=['DE-LU','FR','NL','BE','AT','CH','PL','CZ','HU','SI','DK1','DK2','NO2','IT-NORTH']
const inHour=(rows,start)=>{const hit=rows.filter(([t,p])=>t>=start&&t<start+hour&&Number.isFinite(p));return hit.length?hit.reduce((t,[,p])=>t+p,0)/hit.length:null}
export async function smardPrice(s,zone,start){
  const id=smard[zone],o={stale:24*hour,license:'CC BY 4.0',limit:300000},base='https://www.smard.de/app/chart_data/'+id+'/DE/'
  if(!id)return null
  const {timestamps}=await s.get(SM,base+'index_hour.json',{...o,ttl:hour})
  const week=expect(Array.isArray(timestamps)&&timestamps).findLast(t=>t<=start)
  if(!week)return null
  return inHour((await s.get(SM,base+id+'_DE_hour_'+week+'.json',{...o,ttl:30*minute})).series,start)
}
export async function chartsPrice(s,zone,start){
  const day=new Date(start).toISOString().slice(0,10)
  const d=await s.get(EC,'https://api.energy-charts.info/price?bzn='+zone+'&start='+day+'&end='+day,{ttl:hour,stale:24*hour,license:'CC BY 4.0',absent:[404]})
  if(!d)return null
  expect(/CC BY 4\.0/i.test(d.license_info??'')&&d.unit==='EUR / MWh','Licence or unit changed')
  return inHour(d.unix_seconds.map((t,i)=>[t*1000,d.price[i]]),start)
}
// ERCOT shows one operating day per page, with a column for each trading hub and load zone.
const TX='ERCOT',GB='Elexon BMRS'
const texas=name=>{
  const cleaned=name.replace(/^ERCOT[\s:_-]*/,'').replace(/[\s-]+/g,'_')
  const isZone=/(?:^|_)ZONE(?:_|$)/.test(cleaned)
  const n=cleaned.replace(/_(HUB|ZONE)$/,'')
  if(/^(HB|LZ)_[A-Z]+$/.test(n))return n
  const place=n.replace(/^(HUB|ZONE)_/,'')
  if(/^(HOUSTON|NORTH|SOUTH|WEST|PAN|HUBAVG|BUSAVG)$/.test(place)&&(/ERCOT/.test(name)||place==='HOUSTON'))return (isZone?'LZ_':'HB_')+place
  return /^(ERCOT|TEXAS)$/.test(name)?'HB_HUBAVG':null
}
// Texas keeps US Central time. Its pages count the hours of the local day from 1 to 24.
const central=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(t).map(x=>[x.type,x.value]));return {day:p.year+p.month+p.day,label:p.month+'/'+p.day+'/'+p.year,hour:+p.hour}}
export function ercotRows(html){
  const rows=[...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(([,r])=>[...r.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(([,c])=>c.replace(/<[^>]+>/g,'').trim())),head=rows.find(r=>r.includes('HB_HOUSTON'))
  return {head:expect(head,'The ERCOT table has changed'),rows:rows.filter(r=>/^\d\d\/\d\d\/\d{4}$/.test(r[0]))}
}
async function ercot(s,node,start,asked){
  const {day,label,hour:h}=central(start),page=async(url,ttl)=>s.get(TX,url,{parse:ercotRows,ttl,stale:0,timeout:8000,accept:'text/html',absent:[404],license:'ERCOT terms of use, raw data with attribution'})
  const cell=(t,row)=>{const i=t.head.indexOf(node);if(i<0)throw missing('ERCOT publishes no hub or load zone called '+node);const v=row?.[i];return v&&Number.isFinite(+v)?+v:null}
  const [ahead,now]=await Promise.all([page('https://www.ercot.com/content/cdr/html/'+day+'_dam_spp.html',hour),asked?null:page('https://www.ercot.com/content/cdr/html/real_time_spp.html',2*minute).catch(()=>null)])
  if(!ahead)throw missing('ERCOT shows no day-ahead prices for that day. Its public pages go back about a week.')
  const price=cell(ahead,ahead.rows.find(r=>r[0]===label&&+r[1]===h+1)),last=now?.rows.at(-1)
  if(price===null)throw missing('ERCOT has no day-ahead price for that hub and hour')
  let rtPrice=null
  if(last){try{rtPrice=cell(now,last)}catch{rtPrice=null}}
  return {price,real_time:last&&rtPrice!==null?{lmp_usd_per_mwh:rtPrice,interval_ending:last[0]+' '+last[1].replace(/(\d\d)$/,':$1')+' US Central'}:null}
}
async function britain(s,start){
  const at=t=>new Date(t).toISOString().slice(0,16)+'Z'
  const {data}=await s.get(GB,'https://data.elexon.co.uk/bmrs/api/v1/balancing/pricing/market-index?'+new URLSearchParams({from:at(start),to:at(start+hour),dataProviders:'APXMIDP'}),{ttl:10*minute,stale:hour,license:'BMRS open data licence. Contains BMRS data © Elexon Limited copyright and database right '+new Date(start).getUTCFullYear()})
  const halves=expect(Array.isArray(data)&&data).filter(r=>{const t=Date.parse(r.startTime);return t>=start&&t<start+hour&&Number.isFinite(r.price)&&r.volume>0})
  return halves.length?halves.reduce((t,r)=>t+r.price,0)/halves.length:null
}
export const power={
  slug:'power',name:'Day-ahead power prices',summary:'Hourly electricity prices for Californian and Texan grid nodes, Great Britain and European zones, in US dollars.',
  missions:['resources-agriculture','autonomous-systems','mining-power','science-engineering'],
  sources:[{name:CAISO,terms:'https://www.caiso.com/legal-privacy'},{name:TX,terms:'https://www.ercot.com/help/terms'},{name:GB,terms:'https://www.elexon.co.uk/bsc/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/'},{name:SM,license:'CC BY 4.0',terms:'https://www.smard.de/en/datennutzung'},{name:EC,license:'CC BY 4.0, checked on every response',terms:'https://api.energy-charts.info/'}],
  limitations:['Day-ahead prices, except the intraday market index for Great Britain. ERCOT answers without a time also carry the newest real-time price.','European prices are converted from euros at a central bank reference rate.'],
  intents:{GRID_POWER_PRICE_GENERAL:{params:{node_or_zone:{type:'string',required:true,minLength:2,maxLength:60,description:'CAISO node or hub such as SP15, ERCOT hub or load zone such as HB_HOUSTON, GB, or a European zone such as DE-LU'},
    interval_start:{type:'string',maxLength:40,description:'Start of the hour in ISO 8601. Defaults to the current hour, UTC.'}},
    answer:['lmp_usd_per_mwh','node_or_zone','market','interval_start','currency'],get example(){return {node_or_zone:'SP15',interval_start:new Date(Date.now()-86400000).toISOString().slice(0,11)+'18:00:00Z'}}}},
  async run(s,q){
    const at=q.interval_start?Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(q.interval_start)||/^\d{4}-\d\d-\d\d$/.test(q.interval_start)?q.interval_start:q.interval_start+'Z'):s.now()
    if(!Number.isFinite(at)||at<Date.UTC(2015)||at>s.now()+48*hour)throw invalid('interval_start must be an ISO 8601 time no more than two days ahead')
    const start=Math.floor(at/hour)*hour,name=q.node_or_zone.trim().toUpperCase().replace(/^CAISO[\s:_-]*/,''),found=zones[name]??countryOf(name),zone=found==='IT-NORTH'?'IT-North':found
    const done=(value,extra,verification)=>{
      const price=+value.toFixed(5),nz=extra.node_or_zone,iso=extra.interval_start??new Date(start).toISOString(),mkt=extra.market??'day-ahead'
      const nat=extra.native_price!==undefined&&extra.native_currency&&extra.native_currency!=='USD'?` (${extra.native_price} ${extra.native_currency}/MWh)`:''
      const answer=`The ${mkt} electricity price for ${nz==='NO2'&&name!=='NO2'?'NO2, southern Norway (one of five Norwegian price zones)':nz===name?nz:q.node_or_zone.trim()+' ('+nz+')'} in the hour starting ${iso} was $${price} per MWh${nat}.`
      return {result:{lmp_usd_per_mwh:price,market:mkt,interval_start:iso,currency:'USD',answer,...extra},verification}
    }
    if(zone){
      const [{answers,failures},fx]=await Promise.all([s.consult([{source:SM,read:()=>smardPrice(s,zone,start)},...(zone==='DE-LU'?[{source:EC,read:()=>chartsPrice(s,zone,start)}]:[])]),dollarRate(s,'EUR')])
      if(!answers.length)throw failures[0]?.error??missing('No published price for that zone and hour')
      const eur=answers[0].value,{rate,reference_date}=fx
      const checks=answers.map(a=>({source:a.source,value:+a.value.toFixed(3),unit:'EUR/MWh',agrees:Math.abs(a.value-eur)<=0.02}))
      return done(eur/rate,{node_or_zone:zone,native_price:+eur.toFixed(3),native_currency:'EUR',usd_per_eur:+(1/rate).toFixed(5),fx_date:reference_date},
        {status:checks.length<2?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'official day-ahead auction result, compared in euros',checks})
    }
    const hub=texas(name)
    if(hub){
      const {price,real_time}=await ercot(s,hub,start,!!q.interval_start)
      return done(price,{node_or_zone:hub,native_currency:'USD',operator:TX,...(real_time?{real_time}:{})},{status:'single_source',method:'official market result published by the grid operator',checks:[]})
    }
    if(/^(GB|UK|GREAT BRITAIN|BRITAIN|UNITED KINGDOM|ENGLAND)$/.test(name)){
      // Without a time, answer for the last full hour, because the index is published after the fact.
      const from=q.interval_start?start:start-hour
      const [price,fx]=await Promise.all([britain(s,from),dollarRate(s,'GBP')])
      if(price===null)throw missing('No market index price for Great Britain at that hour')
      const {rate,reference_date}=fx
      return done(price/rate,{node_or_zone:'GB',market:'intraday market index',interval_start:new Date(from).toISOString(),native_price:+price.toFixed(3),native_currency:'GBP',usd_per_gbp:+(1/rate).toFixed(5),fx_date:reference_date},{status:'single_source',method:'market index price, average of two half hours',checks:[]})
    }
    const plain=name.replace(/\b(?:CAISO|CALIFORNIA ISO|TRADING|HUB|GENERATION|ZONE|DAY[- ]AHEAD|LMP|PRICE)\b/g,' ').replace(/\s+/g,' ').trim()
    const node=hubs[name]??hubs[plain]??utilities.find(([w])=>w.test(name)&&!/_/.test(name))?.[1]??name
    if(!/^[A-Z0-9_.#-]{4,60}$/.test(node)||!/[_-]/.test(node))throw missing('Unknown node or zone. Use a CAISO node, NP15, SP15, ZP26, an ERCOT hub such as HB_HOUSTON, GB or a European zone such as DE-LU.')
    const stamp=t=>new Date(t).toISOString().replace(/[-]/g,'').slice(0,14)+'-0000'
    const csv=await s.get(CAISO,'https://oasis.caiso.com/oasisapi/SingleZip?'+new URLSearchParams({queryname:'PRC_LMP',market_run_id:'DAM',version:'12',resultformat:'6',node,startdatetime:stamp(start),enddatetime:stamp(start+hour)}),
      {binary:true,parse:unzip,ttl:6*hour,stale:72*hour,gap:5000,queue:30000,timeout:15000,license:'CAISO terms of use',accept:'*/*'})
    const [head,...rows]=csv.trim().split(/\r?\n/).map(l=>l.split(',')),col=n=>head.indexOf(n)
    if(col('LMP_TYPE')<0||col('MW')<0)throw missing('CAISO has no day-ahead price for that node and hour')
    const pick=type=>rows.find(r=>r[col('LMP_TYPE')]===type&&r[col('NODE')]===node&&Date.parse(r[col('INTERVALSTARTTIME_GMT')])===start)?.[col('MW')]
    if(pick('LMP')===undefined)throw missing('CAISO has no day-ahead price for that node and hour')
    const parts=['MCE','MCC','MCL','MGHG'].map(t=>[t,+(pick(t)??0)]),price=+pick('LMP'),sum=parts.reduce((t,[,v])=>t+v,0)
    expect(Number.isFinite(price))
    return done(price,{node_or_zone:node,native_currency:'USD',components:{energy:parts[0][1],congestion:parts[1][1],losses:parts[2][1],greenhouse_gas:parts[3][1]}},
      {status:'single_source',method:'official market result with component check',checks:[{check:'price equals the sum of its components',value:+sum.toFixed(5),agrees:Math.abs(sum-price)<0.02}]})
  }
}

// The main airports of a city, for routes written in words.
const cities={'new york':'JFK LGA EWR','new york city':'JFK LGA EWR',newark:'EWR',chicago:'ORD MDW',washington:'DCA IAD','washington dc':'DCA IAD',houston:'IAH HOU',dallas:'DFW DAL','los angeles':'LAX','san francisco':'SFO','san jose':'SJC','san diego':'SAN',oakland:'OAK',sacramento:'SMF',
  atlanta:'ATL',boston:'BOS',denver:'DEN',seattle:'SEA',miami:'MIA','fort lauderdale':'FLL',orlando:'MCO',tampa:'TPA',phoenix:'PHX','las vegas':'LAS',minneapolis:'MSP',detroit:'DTW',philadelphia:'PHL',charlotte:'CLT',baltimore:'BWI','salt lake city':'SLC',portland:'PDX',nashville:'BNA',
  austin:'AUS','san antonio':'SAT','st louis':'STL','saint louis':'STL','kansas city':'MCI','new orleans':'MSY',raleigh:'RDU',pittsburgh:'PIT',cleveland:'CLE',cincinnati:'CVG',columbus:'CMH',indianapolis:'IND',milwaukee:'MKE',jacksonville:'JAX',memphis:'MEM',honolulu:'HNL',anchorage:'ANC',albuquerque:'ABQ',buffalo:'BUF',tucson:'TUS'}
const cityCodes=text=>{let rest=' '+words(text).join(' ')+' ',codes=[];for(const name of Object.keys(cities).sort((a,b)=>b.length-a.length))if(rest.includes(' '+name+' ')){rest=rest.replace(' '+name+' ',' | ');codes.push(...cities[name].split(' '))}return codes}
const FAA='FAA National Airspace System Status'
const airports=new Set('ATL BOS BWI BNA AUS CLT CLE CVG CMH DCA DEN DFW DAL DTW EWR FLL HNL HOU IAD IAH IND JAX JFK LAS LAX LGA MCI MCO MDW MEM MIA MKE MSP MSY OAK ONT ORD PBI PDX PHL PHX PIT RDU RSW SAN SAT SEA SFO SJC SJU SLC SMF SNA STL TEB TPA TUS ABQ ALB ANC BDL BHM BOI BUF BUR CHS CHA COS DSM ELP GEG GRR GSO GSP HPN ICT ISP LIT LGB MHT OGG OKC OMA ORF PSP PVD RIC RNO ROC SAV SDF SRQ SYR TUL TYS VPS PNS'.split(' '))
const field=(xml,tag)=>xml.match(new RegExp('<'+tag+'>([\\s\\S]*?)</'+tag+'>'))?.[1].replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim()??null
const minutes=t=>{if(!t)return null;const h=+(t.match(/(\d+)\s*hour/)?.[1]??0),m=+(t.match(/(\d+)\s*min/)?.[1]??0);return h||m?h*60+m:null}
export function readStatus(xml){
  const events=[],each=(tag,make)=>{for(const [,body] of xml.matchAll(new RegExp('<'+tag+'>([\\s\\S]*?)</'+tag+'>','g')))if(field(body,'ARPT'))events.push({airport:field(body,'ARPT'),reason:field(body,'Reason'),...make(body)})}
  each('Ground_Delay',b=>({kind:'ground delay',delay:minutes(field(b,'Avg')),longest:minutes(field(b,'Max'))}))
  each('Program',b=>({kind:'ground stop',delay:null,until:field(b,'End_Time')}))
  each('Delay',b=>({kind:(b.match(/Type="(\w+)"/)?.[1]??'').toLowerCase()+' delay',delay:minutes(field(b,'Max')),trend:field(b,'Trend')}))
  each('Airport',b=>({kind:'closure',delay:null,from:field(b,'Start'),until:field(b,'Reopen')}))
  return {updated:expect(field(xml,'Update_Time'),'No update time'),events}
}
export const airport={
  slug:'airport',name:'US airport disruption',summary:'Live ground stops, delay programmes and closures at 98 US airports, from the FAA.',
  missions:['consumer-automation'],sources:[{name:FAA,license:'US public domain',terms:'https://nasstatus.faa.gov/'}],
  limitations:['Airport-wide status only. It does not track single flights.','US airports only.'],
  intents:{TRAVEL_DISRUPTION_GENERAL:{params:{route_or_flight:{type:'string',required:true,minLength:3,maxLength:120,description:'US airport code, a large US city, or a route such as JFK-LAX'}},
    answer:['route_or_flight','disrupted','status','delay_minutes','reason'],example:{route_or_flight:'JFK-LAX'}}},
  async run(s,q){
    const codes=[...new Set((q.route_or_flight.toUpperCase().match(/\b[A-Z]{3,4}\b/g)??[]).map(c=>c.length===4&&c[0]==='K'?c.slice(1):c).filter(c=>airports.has(c)))]
    if(!codes.length)codes.push(...cityCodes(q.route_or_flight))
    if(!codes.length)throw invalid(/\b[A-Z]{2}\s?\d{1,4}\b/i.test(q.route_or_flight)?'Single flights are not tracked. Send the airport codes on the route.':'Send a US airport code such as ATL')
    const data=await s.get(FAA,'https://nasstatus.faa.gov/api/airport-status-information',{parse:readStatus,ttl:minute,limit:500000,accept:'application/xml',license:'US public domain'})
    const hits=data.events.filter(e=>codes.includes(e.airport)),worst=['closure','ground stop','ground delay'].map(k=>hits.find(h=>h.kind===k)).find(Boolean)??hits[0]
    // Listed closures often cover private flights only, so do not call the airport shut on that notice alone.
    const partial=h=>h.kind==='closure'&&/non.?sked|GA |general aviation|PPR|except/i.test(h.reason??''),real=hits.filter(h=>!partial(h)),top=real.includes(worst)?worst:real[0]
    return {result:{route_or_flight:q.route_or_flight,disrupted:real.length>0,status:top?top.airport+' '+top.kind:'no FAA delay programme at '+codes.join(' or '),delay_minutes:Math.max(0,...real.map(h=>h.delay??0)),reason:top?top.reason??'The FAA gives no reason':'The FAA lists no ground stop, delay programme or full closure at '+codes.join(' or '),
      airports:codes,events:hits.map(h=>({...h,limited_to_some_traffic:partial(h)})),faa_updated:data.updated},
      verification:{status:'single_source',method:'official FAA feed',checks:[]}}
  }
}

// Free public nodes limit how often one address may ask, so most chains have a spare. Any two that agree are enough.
const PN='PublicNode',DR='dRPC',FB='Flashbots',MB='MEV Blocker',TD='Tenderly'
const chains={
  ethereum:{id:1,nodes:{[PN]:'ethereum-rpc.publicnode.com',[DR]:'eth.drpc.org',[FB]:'rpc.flashbots.net',[MB]:'rpc.mevblocker.io',[TD]:'mainnet.gateway.tenderly.co'}},
  base:{id:8453,nodes:{[PN]:'base-rpc.publicnode.com',[DR]:'base.drpc.org','Base':'mainnet.base.org',[TD]:'base.gateway.tenderly.co'}},
  arbitrum:{id:42161,nodes:{[PN]:'arbitrum-one-rpc.publicnode.com',[DR]:'arbitrum.drpc.org','Arbitrum':'arb1.arbitrum.io/rpc',[TD]:'arbitrum.gateway.tenderly.co'}},
  optimism:{id:10,nodes:{[PN]:'optimism-rpc.publicnode.com',[DR]:'optimism.drpc.org','Optimism':'mainnet.optimism.io',[TD]:'optimism.gateway.tenderly.co'}},
  polygon:{id:137,nodes:{[PN]:'polygon-bor-rpc.publicnode.com',[DR]:'polygon.drpc.org',[TD]:'polygon.gateway.tenderly.co'}},
  bsc:{id:56,nodes:{[PN]:'bsc-rpc.publicnode.com',[DR]:'bsc.drpc.org','BNB Chain':'bsc-dataseed.bnbchain.org','BNB Chain, public node':'bsc-dataseed-public.bnbchain.org'}}}
const tokens={ethereum:{USDC:'0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',USDT:'0xdAC17F958D2ee523a2206206994597C13D831ec7',DAI:'0x6B175474E89094C44Da98b954EedeAC495271d0F',WETH:'0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',WBTC:'0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
  LINK:'0x514910771AF9Ca656af840dff83E8264EcF986CA',UNI:'0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984',AAVE:'0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9',SHIB:'0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE',PEPE:'0x6982508145454Ce325dDbE47a25d4ec3d2311933'},
  base:{USDC:'0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'},arbitrum:{USDC:'0xaf88d065e77c8cC2239327C5EDb3A432268e5831'},optimism:{USDC:'0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85'},polygon:{USDC:'0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359'},
  bsc:{USDC:'0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',USDT:'0x55d398326f99059fF775485246999027B3197955'}}
const nodeSources=[{name:PN,terms:'https://www.publicnode.com/terms-of-service'},{name:DR,terms:'https://drpc.org/terms'},{name:FB,terms:'https://docs.flashbots.net/flashbots-protect/overview'},{name:MB,terms:'https://mevblocker.io'},{name:TD,terms:'https://tenderly.co/terms'},{name:'BNB Chain public nodes',terms:'https://docs.bnbchain.org/bnb-smart-chain/developers/json_rpc/json-rpc-endpoint/'},{name:'Base, Arbitrum and Optimism public nodes',terms:'https://docs.base.org/'}]
// One node saying the contract does not exist tells the caller more than another being busy.
const firmest=failures=>(failures.find(f=>f.error.status===404)??failures[0]).error
const pairUp={quorum:2,grace:250}
const whole=rows=>Array.isArray(rows)&&rows.every(r=>r.result)
function decodeText(hex){
  if(typeof hex!=='string'||!/^0x[0-9a-f]*$/i.test(hex))return ''
  const b=Buffer.from(hex.slice(2),'hex')
  if(b.length===0)return ''
  if(b.length===32)return b.toString().replace(/\0+$/,'')
  if(b.length<64)return ''
  const n=Number(BigInt('0x'+b.subarray(32,64).toString('hex')))
  return Number.isFinite(n)&&n>=0?b.subarray(64,64+Math.min(n,64)).toString():''
}
// The chain a text names, or Ethereum when it names none.
function chainIn(text){
  const chain=[...Object.keys(chains),'solana','bnb','avalanche','tron','bitcoin'].find(c=>new RegExp('\\b'+c+'\\b','i').test(text))??'ethereum'
  if(!chains[chain])throw invalid('Supported chains: '+Object.keys(chains).join(', '))
  return chain
}
// The newest block that both providers call final, and a reader for each provider that is on the right chain.
async function finalized(s,chain,level='finalized'){
  const {id,nodes:hosts}=chains[chain]
  // Several calls travel in one request, because the nodes count requests.
  const nodes=Object.entries(hosts).map(([source,host])=>({source,calls:async(list,ttl)=>{
    const ask=()=>s.get(source,'https://'+host,{body:list.map(([method,params],i)=>({jsonrpc:'2.0',id:i+1,method,params})),ttl,gap:60,timeout:6000,keep:whole,license:'Public blockchain facts'})
    let rows=await ask()
    // A busy node reports the fault inside a normal reply, so it gets one more try after a short rest.
    if(!whole(rows)){await new Promise(r=>setTimeout(r,400));rows=await ask()}
    expect(Array.isArray(rows)&&rows.length===list.length,'Node returned an error')
    return list.map((_,i)=>{const r=rows.find(x=>x.id===i+1);return expect(r&&!r.error&&r.result,'Node returned an error')})
  }}))
  const heads=await s.consult(nodes.map(n=>({source:n.source,read:async()=>{
    const [net,head]=await n.calls([['eth_chainId',[]],['eth_getBlockByNumber',[level,false]]],10000)
    expect(Number(net)===id,'Wrong chain')
    return {n,number:Number(head.number),time:Number(head.timestamp)}
  }})),pairUp)
  if(!heads.answers.length)throw heads.failures[0].error
  const oldest=heads.answers.map(h=>h.value).reduce((x,y)=>y.number<x.number?y:x)
  return {missed:heads.failures,block:oldest.number,time:oldest.time,tag:'0x'+oldest.number.toString(16),nodes:heads.answers.map(h=>h.value.n)}
}
// Read the same state from several providers. Some keep only recent state, which on a fast chain is newer than the finalized block.
// When none can read the finalized block, the newest one is read instead, and the method says so.
async function readState(s,chain,read,preset=null){
  for(const level of ['finalized','latest']){
    const at=level==='finalized'&&preset?preset:await finalized(s,chain,level),reads=await s.consult(at.nodes.map(n=>({source:n.source,read:()=>read(n,at.tag)})),pairUp)
    if(!reads.answers.length&&level==='finalized'&&!reads.failures.some(f=>f.error.status===404))continue
    return {...at,reads,where:level==='finalized'?'at one finalized block':'at one recent block that is not final yet, because no provider could read the finalized one'}
  }
}
// Tokens that belong to one network are read there when the question names no chain.
const home={OP:'optimism',ARB:'arbitrum',AERO:'base'}
// Well-known contracts that the public token list leaves out.
const extra={ethereum:{stETH:'0xae7ab96520DE3A18E5e111B5EaAb095312D7fE84',wstETH:'0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0',USDe:'0x4c9EDD5852cd905f086C759E8383e09bff1E68B3',
  WLD:'0x163f8c2467924be0ae7b5347228cabf260318753',crvUSD:'0xf939e0a03fb07f59a73314e73794be0e57ac1b4e',GHO:'0x40d16fc0246ad3160ccc09b8d0d3a2cd28ae6c2f',TUSD:'0x0000000000085d4780b73119b644ae5ecd22b376',rETH:'0xae78736cd615f374d3085123a210448e74fc6393',weETH:'0xcd5fe23c85820f7b72d0926fc9b05b43e359b7ee',
  sUSDe:'0x9d39a5de30e57443bff2a8307a4256c8797a3497',sUSDS:'0xa3931d71877c0e7a3148cb7eb4463524fec27fbd',FDUSD:'0xc5f0f7b66764f6ec8c8dff7ba683102295e16409',LEO:'0x2af5d2ad76741191d15dfe7bf6ac92d4bd912ca3',POL:'0x455e53cbb86018ac2b8092fdcd39d8444affc3f6'}}
let lists
function listedToken(chain,symbol){
  lists??=new Map(listed.split('\n').map(l=>{const [name,rows]=l.split('|');return [name,new Map(rows.split(',').map(r=>{const [k,v]=r.split(':');return [k.toUpperCase(),v]}))]}))
  const named=Object.entries(extra[chain]??{}).find(([k])=>k.toUpperCase()===symbol)
  return Object.hasOwn(tokens[chain],symbol)?tokens[chain][symbol]:named?.[1]??lists.get(chain)?.get(symbol)??null
}
// The symbol that a short text asks about, without the words around it.
function symbolIn(text,chain){
  const rest=text.replace(new RegExp('\\b(?:on|the|of|in|for|total|circulating|supply|token|tokens|coin|chain|network|mainnet|erc-?20|'+chain+')\\b','gi'),' ').match(/[A-Za-z0-9.]+/g)??[]
  if(rest.length===1&&listedToken(chain,rest[0].toUpperCase()))return rest[0].toUpperCase()
  return rest.map(w=>w.toUpperCase()).find(w=>Object.hasOwn(tokens[chain],w))??rest.find(w=>/^[A-Z0-9]{3,}$/.test(w)&&listedToken(chain,w))??null
}
const decimal=(raw,places)=>{const d=String(raw).padStart(places+1,'0');return places?d.slice(0,-places)+'.'+d.slice(-places):d}
export const supply={
  slug:'supply',name:'Token total supply',summary:'A token’s total supply read from its contract at one finalized block by at least two node providers.',
  missions:['exchange'],sources:nodeSources,
  limitations:['One chain at a time. It does not add up supply across chains.','Total supply on the contract, not circulating supply.'],
  intents:{TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL:{params:{token:{type:'string',required:true,minLength:2,maxLength:120,description:'Token symbol or contract address, with its chain. For example "USDC on base". The chain defaults to Ethereum.'}},
    answer:['total_supply'],example:{token:'USDC on ethereum'}}},
  async run(s,q){
    const own=home[q.token.trim().toUpperCase()],chain=own??chainIn(q.token)
    let address=q.token.match(/0x[0-9a-fA-F]{40}\b/)?.[0],symbol=null
    if(!address){
      symbol=symbolIn(q.token,chain)
      if(!symbol)throw missing('Unknown symbol on '+chain+'. Send the contract address.')
      address=listedToken(chain,symbol)
    }
    const {block,missed,reads,where}=await readState(s,chain,async(n,tag)=>{
      const [raw,dec,sym]=await n.calls(['0x18160ddd','0x313ce567','0x95d89b41'].map(data=>['eth_call',[{to:address,data},tag]]),24*hour)
      if(raw==='0x'||dec==='0x')throw missing('That address is not a token contract on '+chain)
      return {raw:BigInt(raw).toString(),decimals:Number(dec),symbol:decodeText(sym)}
    })
    if(!reads.answers.length)throw firmest(reads.failures)
    const first=reads.answers[0].value
    expect(first.decimals<=36)
    if(symbol)expect(first.symbol.toUpperCase()===symbol||(symbol==='USDT'&&/USD.?T/i.test(first.symbol)),'Contract symbol does not match')
    const exact=decimal(first.raw,first.decimals)
    const checks=reads.answers.map(r=>({source:r.source,value:r.value.raw,agrees:r.value.raw===first.raw&&r.value.decimals===first.decimals})),unanswered=[...missed,...reads.failures].map(f=>({source:f.source,reason:f.error.message}))
    const answer=`${first.symbol} (${address}) on ${chain}: total supply ${exact} at block ${block} (decimals ${first.decimals}).`
    return {result:{total_supply:Number(exact),total_supply_exact:exact,token:first.symbol,address,chain,block,decimals:first.decimals,answer},
      verification:{status:checks.length<2?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'same contract call '+where+' on two providers',checks,unanswered}}
  }
}

const native={ethereum:'ETH',base:'ETH',arbitrum:'ETH',optimism:'ETH',polygon:'POL',bsc:'BNB'}
const registryAddress='0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e',nobody='0x'+'0'.repeat(40)
// Both providers must resolve a name to the same address, because a wrong one would answer about someone else's wallet.
async function resolveName(s,name){
  const at=await finalized(s,'ethereum'),{tag,block,nodes}=at,node=namehash(name).slice(2)
  const word=v=>{expect(/^0x[0-9a-f]{64}$/i.test(v),'Unexpected name record');return '0x'+v.slice(26).toLowerCase()}
  const found=await s.consult(nodes.map(n=>({source:n.source,read:async()=>{
    const resolver=word((await n.calls([['eth_call',[{to:registryAddress,data:'0x0178b8bf'+node},tag]]],24*hour))[0])
    if(resolver===nobody)return nobody
    const [raw]=await n.calls([['eth_call',[{to:resolver,data:'0x3b3b57de'+node},tag]]],24*hour)
    return raw==='0x'?nobody:word(raw)
  }})),pairUp)
  if(!found.answers.length)throw found.failures[0].error
  const all=[...new Set(found.answers.map(a=>a.value))]
  if(all.length>1)throw unavailable('The two providers resolve '+name+' differently, so no balance is given')
  if(all[0]===nobody)throw missing('No address is set for '+name+' on Ethereum')
  return {address:all[0],block,providers:found.answers.length,at}
}
export const wallet={
  slug:'wallet',name:'Wallet balance',summary:'The coin or token balance of one address or ENS name, read at one finalized block by at least two node providers.',
  missions:[],sources:supply.sources,
  limitations:['The balance is as of the newest finalized block, which can be several minutes old.','One chain and one asset at a time. It does not list every token a wallet holds.','ENS names that depend on an off-chain lookup are not supported.'],
  intents:{WALLET_BALANCE_CHECK_GENERAL:{params:{
    address:{type:'string',required:true,minLength:4,maxLength:120,description:'Wallet address (0x and 40 hex digits) or ENS name such as vitalik.eth.'},
    // The registered files quote this text, so it stays as published.
    chain:{type:'string',required:true,minLength:2,maxLength:40,description:'One of: ethereum, base, arbitrum, optimism, polygon.'},
    token:{type:'string',maxLength:120,description:'Token symbol or contract address. Leave empty for the chain’s own coin.'}},
    answer:['address','chain','balance','token_symbol','as_of'],example:{address:'vitalik.eth',chain:'ethereum'}}},
  async run(s,q){
    const chain=q.chain.trim().toLowerCase().replace(/^(eth|mainnet|ethereum mainnet)$/,'ethereum').replace(/ (mainnet|one)$/,'').replace(/^(?:bnb|binance)(?: smart)?(?: chain)?$|^bnb smart chain \(bsc\)$/,'bsc')
    const other=await otherWallet(s,chain,q)
    if(other)return other
    if(!Object.hasOwn(chains,chain))throw invalid('Supported chains: '+Object.keys(chains).join(', ')+', solana, bitcoin')
    const given=q.address.trim(),named=!/^0x/i.test(given)
    if(!named&&!/^0x[0-9a-f]{40}$/i.test(given))throw invalid('An address is 0x followed by 40 hex digits')
    if(named&&!/^(?:[a-z0-9_-]{1,63}\.)+[a-z]{2,20}$/i.test(given))throw invalid('Send a 0x address or an ENS name such as vitalik.eth')
    const symbol=q.token?.trim().toUpperCase(),coin=!symbol||symbol===native[chain]
    const token=coin?null:/^0x[0-9a-f]{40}$/i.test(symbol)?q.token.trim():listedToken(chain,symbol)
    if(!coin&&!token)throw missing('Unknown token on '+chain+'. Send its contract address.')
    const name=named?await resolveName(s,given.toLowerCase()):null,address=name?.address??given.toLowerCase()
    const {block,time,missed,reads,where}=await readState(s,chain,async(n,tag)=>{
      if(coin)return {raw:BigInt((await n.calls([['eth_getBalance',[address,tag]]],24*hour))[0]).toString(),decimals:18,symbol:native[chain]}
      const [raw,dec,sym]=await n.calls(['0x70a08231'+address.slice(2).padStart(64,'0'),'0x313ce567','0x95d89b41'].map(data=>['eth_call',[{to:token,data},tag]]),24*hour)
      if(raw==='0x'||dec==='0x')throw missing('That address is not a token contract on '+chain)
      return {raw:BigInt(raw).toString(),decimals:Number(dec),symbol:decodeText(sym)}
    },chain==='ethereum'?name?.at:null)
    if(!reads.answers.length)throw firmest(reads.failures)
    const first=reads.answers[0].value
    expect(first.decimals<=36)
    if(token&&!/^0X/.test(symbol))expect(first.symbol.toUpperCase()===symbol||(symbol==='USDT'&&/USD.?T/i.test(first.symbol)),'Contract symbol does not match')
    const checks=reads.answers.map(r=>({check:'balance at block '+block,source:r.source,value:r.value.raw,agrees:r.value.raw===first.raw&&r.value.decimals===first.decimals})),unanswered=[...missed,...reads.failures].map(f=>({source:f.source,reason:f.error.message}))
    if(name)checks.push({check:given+' resolves to one address',value:address,agrees:name.providers>1})
    const exact=decimal(first.raw,first.decimals),asOf=new Date(time*1000).toISOString()
    const answer=`${name?given.toLowerCase()+' ('+address+')':address} holds ${exact.replace(/\.?0+$/,m=>m.includes('.')?'':m)} ${first.symbol} on ${chain}, read at block ${block} (${asOf}) from ${checks.filter(c=>c.source).length} independent node${checks.filter(c=>c.source).length===1?'':'s'}.`
    return {result:{address,chain,balance:Number(exact),token_symbol:first.symbol,balance_exact:exact,answer,...(name?{name:given.toLowerCase()}:{}),...(token?{token_address:token}:{}),block,as_of:asOf},
      verification:{status:reads.answers.length<2||(name&&name.providers<2)?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict',method:'same read '+where+' on two providers',checks,unanswered}}
  }
}
