// ENG_03. The WASM loader and the trial kernel of tools/engine/wasm, against a real server.
import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {Worker} from 'node:worker_threads'
import {WasmError,compile,start} from '../tools/engine/wasm/load.ts'
import {compiled,grid,lines,names,plain,scatter} from '../tools/engine/wasm/nearest.ts'
import {nearestSegments} from '../src/engine/spatial/nearest.ts'
const file=n=>readFileSync(new URL('../tools/engine/wasm/'+n,import.meta.url)),good=file('nearest.wasm'),simd=file('nearest-simd.wasm')
const wasm='application/wasm',files={'/good':[wasm,good],'/typed':['application/wasm; charset=utf-8',good],'/plain':['text/plain',good],'/none':[undefined,good],'/page':['text/html','<!doctype html><title>Game</title>'],
  '/cut':[wasm,good.subarray(0,700)],'/cutPlain':['text/plain',good.subarray(0,700)],'/noise':[wasm,Buffer.from('not a module')],'/empty':['text/plain','']}
let asked=0
const server=createServer((q,s)=>{
  asked++
  if(q.url==='/slow')return
  if(q.url==='/broken'){s.writeHead(200,{'content-type':wasm,'content-length':good.length});s.write(good.subarray(0,700));setTimeout(()=>s.destroy(),20);return}
  const f=files[q.url];if(!f){s.writeHead(404,{'content-type':wasm});s.end();return}
  s.writeHead(200,f[0]?{'content-type':f[0]}:{});s.end(f[1])
})
await new Promise(r=>server.listen(0,'127.0.0.1',r));after(()=>{server.close();server.closeAllConnections()})
const at=p=>`http://127.0.0.1:${server.address().port}${p}`,fault=(p,f,words)=>assert.rejects(p,e=>{assert.ok(e instanceof WasmError,String(e));assert.equal(e.fault,f,e.message);if(words)assert.match(e.message,words);return true})
const field=[-100,-100,100,100],seeded=scatter(400,field,9),walls=Array.from({length:200},(_,i)=>({a:{x:seeded[4*i],z:seeded[4*i+1]},b:{x:seeded[4*i+2],z:seeded[4*i+3]}}))
// Equal lines, so that the first one has to win, also when it is the second of a pair.
walls.push(walls[3],walls[4]);const L=lines(walls),G=grid(L,field)

test('a module loads with the right type, a wrong one or none',async()=>{for(const p of ['/good','/typed','/plain','/none'])assert.equal((await start(await compile(at(p)),names)).add(2,3),5,p)})
test('each fault has its name',async()=>{
  await fault(compile(at('/nothing')),'missing',/404/);await fault(compile(at('/page')),'missing',/web page/);await fault(compile('http://127.0.0.1:1/x'),'missing');await fault(compile(at('/broken')),'missing')
  for(const p of ['/cut','/cutPlain','/noise','/empty'])await fault(compile(at(p)),'malformed')
  const m=await compile(at('/good'));await fault(start(m,['scan','fly','swim']),'mismatch',/fly, swim/)
  // (import "a" "b" (func)), and a start function that traps.
  await fault(start(new WebAssembly.Module(Uint8Array.of(0,97,115,109,1,0,0,0,1,4,1,96,0,0,2,7,1,1,97,1,98,0,0)),[]),'mismatch')
  await fault(start(new WebAssembly.Module(Uint8Array.of(0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,8,1,0,10,5,1,3,0,0,11)),[]),'start')
})
test('without WebAssembly the caller hears it before anything is fetched',async()=>{
  const real=globalThis.WebAssembly,before=asked;globalThis.WebAssembly=undefined
  try{await fault(compile(at('/good')),'unsupported')}finally{globalThis.WebAssembly=real}
  assert.equal(asked,before)
})
test('a load can be given up, and the reason comes back',async()=>{
  const a=new AbortController(),p=compile(at('/slow'),{signal:a.signal});setTimeout(()=>a.abort(),20);await assert.rejects(p,{name:'AbortError'});await assert.rejects(compile(at('/good'),{signal:AbortSignal.abort()}),{name:'AbortError'})
})
test('all ways give the same answers to the last bit, and the first of equal lines',async()=>{
  const near=nearestSegments(walls,({a,b})=>({ax:a.x,az:a.z,bx:b.x,bz:b.z})),js=plain(L,G),kernels=[js,await compiled(new WebAssembly.Module(good),L,G),await compiled(new WebAssembly.Module(simd),L,G)]
  // On lines, on their ends and anywhere.
  const points=Float64Array.of(...walls.flatMap(({a,b})=>[a.x,a.z,(a.x+b.x)/2,(a.z+b.z)/2]),...scatter(5000,field,2)),want=js.ask('scan',points)
  for(const k of kernels)for(const way of ['scan','cells'])assert.deepEqual(k.ask(way,points),want)
  for(let p=0;p<points.length/2;p+=7)assert.ok(near(points[2*p],points[2*p+1]).includes(walls[want.which[p]]))
  // An odd and an even number of lines, one line and none.
  for(const n of [0,1,2,3]){const l=lines(walls.slice(0,n)),g=grid(l,field),a=plain(l,g).ask('scan',points);for(const m of [good,simd])assert.deepEqual((await compiled(new WebAssembly.Module(m),l,g)).ask('scan',points),a)}
})
test('memory grows, old views go stale, and the answers stay right',async()=>{
  const k=await compiled(new WebAssembly.Module(good),L,G),{memory}=k.exports,small=scatter(100,field),before=k.ask('scan',small),old=new Float64Array(memory.buffer),size=memory.buffer.byteLength
  k.ask('cells',scatter(50000,field));assert.ok(memory.buffer.byteLength>size);assert.equal(old.length,0,'a view of the old memory is empty');assert.deepEqual(k.ask('scan',small),before)
  // The module may take 64 MB at most.
  assert.throws(()=>k.ask('cells',new Float64Array(2*3e6)),RangeError);assert.deepEqual(k.ask('cells',small),before)
})
test('one compiled module starts in a thread, too, with a memory of its own',async t=>{
  const module=await compile(at('/good')),w=new Worker(`const {workerData:m,parentPort:p}=require('worker_threads');const e=new WebAssembly.Instance(m).exports;e.reserve(1e6);p.postMessage([e.add(20,22),e.memory.buffer.byteLength])`,{eval:true,workerData:module});t.after(()=>w.terminate())
  const [sum,bytes]=await new Promise((r,f)=>{w.once('message',r);w.once('error',f)}),own=await start(module,names);assert.equal(sum,42);assert.ok(own.memory.buffer.byteLength<bytes)
})
