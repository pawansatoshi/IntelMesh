const check = (ok, msg='Check the number and range of values.') => {
  if (!ok) throw new Error(msg)
}
const sum = a => a.reduce((s,x)=>s+x,0)
const mean = a => sum(a)/a.length
const dot = (a,b)=>sum(a.map((v,i)=>v*b[i]))
function series(a,min=1){
  check(Array.isArray(a)&&a.length>=min&&a.length<=512&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9),
    'Use '+min+' to 512 finite numbers within ±1 billion.')
  return a
}
function pair(a,b){
  check(series(a,2).length===series(b,2).length,'Use equal-length series.')
}
function ints(a){check(a.every(Number.isSafeInteger),'Use whole numbers.')}
const items=[]
function add(id,group,title,method,sample,fn){
  items.push({id,group,title,method,sample,fn})
}
const lab='Science',math='Mathematics',ops='Optimization',audit='Verification'
add('trend',lab,'Linear trend','Least squares fit with an intercept. Residuals use the original y units.',{x:[1,2,3,4,5,6,7],y:[12,18,15,24,28,26,35]},({x,y})=>{
  pair(x,y)
  const mx=mean(x),my=mean(y),dx=x.map(v=>v-mx),dy=y.map(v=>v-my)
  check(Math.min(...x)!==Math.max(...x),'Vary x to identify the slope.')
  const slope=dot(dx,dy)/dot(dx,dx), intercept=mean(y)-slope*mean(x)
  return {slope,intercept,rmse:Math.hypot(...dy.map((v,i)=>v-slope*dx[i]))/Math.sqrt(x.length)}
})
add('spread',lab,'Sample statistics','Median, arithmetic mean and sample standard deviation with n − 1 denominator.',{values:[11,18,15,19,24]},({values:a})=>{
  const b=series(a,2).slice().sort((x,y)=>x-y), m=mean(b),i=b.length>>1
  return {mean:m,median:b.length%2?b[i]:(b[i-1]+b[i])/2,sd:Math.hypot(...b.map(v=>v-m))/Math.sqrt(b.length-1)}
})
add('area',lab,'Integrated exposure','Trapezoidal integral for increasing sample times. Units are time × value.',{time:[0,1,4],value:[0,2,4]},({time:t,value:v})=>{
  pair(t,v)
  return {area:sum(t.slice(1).map((x,i)=>{check(x>t[i],'Times must increase.');return (x-t[i])*(v[i]+v[i+1])/2}))}
})
add('temperature',lab,'Temperature scale','Convert absolute temperatures between K, °C and °F. Enter K, C or F.',{value:32,from:'F',to:'C'},({value:v,from,to})=>{
  series([v]);check([from,to].every(x=>['C','F','K'].includes(x)))
  const k=from==='K'?v:from==='C'?v+273.15:(v+459.67)/1.8
  check(k>=0,'Below absolute zero.')
  return {value:to==='K'?k:to==='C'?k-273.15:k*1.8-459.67,unit:to}
})
add('gaps',audit,'Sensor continuity','Count skipped samples on an integer time grid. Times and step use the same unit.',{times:[0,5,15,30],step:5},({times,step})=>{
  series(times,2);series([step]);ints([...times,step]);check(step>0)
  const gaps=[]
  for(let i=1;i<times.length;i++){
    const n=(times[i]-times[i-1])/step
    check(n>0&&Number.isInteger(n),'Samples must increase on the stated grid.')
    if(n>1)gaps.push({after:times[i-1],missing:n-1})
  }
  return {missing:sum(gaps.map(g=>g.missing)),gaps}
})
add('error',audit,'Prediction error','Mean absolute error and root mean square error against paired observations.',{observed:[3,4,8],predicted:[2,6,8]},({observed:a,predicted:b})=>{
  pair(a,b);const d=a.map((x,i)=>Math.abs(x-b[i]))
  return {mae:mean(d),rmse:Math.hypot(...d)/Math.sqrt(d.length),maximum:Math.max(...d)}
})
add('poly',math,'Polynomial value','Horner evaluation and derivative. Enter coefficients in descending order.',{coefficients:[2,0,-5,1],x:3},({coefficients:c,x})=>{
  series(c);series([x]);let value=0,derivative=0
  for(const a of c){derivative=x*derivative+value;value=x*value+a}
  return {value,derivative}
})
add('linear',math,'Linear system','Solve ax + by = e and cx + dy = f for integer coefficients up to 1 million.',{a:3,b:2,c:1,d:-1,e:12,f:-1},({a,b,c,d,e,f})=>{
  const v=series([a,b,c,d,e,f]);ints(v);check(v.every(n=>Math.abs(n)<=1e6))
  const det=a*d-b*c;check(det!==0,'No unique solution.')
  return {x:(e*d-b*f)/det,y:(a*f-e*c)/det}
})
add('angle',math,'Vector angle','Angle in degrees between two nonzero vectors using normalized components.',{a:[2,3],b:[4,1]},({a,b})=>{
  pair(a,b);const u=Math.hypot(...a),v=Math.hypot(...b);check(u>0&&v>0)
  const cos=dot(a.map(x=>x/u),b.map(x=>x/v))
  return {degrees:Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI}
})
add('budget',ops,'Budget allocation','Maximum total value with each item used at most once. Integer costs and capacity up to 2,000.',{cost:[2,3,5],value:[4,5,7],capacity:5},({cost,value,capacity:c})=>{
  pair(cost,value);series([c]);ints([c,...cost,...value]);check(c>=0&&c<=2000&&cost.every(x=>x>0&&x<=2000))
  const dp=Array(c+1).fill(0)
  cost.forEach((w,i)=>{for(let j=c;j>=w;j--)dp[j]=Math.max(dp[j],dp[j-w]+value[i])})
  return {maximum:dp[c]}
})
add('schedule',ops,'Interval scheduling','Choose the largest set of non-overlapping intervals. Touching endpoints are allowed. Indices start at zero.',{start:[0,1,3,4],end:[3,5,4,8]},({start,end})=>{
  pair(start,end);check(start.every((x,i)=>end[i]>x))
  let last=-Infinity;const selected=[]
  for(const i of start.map((_,i)=>i).sort((a,b)=>end[a]-end[b])){
    if(start[i]>=last){selected.push(i);last=end[i]}
  }
  return {count:selected.length,selected}
})
add('minimum',ops,'Bounded minimum','Minimize ax² + bx + c on a closed interval by comparing endpoints and any interior minimum.',{a:2,b:-8,c:5,low:0,high:6},({a,b,c,low,high})=>{
  series([a,b,c,low,high]);check(low<=high)
  const f=x=>(a*x+b)*x+c
  const x=a>0?Math.min(high,Math.max(low,-b/(2*a))):f(low)<=f(high)?low:high
  return {x,minimum:f(x)}
})
add('suite',audit,'Software regression','Compare supplied pass flags for the same named tests, in order. Only new failures count as regressions.',{tests:['parse','render'],before:[1,1],after:[1,0]},({tests,before,after})=>{
  series(before);series(after);check(Array.isArray(tests)&&tests.length===before.length&&before.length===after.length&&new Set(tests).size===tests.length&&tests.every(x=>typeof x==='string'&&x.trim())&&[...before,...after].every(x=>x===0||x===1))
  const failing_tests=tests.filter((_,i)=>before[i]&&!after[i])
  return {regression_found:!!failing_tests.length,verdict:failing_tests.length?'fail':'pass',failing_tests,summary:failing_tests.length+(failing_tests.length===1?' new failure across ':' new failures across ')+tests.length+' checks'}
})
export const catalog=items
const cache=new Map()
export function run(id,data){
  const item=items.find(p=>p.id===id)
  check(item&&data&&typeof data==='object'&&!Array.isArray(data)&&JSON.stringify(Object.keys(data).sort())===JSON.stringify(Object.keys(item.sample).sort()),'Check input fields.')
  const key=JSON.stringify([id,data],(_,v)=>{if(typeof v==='number')check(Number.isFinite(v));return v})
  check(key.length<=16384,'Input too large.')
  if(!cache.has(key)){
    const out=JSON.stringify(item.fn(data),(_,v)=>{if(typeof v==='number')check(Number.isFinite(v),'Numerical overflow.');return v})
    if(cache.size>=64)cache.delete(cache.keys().next().value)
    cache.set(key,out)
  }
  return JSON.parse(cache.get(key))
}
add('sensor',audit,'Sensor calibration','Compare a supplied reading with inclusive bounds. Use UTC ISO time and consistent units. Source authenticity is unchecked.',{sensor:'A7',metric:'temperature',unit:'C',observed_at:'2026-12-01T00:00:00Z',value:23,low:18,high:24},({sensor,metric,unit,observed_at,value,low,high})=>{
  series([value,low,high])
  check(low<=high&&[sensor,metric,unit,observed_at].every(s=>typeof s==='string'&&s.trim())&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(observed_at)&&Number.isFinite(Date.parse(observed_at))&&new Date(observed_at).toISOString()===observed_at.replace('Z','.000Z'),'Check metadata, bounds and UTC timestamp.')
  return {within_bounds:value>=low&&value<=high,answer:{sensor,metric,value,unit,observed_at}}
})
const example={source:'Example A',chain:1,block:18000000,hash:'0x'+'a'.repeat(64),address:'0x'+'1'.repeat(40),wei:'1234567890123456789',nonce:12}
add('chain',audit,'Block evidence','Compare two supplied Ethereum snapshots. Checks agreement only. Source independence and on-chain inclusion require external evidence.',{first:example,second:{...example,source:'Example B'}},({first:a,second:b})=>{
  check([a,b].every(v=>v&&typeof v.source==='string'&&v.source.trim()&&v.chain===1&&Number.isSafeInteger(v.block)&&v.block>=0&&Number.isSafeInteger(v.nonce)&&v.nonce>=0&&typeof v.hash==='string'&&/^0x[0-9a-f]{64}$/i.test(v.hash)&&typeof v.address==='string'&&/^0x[0-9a-f]{40}$/i.test(v.address)&&typeof v.wei==='string'&&/^(0|[1-9]\d{0,77})$/.test(v.wei)&&BigInt(v.wei)<2n**256n),'Invalid Ethereum snapshot.')
  check(a.source.trim().toLowerCase()!==b.source.trim().toLowerCase()&&['chain','block','hash','address','wei','nonce'].every(k=>String(a[k]).toLowerCase()===String(b[k]).toLowerCase()),'Use two different source labels with matching snapshots.')
  const w=BigInt(a.wei)
  return {balance_gwei:String(w/1000000000n)+'.'+String(w%1000000000n).padStart(9,'0'),address:a.address,block:a.block,chain:a.chain,tx_count:a.nonce}
})
