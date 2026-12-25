// Time and memory in Node: one player, then many crates.   node tasks/evidence/ENG_05/load.mjs OUT
import {writeFileSync,mkdirSync} from 'node:fs'
const memories={},instantiate=WebAssembly.instantiate;let who='';WebAssembly.instantiate=async(...a)=>{const r=await instantiate(...a),e=(r.instance??r).exports,m=Object.values(e).find(x=>x instanceof WebAssembly.Memory);if(m&&who)memories[who]=m;return r}
const {lanes,walls,size}=await import('./scene.mjs'),{game,ours}=await import('./ours.mjs'),RA=await import('./rapier.mjs'),JO=await import('./jolt.mjs'),{sum}=await import('../../../tools/engine/wasm/open.mjs')
const out=process.argv[2];mkdirSync(out,{recursive:true});const G=await game(),now=()=>performance.now(),result={start:{},player:{},crates:{},memory:{}},used=()=>JO.J.JoltInterface.prototype.sGetTotalMemory()-JO.J.JoltInterface.prototype.sGetFreeMemory()
who='rapier';let t=now();await RA.start();result.start.rapier=now()-t;who='jolt';t=now();await JO.start();result.start.jolt=now()-t;who='';for(const k in memories)result.memory[k+' empty']=memories[k].buffer.byteLength
const make={ours:()=>ours(G),rapier:()=>RA.rapier(),jolt:()=>JO.jolt()},names=Object.keys(make),turn=(k,l)=>l.map((_,i)=>l[(i+k)%l.length])
function player(n){ // laps over every lane, 6 s each; the time of ten frames together, as one frame is too short to measure
  const t0=now(),w=make[n](),built=now()-t0,times=[]
  for(const l of ['kerb 0.15','stairs','wall, 30 deg','inside corner','gap 0.70','thin post']){const m=w.walker(lanes[l].x,0);for(let i=0;i<36;i++){const a=now();for(let k=0;k<10;k++){m.move(1/60,0,1,'walk');w.step(1/60)}times.push((now()-a)/10)}}
  w.free();return {built,times}
}
function crates(n,count,falling=180){
  const w=make[n](),ids=[],l=lanes.field;for(let k=0;k<count;k++)ids.push(w.prop({w:.25,h:.25,d:.25},{x:l.x+(k%6)*.55+(k%3)*.04,y:.6+Math.floor(k/36)*.6,z:20+(Math.floor(k/6)%6)*.55},undefined,{mass:12}))
  const fall=[],lie=[];for(let i=0;i<falling;i++){const a=now();w.step(1/60);fall.push(now()-a)}for(let i=0;i<900;i++)w.step(1/60);for(let i=0;i<60;i++){const a=now();w.step(1/60);lie.push(now()-a)}
  if(n==='jolt')result.memory['jolt in use with '+count]=used();const a=now();let s=0;for(const i of ids)s+=w.at(i).y;const read=now()-a;w.free();return {fall,lie,read}
}
for(const extra of [0,2000]){for(let i=0;i<extra;i++)walls.push({x:(i*37.7)%size,z:60+(i*13.3)%80,w:.2+(i%5)*.5,d:.2,yaw:i,top:3})
  const all=Object.fromEntries(names.map(n=>[n,{built:[],times:[]}]));for(const n of names)player(n)
  for(let r=0;r<6;r++)for(const n of turn(r,names)){const p=player(n);all[n].built.push(p.built);all[n].times.push(...p.times)}
  result.player[extra+' more walls']=Object.fromEntries(names.map(n=>[n,{built:sum(all[n].built),frame:sum(all[n].times)}]));walls.length-=extra}
for(const count of [10,100,500,1000]){const all=Object.fromEntries(names.map(n=>[n,{fall:[],lie:[],read:[]}]));for(const n of names)crates(n,Math.min(count,100),60)
  for(let r=0;r<3;r++)for(const n of turn(r,names)){const c=crates(n,count);all[n].fall.push(...c.fall);all[n].lie.push(...c.lie);all[n].read.push(c.read)}
  result.crates[count]=Object.fromEntries(names.map(n=>[n,{fall:sum(all[n].fall),lie:sum(all[n].lie).median,read:sum(all[n].read).median}]));if(count===100||count===1000){for(const k in memories)result.memory[k+' after '+count]=memories[k].buffer.byteLength}}
writeFileSync(out+'/load.json',JSON.stringify(result,(k,v)=>typeof v==='number'?+v.toFixed(5):v,1))
const f=s=>['median','p95','p99','worst'].map(k=>s[k].toFixed(4)).join(' ');for(const e in result.player)for(const n of names)console.log(e,n,'built',result.player[e][n].built.median.toFixed(2),'frame',f(result.player[e][n].frame));for(const c in result.crates)for(const n of names)console.log(c,n,f(result.crates[c][n].fall),'lie',result.crates[c][n].lie.toFixed(4),'read',result.crates[c][n].read.toFixed(3));console.log(result.start,result.memory)
await G.close();process.exit()
