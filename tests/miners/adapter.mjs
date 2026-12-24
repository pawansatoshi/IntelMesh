import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {adapter,allowed} from '../../miners/adapter.mjs'
import worker from '../../miners/worker.mjs'
const good='https://fuzzy-space-train-7x9w-8080.app.github.dev/runnable'
const post=(body='{"inputs":[]}',headers={})=>new Request('https://example.test/adapter/runnable',{method:'POST',body,headers})
const address=url=>new Response(JSON.stringify({url}))
// Plays both copies of the address file and the adapter server.
const net=(url,server,seen=[])=>async(target,init)=>{
  if(target.endsWith('/adapter-server.json'))return url instanceof Response?url.clone():address(url)
  seen.push([target,init]);return server(init)
}
const scores=(status=200,marked=true)=>new Response(' {"scores":["0x1"]}',{status,headers:marked?{'x-intelmesh-adapter':'1'}:{}})

test('only our own forwarded port is an address',()=>{
  assert.ok(allowed(good))
  for(const bad of [undefined,null,{},'http://a-8080.app.github.dev/runnable','https://evil.test/runnable','https://evil.test/#a-8080.app.github.dev/runnable','https://user@a-8080.app.github.dev/runnable',
    'https://a-8081.app.github.dev/runnable','https://a.b-8080.app.github.dev/runnable','https://a-8080.app.github.dev.evil.test/runnable',good+'?x=1',good+'\n'])assert.ok(!allowed(bad),String(bad))
})
test('passes a scored batch through unchanged and sends no caller header on',async()=>{
  const seen=[],r=await adapter(post('{"inputs":["a"]}',{Authorization:'Bearer x',Cookie:'a=b'}),{fetcher:net(good,()=>scores(),seen)})
  assert.equal(r.status,200);assert.equal(await r.text(),' {"scores":["0x1"]}')
  assert.equal(seen[0][0],good);assert.deepEqual(seen[0][1].headers,{'Content-Type':'application/json'});assert.equal(seen[0][1].redirect,'manual')
  assert.equal(await seen[0][1].body.text(),'{"inputs":["a"]}')
})
test('every failure is a 503, which Telegraph retries',async()=>{
  const cases={'no marker':net(good,()=>scores(200,false)),'login page':net(good,()=>new Response('',{status:302,headers:{Location:'https://github.com/login'}})),
    'port closed':net(good,()=>scores(404,false)),'relay refuses':net(good,()=>scores(400)),'unreachable':net(good,()=>{throw new TypeError('failed')}),
    'bad address':net('https://evil.test/runnable',()=>assert.fail('must not be called')),'no address':net(new Response('404',{status:404}),()=>assert.fail('must not be called')),
    'broken file':net(new Response('oops'),()=>assert.fail('must not be called')),'never answers':net(good,({signal})=>new Promise((_,no)=>signal.addEventListener('abort',()=>no(signal.reason))))}
  for(const [name,fetcher] of Object.entries(cases)){const r=await adapter(post(),{fetcher,wait:200});assert.equal(r.status,503,name);assert.ok(r.headers.get('Retry-After'))}
})
test('tells a running server that refuses a request from one that is off',async()=>{
  const text=async server=>(await (await adapter(post('{}'),{fetcher:net(good,server)})).json()).error
  assert.match(await text(()=>scores(400)),/is running but/);assert.match(await text(()=>scores(400,false)),/not running/)
})
test('uses the second copy of the address when the first is refused',async()=>{
  const r=await adapter(post(),{fetcher:async target=>target.includes('raw.')?new Response('',{status:429}):target.includes('jsdelivr')?address(good):scores()})
  assert.equal(r.status,200)
})
test('POST only, at most 1 MiB',async()=>{
  const none=()=>assert.fail('must not be called')
  assert.equal((await adapter(new Request('https://example.test/adapter/runnable'),{fetcher:none})).status,405)
  assert.equal((await adapter(post('x'.repeat((1<<20)+1)),{fetcher:none})).status,413)
})
test('a slow reply is streamed, not cut at the first wait',async()=>{
  const server=http.createServer((_,res)=>{res.writeHead(200,{'x-intelmesh-adapter':'1'});let n=0;const t=setInterval(()=>{res.write(' ');if(++n===5){clearInterval(t);res.end('{"scores":[]}')}},100)})
  await new Promise(done=>server.listen(0,done))
  try{
    const r=await adapter(post(),{wait:250,fetcher:net(good,init=>fetch(`http://127.0.0.1:${server.address().port}`,init))})
    assert.deepEqual(JSON.parse(await r.text()),{scores:[]})
  }finally{server.close()}
})
test('the Worker hands over this path only',async()=>{
  const env={ASSETS:{fetch:()=>new Response('file')}}
  assert.equal((await worker.fetch(new Request('https://example.test/adapter/runnable'),env)).status,405)
  assert.equal(await (await worker.fetch(new Request('https://example.test/adapter/other'),env)).text(),'file')
})
