// What the scripts of this folder run in the browser. Never part of the game.
import {jobQueue,workerPort} from '../../../src/engine/jobs/queue.ts'
import {nearestSegments} from '../../../src/engine/spatial/nearest.ts'
import {walls as bolivar} from '../../../src/bolivar/layout.ts'
import {walls as jerusalen} from '../../../src/jerusalen/layout.ts'
import {walls as grau} from '../../../src/grau/layout.ts'
import {walls as moran} from '../../../src/moran/layout.ts'
import {compile,start,WasmError} from './load.ts'
import {compiled,grid,lines,names,plain,scatter,type Answer,type Exports,type Kernel,type Way} from './nearest.ts'
import simple from './nearest.wasm?url'
import vector from './nearest-simd.wasm?url'

type Jobs={nothing:{input:null,output:number},prepare:{input:object,output:number},ask:{input:{kind:string,way:Way,points:Float64Array},output:Answer},compile:{input:{url:string},output:number},got:{input:{module:WebAssembly.Module},output:number}}
const queue=()=>jobQueue<Jobs>({open:()=>workerPort(new Worker(new URL('./bench.worker.ts',import.meta.url),{type:'module'}))})
const walls=[...bolivar,...jerusalen,...grau,...moran].map(({a,b})=>({a:{x:a.x,z:a.z},b:{x:b.x,z:b.z}}))
const xs=walls.flatMap(w=>[w.a.x,w.b.x]),zs=walls.flatMap(w=>[w.a.z,w.b.z]),field=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)] as const
const now=()=>performance.now()
/** The search of ENG_06 as the game has it, on objects. */
function asInGame():Kernel {
  const near=nearestSegments(walls.map(({a,b},i)=>{ const dx=b.x-a.x,dz=b.z-a.z;return {i,ax:a.x,az:a.z,dx,dz,k:1/(dx*dx+dz*dz)} }),p=>({ax:p.ax,az:p.az,bx:p.ax+p.dx,bz:p.az+p.dz}))
  return {ask(_,points) {
    const m=points.length/2,far=new Float64Array(m),which=new Int32Array(m)
    for (let p=0;p<m;p++) {
      const x=points[2*p]!,z=points[2*p+1]!
      let best=Infinity,won=-1
      for (const {i,ax,az,dx,dz,k} of near(x,z)) { const px=x-ax,pz=z-az,t=Math.max(0,Math.min(1,(px*dx+pz*dz)*k)),ex=px-t*dx,ez=pz-t*dz,e=ex*ex+ez*ez;if (e<best) { best=e;won=i } }
      far[p]=best;which[p]=won
    }
    return {far,which}
  }}
}
const same=(a:Answer,b:Answer)=>a.which.every((v,i)=>v===b.which[i])&&a.far.every((v,i)=>Object.is(v,b.far[i]))

/** Same questions in all places, in turns. Milliseconds for one batch. */
async function places(sizes:readonly number[],rounds:number) {
  const l=lines(walls),c=grid(l,field),[a,b]=await Promise.all([compile(simple),compile(vector)]),q=queue()
  await q.run('prepare',{module:b,lines:l,cells:c})
  const js=plain(l,c),scalar=await compiled(a,l,c),simd=await compiled(b,l,c),game=asInGame()
  const here:Record<string,[Kernel,Way]>={'js scan':[js,'scan'],'wasm scan':[scalar,'scan'],'wasm simd scan':[simd,'scan'],'js cells':[js,'cells'],'game cells':[game,'cells'],'wasm cells':[simd,'cells']}
  const there:Record<string,[string,Way]>={'worker js scan':['js','scan'],'worker wasm simd scan':['wasm','scan'],'worker js cells':['js','cells'],'worker wasm cells':['wasm','cells']}
  const result:Record<string,Record<string,{ms:number[],page?:number[]}>>={};let equal=true
  // Every batch has new points. The processor learns the answers of a short list that comes back, which flatters code with many branches.
  const many=1<<18,pool=scatter(many,field,4)
  for (const m of sizes) {
    let at=0
    const next=()=>{ if (at+m>many) at=0;return pool.subarray(2*at,2*(at+=m)) },points=next(),want=js.ask('scan',points),row:typeof result[string]=result[m]={}
    // A round of one place takes about 4 ms or one batch. Enough rounds before counting, so that the fast code is ready.
    const times:Record<string,number>={}
    for (let r=-6;r<rounds;r++) {
      const all=[...Object.keys(here),...Object.keys(there)];if (r%2) all.reverse()
      for (const name of all) {
        const h=here[name],n=times[name]??=1;let ms=0,page=0
        if (h) { const [k,way]=h;const t=now();for (let i=0;i<n;i++) k.ask(way,next());ms=(now()-t)/n;if (r<0) equal&&=same(k.ask(way,points),want) }
        else {
          const [kind,way]=there[name]!,t=now()
          for (let i=0;i<Math.min(n,20);i++) { const own=(r<0?points:next()).slice(),s=now();const p=q.run('ask',{kind,way,points:own},{transfer:[own.buffer]});page+=now()-s;const got=await p;if (r<0) equal&&=same(got,want) }
          ms=(now()-t)/Math.min(n,20);page/=Math.min(n,20)
        }
        if (r<0) times[name]=Math.max(1,Math.min(20000,Math.ceil(4/Math.max(ms,2e-4))))
        else { const o=row[name]??={ms:[],...h?{}:{page:[]}};o.ms.push(ms);o.page?.push(page) }
      }
    }
  }
  q.dispose()
  return {walls:walls.length,perSquare:c.list.length/(c.first.length-1),squares:c.first.length-1,equal,result}
}
/** One call that does almost nothing, in nanoseconds. A sum keeps the loop alive. */
async function calls() {
  const w=await start<Exports>(await compile(simple),names),n=2e7,js=new Function('a','b','return a+b|0') as (a:number,b:number)=>number,out={js:[] as number[],wasm:[] as number[],view:[] as number[]};let sum=0
  for (let r=0;r<12;r++) {
    let t=now();for (let i=0;i<n;i++) sum=js(sum,i);out.js.push((now()-t)/n*1e6)
    t=now();for (let i=0;i<n;i++) sum=w.add(sum,i);out.wasm.push((now()-t)/n*1e6)
    t=now();for (let i=0;i<1e6;i++) sum+=new Float64Array(w.memory.buffer,1024,8).length;out.view.push((now()-t))
  }
  return {out,sum}
}
/** The first use in a new browser, step by step. */
async function first() {
  const l=lines(walls),c=grid(l,field),points=scatter(271,field),t0=now(),module=await compile(vector),t1=now(),k=await compiled(module,l,c),t2=now();k.ask('scan',points)
  const t3=now();k.ask('scan',points);const t4=now(),q=queue();await q.run('nothing',null);const t5=now();await q.run('prepare',{module,lines:l,cells:c});const t6=now()
  const js=plain(l,c),t7=now();js.ask('scan',points);const t8=now();q.dispose()
  return {fetchAndCompile:t1-t0,start:t2-t1,firstCall:t3-t2,secondCall:t4-t3,worker:t5-t4,startInWorker:t6-t5,firstCallJs:t8-t7}
}
/** Any module: how long until it is compiled, here, in a worker, and by handing it over. */
async function load(url:string) {
  const t0=now(),module=await compile(url),t1=now(),q=queue();await q.run('nothing',null)
  const t2=now();await q.run('got',{module});const t3=now(),there=await q.run('compile',{url:url+'?again'});q.dispose()
  return {compile:t1-t0,hand:t3-t2,compileInWorker:there}
}
/** Bytes after a collection, where the browser tells them. */
async function memory() {
  const ask=async()=>(await (performance as unknown as {measureUserAgentSpecificMemory():Promise<{bytes:number}>}).measureUserAgentSpecificMemory()).bytes
  const l=lines(walls),c=grid(l,field),module=await compile(vector),before=await ask(),q=queue();await q.run('nothing',null);const worker=await ask()
  await q.run('prepare',{module,lines:l,cells:c});const prepared=await ask();q.dispose();await new Promise(r=>setTimeout(r,500));return {worker:worker-before,kernelInWorker:prepared-worker,afterEnd:await ask()-before}
}
const fault=async(url:string)=>{ const t=now();try { await compile(url);return ['loads',now()-t] } catch (e) { return [e instanceof WasmError?e.fault:String(e),now()-t,(e as Error).message] } }
Object.assign(window,{__wasm:{places,calls,first,load,memory,fault,compile,files:{simple,vector}}})
