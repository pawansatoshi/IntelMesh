// Wallet balances on chains that are not Ethereum-like: Solana and Bitcoin.
import {createHash} from 'node:crypto'
import {expect,invalid,missing} from './kernel.mjs'
const hour=3600000,facts={license:'Public blockchain facts',timeout:6000}
const SOL='Solana public node',SPN='PublicNode Solana',SDR='dRPC Solana',SPK='Pocket Network Solana',MP='mempool.space',BS='Blockstream Explorer'
const solana={[SOL]:'https://api.mainnet-beta.solana.com',[SPN]:'https://solana-rpc.publicnode.com',[SDR]:'https://solana.drpc.org',[SPK]:'https://solana.api.pocket.network'}
// Mint addresses of the most used tokens. Any other token is asked for by its mint address.
const mints={USDC:'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',USDT:'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',WSOL:'So11111111111111111111111111111111111111112',JUP:'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',BONK:'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',WIF:'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',PYUSD:'2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo'}
const base58=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/
const letters='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const bytes58=text=>{let n=0n;for(const c of text)n=n*58n+BigInt(letters.indexOf(c));return Buffer.from(n.toString(16).padStart(64,'0'),'hex')}
const text58=bytes=>{let n=BigInt('0x'+bytes.toString('hex')),out='';while(n){out=letters[Number(n%58n)]+out;n/=58n}for(const b of bytes){if(b)break;out='1'+out}return out}
const P=2n**255n-19n,power=(b,e)=>{let r=1n;for(b%=P;e;e>>=1n){if(e&1n)r=r*b%P;b=b*b%P}return r},D=(P-121665n)*power(121666n,P-2n)%P
// Whether 32 bytes are a point of the ed25519 curve. A derived address must not be one.
const onCurve=bytes=>{
  const b=Buffer.from(bytes).reverse();b[0]&=127
  const y=BigInt('0x'+b.toString('hex')),yy=y*y%P,square=(yy-1n+P)*power(D*yy+1n,P-2n)%P
  return square===0n||power(square,(P-1n)/2n)===1n
}
// The account where a wallet normally keeps one token, by Solana's published derivation rule.
export function tokenAccount(owner,mint,program){
  const home=bytes58('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL')
  for(let bump=255;bump>=0;bump--){
    const h=createHash('sha256').update(Buffer.concat([owner,program,mint].map(bytes58))).update(Buffer.from([bump])).update(home).update('ProgramDerivedAddress').digest()
    if(!onCurve(h))return text58(h)
  }
}
const decimal=(raw,places)=>{const d=String(raw).padStart(places+1,'0');return (places?d.slice(0,-places)+'.'+d.slice(-places):d).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'')}
const verdict=checks=>checks.length<2?'single_source':checks.every(c=>c.agrees)?'corroborated':'conflict'
function reply(q,chain,exact,symbol,checks,failures,at,where,extra={}){
  const as_of=new Date(at).toISOString()
  return {result:{address:q.address.trim(),chain,balance:Number(exact),token_symbol:symbol,balance_exact:exact,answer:`${q.address.trim()} holds ${exact} ${symbol} on ${chain}, read ${where} (${as_of}) from ${checks.length} independent source${checks.length>1?'s':''}.`,...extra,as_of},
    verification:{status:verdict(checks),method:'same balance read from independent sources',checks,unanswered:failures.map(f=>({source:f.source,reason:f.error.message}))}}
}
async function onSolana(s,q){
  const owner=q.address.trim(),asked=q.token?.trim()??'',coin=!asked||/^(?:SOL|solana|native)$/i.test(asked),mint=coin?null:base58.test(asked)?asked:mints[asked.toUpperCase().replace(/^\$/,'')]
  if(!base58.test(owner))throw invalid('A Solana address is 32 to 44 letters and digits')
  if(!coin&&!mint)throw missing('Unknown token on solana. Send its mint address.')
  const read=source=>async()=>{
    const ask=async(method,params)=>{const r=await s.get(source,solana[source],{...facts,body:{jsonrpc:'2.0',id:1,method,params},ttl:20000,gap:150,retries:3,limit:2000000,keep:d=>!d.error});expect(r&&!r.error&&r.result!==undefined,'Node returned an error');return r.result}
    if(coin){const r=await ask('getBalance',[owner,{commitment:'finalized'}]);return {raw:BigInt(r.value).toString(),places:9,slot:r.context.slot}}
    const listing=await ask('getTokenAccountsByOwner',[owner,{mint},{encoding:'jsonParsed',commitment:'finalized'}]).catch(()=>null)
    if(!listing){
      // Free nodes often refuse that search, but let anyone read one account.
      const parsed={encoding:'jsonParsed',commitment:'finalized'},about=(await ask('getAccountInfo',[mint,parsed])).value
      if(about?.data?.parsed?.type!=='mint')throw missing('That address is not a token on solana')
      const r=await ask('getAccountInfo',[tokenAccount(owner,mint,about.owner),parsed])
      return {raw:r.value?.data?.parsed?.info?.tokenAmount?.amount??'0',places:about.data.parsed.info.decimals,slot:r.context.slot,main:true}
    }
    const r=listing,held=expect(Array.isArray(r.value)&&r.value).map(a=>a.account.data.parsed.info.tokenAmount)
    // A wallet without an account for the token holds none of it. The mint still has to exist, or the zero would be about nothing.
    const places=held[0]?.decimals??(await ask('getTokenSupply',[mint,{commitment:'finalized'}])).value.decimals
    return {raw:held.reduce((t,a)=>t+BigInt(a.amount),0n).toString(),places,slot:r.context.slot}
  }
  const {answers,failures}=await s.consult(Object.keys(solana).map(source=>({source,read:read(source)})),{quorum:2,patience:3000})
  if(!answers.length)throw failures[0].error
  // The search covers every account of the wallet, so it goes before a reading of the main one.
  answers.sort((a,b)=>!!a.value.main-!!b.value.main)
  const first=answers[0].value,name=coin?'SOL':base58.test(asked)?Object.keys(mints).find(k=>mints[k]===mint)??'tokens of mint '+mint:asked.toUpperCase().replace(/^\$/,'')
  return reply(q,'solana',decimal(first.raw,first.places),name,answers.map(a=>({check:'balance at slot '+a.value.slot,source:a.source,value:a.value.raw,agrees:a.value.raw===first.raw})),failures,s.now(),'at slot '+first.slot+(first.main?' from the wallet\'s main account for this token':''),{slot:first.slot,...(mint?{token_address:mint}:{})})
}
async function onBitcoin(s,q){
  const address=q.address.trim()
  if(!/^(?:bc1[a-z0-9]{11,87}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/i.test(address))throw invalid('Send a Bitcoin address')
  if(q.token&&!/^(?:BTC|bitcoin)$/i.test(q.token.trim()))throw missing('Only BTC balances are read on bitcoin')
  const {answers,failures}=await s.consult([[MP,'mempool.space'],[BS,'blockstream.info']].map(([source,host])=>({source,read:async()=>{const r=await s.get(source,'https://'+host+'/api/address/'+address,{...facts,ttl:60000,gap:300});return expect(Number.isFinite(r.chain_stats?.funded_txo_sum)&&r.chain_stats.funded_txo_sum-r.chain_stats.spent_txo_sum>=0&&r.chain_stats)}})),{quorum:2,patience:3000})
  if(!answers.length)throw failures[0].error
  const left=a=>a.value.funded_txo_sum-a.value.spent_txo_sum
  return reply(q,'bitcoin',decimal(left(answers[0]),8),'BTC',answers.map(a=>({check:'confirmed balance',source:a.source,value:left(a),agrees:left(a)===left(answers[0])})),failures,s.now(),'from confirmed transactions')
}
export async function otherWallet(s,chain,q){
  if(/^(?:solana|sol)$/.test(chain))return onSolana(s,q)
  if(/^(?:bitcoin|btc)$/.test(chain))return onBitcoin(s,q)
  return null
}
