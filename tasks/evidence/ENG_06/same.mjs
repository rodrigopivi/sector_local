// Runs the version before and this one side by side, with the same input, and compares every number exactly.
//   node tasks/evidence/ENG_06/same.mjs OLD [part=player|bicycle|people|streets]
// OLD is a folder with `git archive 2a399fc src tools/generative tasks/evidence/REF_01 tasks/evidence/REF_06/layout.json ...`, never this one.
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';import {createServer} from 'vite'
const [old,...f]=process.argv.slice(2),only=f.find(x=>x.startsWith('part='))?.slice(5),bays={Flores:15,Municipal:15,'San Agustín':15}
async function version(root){
  const s=await createServer({root,cacheDir:resolve('qa-output/ENG_06/cache'+(root===process.cwd()?'':'-old')),server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
  const load=p=>s.ssrLoadModule(p),v={traversal:await load('/src/traversal.ts'),bicycle:await load('/src/vehicles/bicycle.ts'),people:await load('/src/pedestrians.ts'),chili:await load('/src/chili/layout.ts'),bolivar:await load('/src/bolivar/layout.ts')}
  const cafe=(await load('/src/interiors/cafe.ts')).furnishedCafe(),shop=(await load('/src/interiors/shop.ts')).openShop()
  v.traversal.openThreshold(cafe.threshold,shop.threshold);v.doors=[cafe.threshold,shop.threshold];await s.close();return v
}
const versions=[await version(resolve(old)),await version(process.cwd())],[A,B]=versions
const both=run=>versions.map(run),counts={}
const seeded=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
let compared=0
function same(a,b,where){if(typeof a==='number'||typeof a!=='object'||!a||!b){compared++;if(!Object.is(a,b))assert.fail(`${where}: ${a} before, ${b} now`);return}
  const k=Object.keys(a);if(k.length!==Object.keys(b).length)assert.fail(where+': other fields');for(const x of k)if(typeof a[x]!=='function')same(a[x],b[x],where+'.'+x)}
const source=readFileSync('tasks/evidence/CORE_39/lap.mjs','utf8'),way=new Function('flags',source.slice(source.indexOf('const B='),source.indexOf('const b=await'))+';return way')(['bolivar','moral','agustin','cruz','bolognesi','marina'])
const routes=both(v=>v.people.crowdSimulation({west:true,market:true,talk:true}).routes)[0],starts=Object.values(routes).flatMap(r=>r.points.map(([x,z])=>[x,z,r.ground?.(x,z)??r.y]))
/** Blocks that come, go, move and turn in the middle of a run, the same in both. */
function change(lists,random,at){
  const n=random(),added=lists.map(l=>l.added??=[])
  if(n<.4){const yaw=random()*7,b={x:at.x+(random()-.5)*5,z:at.z+(random()-.5)*5,top:Infinity,c:Math.cos(yaw),s:Math.sin(yaw),w:.2+random()*(random()<.1?60:1),d:.2+random()};lists.forEach((l,i)=>{const own={...b};l.push(own);added[i].push(own)})}
  else if(added[0].length){const k=Math.floor(random()*added[0].length),yaw=random()*7,dx=random()-.5;lists.forEach((l,i)=>{const b=added[i][k]
    if(n<.7){const j=l.indexOf(b);if(j>=0)l.splice(j,1);added[i].splice(k,1)}else{b.x+=dx;b.c=Math.cos(yaw);b.s=Math.sin(yaw)}})}
}
const part=async(name,run)=>{if(only&&only!==name)return;compared=0;const note=await run();counts[name]={...note,compared};console.log(name,JSON.stringify(counts[name]))}

await part('player',()=>{
  let steps=0,blocked=0,metres=0
  const pair=(x,z,y)=>both(v=>v.traversal.createTraversal(bays,6.8,{x,z,y})),state=p=>[p.feet.x,p.feet.y,p.feet.z,p.pace,p.airborne,p.held]
  const step=(p,...a)=>{const from=[p[0].feet.x,p[0].feet.z];p.forEach(q=>q.step(...a));steps++;same(state(p[0]),state(p[1]),'player step '+steps+' at '+from);const d=Math.hypot(p[0].feet.x-from[0],p[0].feet.z-from[1]);metres+=d;if(d<1e-6)blocked++}
  // The whole lap on foot, there and back. A leg that ends at a wall is left after a while.
  for(const path of [way,[...way].reverse()]){
    const p=pair(path[0][0],path[0][1],path[0][2])
    for(const [x,z,y] of path.slice(1)){let t=0;while(Math.hypot(x-p[0].feet.x,z-p[0].feet.z)>.6&&t++<60*40){const dx=x-p[0].feet.x,dz=z-p[0].feet.z,d=Math.hypot(dx,dz);step(p,1/60,dx/d,dz/d,true)}
      p.forEach(q=>Object.assign(q.feet,{x,z,y}))}
  }
  // Into walls and corners from every point of every route, with jumps, slow frames and doors.
  const random=seeded(6)
  for(const [n,[x,z,y]] of starts.entries()){
    const p=pair(x,z,y),lists=p.map(q=>q.blocks);let yaw=0,sprint=false
    for(let i=0;i<150;i++){
      if(i%25===0){yaw=random()*7;sprint=random()<.5}
      if(n%3===0&&i%10===5)change(lists,random,p[0].feet)
      if(n%40===0&&i===60)both(v=>v.doors.forEach(d=>d.toggle()))
      if(n%40===0)both(v=>v.doors.forEach(d=>d.step(1/60,[])))
      step(p,random()<.1?.12:1/60,Math.sin(yaw),Math.cos(yaw),sprint,random()<.02)
    }
  }
  // Up both flights of each gallery and down again: the floors change the list.
  for(const g of A.traversal.collisionLayout(bays,6.8).galleries){
    const s=g.stair,down=g.world(s.x-s.lane,s.front+2.5),p=pair(down.x,down.z)
    const go=(u,v,seconds)=>{const q=g.world(u,v);for(let i=0;i<seconds*60;i++){const dx=q.x-p[0].feet.x,dz=q.z-p[0].feet.z,d=Math.hypot(dx,dz);if(d<.05)return;step(p,1/60,dx/d,dz/d)}}
    for(let k=0;k<3;k++){go(s.x-s.lane,s.back-1,12);go(s.x+s.lane,s.back-1,6);go(s.x+s.lane,s.front+1.4,12);go(s.x+s.lane,s.back-1,12);go(s.x-s.lane,s.back-1,6);go(s.x-s.lane,s.front+2.5,12)}
  }
  return {steps,metres:Math.round(metres),stoodStill:blocked,starts:starts.length}
})
await part('bicycle',()=>{
  let steps=0,metres=0,walls=0,beside=0,none=0
  const make=(x,z,yaw)=>both(v=>{const {blocks}=v.traversal.collisionLayout(bays,6.8);return {blocks,bike:v.bicycle.createBicycle({ground:v.traversal.groundSampler({bays,floor:6.8}),blocks,start:{x,z,yaw},walkways:false})}})
  const step=(p,dt,c)=>{p.forEach(q=>q.bike.step(dt,c));steps++;same(p[0].bike.state,p[1].bike.state,'bicycle step '+steps);metres+=Math.abs(p[0].bike.state.speed)*dt;if(p[0].bike.state.stopped==='wall')walls++}
  const off=p=>{const [a,b]=p.map(q=>q.bike.beside());same(a,b,'beside');a?beside++:none++;same(p[0].bike.beside(.7),p[1].bike.beside(.7),'beside .7')}
  for(const path of [way,[...way].reverse()]){
    const p=make(path[0][0],path[0][1],0)
    for(let k=1;k<path.length;k++){
      const [ax,az]=path[k-1],[x,z]=path[k];p.forEach(q=>q.bike.place(ax,az,Math.atan2(ax-x,az-z)));let t=0
      while(t++<60*25){const s=p[0].bike.state,dx=x-s.x,dz=z-s.z;if(Math.hypot(dx,dz)<2)break
        const turn=Math.atan2(-dx,-dz)-s.yaw,a=Math.atan2(Math.sin(turn),Math.cos(turn));step(p,1/60,{drive:1,brake:0,steer:Math.max(-1,Math.min(1,-a*2)),sprint:true});if(t%30===0)off(p);if(s.stopped&&t>120&&t%60===0)break}
      off(p)
    }
  }
  const random=seeded(16),p=make(0,35,0)
  for(const [n,[x,z]] of starts.entries()){
    p.forEach(q=>q.bike.place(x+(n%5-2)*.6,z+(n%3-1)*.8,n));same(p[0].bike.state,p[1].bike.state,'place');let c
    for(let i=0;i<120;i++){
      // Push along walls, back off, turn on the spot and get off beside them.
      if(i%30===0){c={drive:random()<.7?1:0,brake:random()<.3?1:0,steer:random()*2-1,sprint:random()<.4};off(p)}
      if(n%3===0&&i%10===5)change(p.map(q=>q.blocks),random,p[0].bike.state)
      step(p,random()<.1?.1:1/60,c)
    }
  }
  return {steps,metres:Math.round(metres),stepsAtAWall:walls,gotOff:beside,noRoom:none}
})
await part('people',()=>{
  let steps=0;const seconds=100
  for(const seed of [11,5]){
    const sims=both(v=>v.people.crowdSimulation({seed,west:true,market:true,talk:true})),random=seeded(seed);assert.equal(sims[0].blocks.length,sims[1].blocks.length)
    const look=s=>s.people.map(p=>[p.x,p.y,p.z,p.yaw,p.speed,p.head,p.gone,p.distance,p.side,!!p.talk])
    // The player follows somebody closely for a while and then somebody else, so that people step aside.
    for(let i=0;i<seconds*30;i++){
      const w=sims[0].people[(Math.floor(i/90)*37)%sims[0].people.length],a=i*.05,player=i%300<30?null:{x:w.x+Math.cos(a)*.5,y:w.y,z:w.z+Math.sin(a)*.5}
      if(i%20===10)change(sims.map(s=>s.blocks),random,w)
      if(i===seconds*24)sims.forEach(s=>s.evacuate())
      sims.forEach(s=>s.update(1/30,player,()=>false));steps++;if(i%5===0)same(look(sims[0]),look(sims[1]),'people step '+steps)
    }
  }
  return {steps,people:both(v=>v.people.crowdSimulation({west:true,market:true}).people.length)[0]}
})
await part('streets',()=>{
  const random=seeded(3),nets=versions.map(v=>v.bolivar),lines=Object.keys(A.chili.lines);let points=0
  for(const m of ['chili','bolivar'])for(const k of Object.keys(A[m]))if(typeof A[m][k]!=='function')same(A[m][k],B[m][k],m+'.'+k)
  const knots=lines.flatMap(l=>A.chili.lines[l]),fns=['fromRoad','clearance','behind','inside'].filter(k=>typeof nets[0][k]==='function')
  // All over the city, far outside, on the knots, on the lines between them and on the edges of the squares.
  for(let i=0;i<200000;i++){
    let x=random()*900-650,z=random()*1100-750
    if(i%4===1){const k=knots[i%knots.length];x=k[0];z=k[1]}
    if(i%4===2){const l=A.chili.lines[lines[i%lines.length]],k=Math.floor(random()*(l.length-1)),t=random()<.3?.5:random();x=l[k][0]+(l[k+1][0]-l[k][0])*t+(random()-.5)*(i%8<4?0:20);z=l[k][1]+(l[k+1][1]-l[k][1])*t}
    if(i%40===3){x*=50;z*=50}
    if(i%16===7){x=Math.round(x/8)*8;z=Math.round(z/8)*8}
    for(const l of lines)same(A.chili.near(l,x,z),B.chili.near(l,x,z),`near ${l} ${x} ${z}`)
    for(const k of fns)same(nets[0][k](x,z),nets[1][k](x,z),`${k} ${x} ${z}`)
    if(i%10===0)same(A.chili.land(x,z),B.chili.land(x,z),`land ${x} ${z}`)
    points++
  }
  return {points,functions:['near',...fns,'land']}
})
console.log('Same in every number.')
