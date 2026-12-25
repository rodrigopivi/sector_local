// The crowd before and now side by side, with the same input. Every number of every person is compared exactly, in every step.
//   node tasks/evidence/CORE_45/same.mjs OLD [minutes=5]      OLD is a folder with `git archive a155cd4 src ...`, as in ENG_06.
import assert from 'node:assert/strict';import {resolve} from 'node:path';import {createServer} from 'vite'
const [old,...f]=process.argv.slice(2),minutes=+(f.find(x=>x.startsWith('minutes='))?.slice(8)??5)
async function version(root){const s=await createServer({root,cacheDir:resolve('qa-output/CORE_45/cache'+(root===process.cwd()?'':'-old')),server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'});const m=await s.ssrLoadModule('/src/pedestrians.ts');await s.close();return m}
const versions=[await version(resolve(old)),await version(process.cwd())],seeded=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const fields=['x','y','z','yaw','speed','travel','distance','dir','side','wait','blocked','pause','gap','phase','head','headTarget','headTimer','leaving','gone','leave','stand','sitting','seat','stall','route','curb','roll','role'],total={}
let compared=0
function same(a,b,where){compared++;if(!Object.is(a,b))assert.fail(`${where}: ${a} before, ${b} now`)}
for(const [name,{seed=11,dt,guests=0,near=true,still=false}] of Object.entries({
  '60 a second, a player close to somebody':{dt:()=>1/60},'30 a second, four visitors in the crowd':{seed:5,dt:()=>1/30,guests:4},
  'uneven frames up to 0.1 s, eight visitors':{seed:23,dt:r=>r()<.1?.1:.008+r()*.03,guests:8},'nobody near':{seed:7,dt:()=>1/30,near:false},'the tour that comes to rest':{dt:()=>1/30,near:false,still:true}})){
  const sims=versions.map(v=>v.crowdSimulation({seed,west:true,market:true,talk:true})),[A,B]=sims,random=seeded(seed),n=A.people.length;let t=0,steps=0,talks=0,rests=0,waits=0,asides=0,gone=0,taken=[]
  const visitors=Array.from({length:guests},(_,k)=>sims.map(s=>{const g={x:0,z:0,yaw:0,speed:1.2,role:'walk',gone:false};s.guests.push(g);return g}))
  while(t<minutes*60){
    const h=dt(random),i=steps++;t+=h
    // Visitors and the player walk close round somebody, and change to another one, also far away, all at once.
    visitors.forEach((pair,k)=>{const w=A.people[(Math.floor(t/7)*31+k*53)%n],a=t*(1+k*.2),x=w.x+Math.cos(a)*(.6+k*.2),z=w.z+Math.sin(a)*(.6+k*.2);for(const g of pair)Object.assign(g,{x,z,yaw:a,gone:k===3&&t%20<5})})
    const w=A.people[(Math.floor(t/3)*37)%n],a=t*1.5,player=near&&t%10>1?{x:w.x+Math.cos(a)*.5,y:w.y,z:w.z+Math.sin(a)*.5}:null
    if(i%400===0)A.crossings.list.forEach((c,k)=>{const on=random()<.4;sims.forEach(s=>s.crossings.hold(c.id,on))})
    if(i%900===0){const id='street.'+Math.floor(random()*6);const got=sims.map(s=>s.places.reserve(id,'visitor'));same(!!got[0],!!got[1],'seat '+id);if(got[0])taken.push(got)}
    if(i%900===600)taken.splice(0).forEach(g=>g.forEach(r=>r.release()))
    if(!still&&Math.abs(t-minutes*40)<h/2)sims.forEach(s=>s.evacuate())
    if(!still&&Math.abs(t-minutes*50)<h/2)sims.forEach(s=>s.restore())
    const stands=still&&t%60>20;sims.forEach(s=>s.update(h,player,i%2?undefined:()=>false,stands))
    for(let k=0;k<n;k++){const p=A.people[k],q=B.people[k];for(const x of fields)same(p[x],q[x],`${name}, step ${i}, ${p.id} ${x}`);if(p.talk)talks++;if(p.rest)rests++;if(p.wait>0)waits++;if(p.blocked>0)asides++;if(p.gone)gone++}
    for(const c of A.crossings.list){const p=A.crossings.state(c.id),q=B.crossings.state(c.id);for(const x in p)same(p[x],q[x],'crossing '+c.id+' '+x)}
    if(i%30===0)for(const id of A.places.list?.map?.(p=>p.id)??Array.from({length:30},(_,k)=>'street.'+k)){let u,v;try{u=A.places.holder(id);v=B.places.holder(id)}catch{continue}same(u,v,'seat '+id)}
  }
  total[name]={steps,people:n,talking:talks,onBench:rests,waiting:waits,heldUp:asides,gone};console.log(name,JSON.stringify(total[name]))
}
console.log('numbers compared',compared);process.exit()
