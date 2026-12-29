import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}),load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('bolivar/layout.ts'),c=await load('chili/layout.ts'),t=await load('traversal.ts'),{exits,barrierLimit}=await load('barriers.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const plan=await load('marina/plan.ts'),arch=await load('puenteBolognesi/place.ts'),{marketName}=await load('mercaderes/route.ts'),{houses}=await load('bolivar/build.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const at=(way,skip=1)=>plan.ways[way].slice(skip)
const mid=(from,to)=>plan.east.filter(p=>p[1]>from&&p[1]<to).map(p=>[p[0],p[1]])
const x=z=>{const i=plan.east.findIndex(p=>p[1]>=z),[a,b]=[plan.east[i-1],plan.east[i]];return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])}
/** Down Ugarte and up Moral, down Moral and up San Agustín, and the whole valley floor under the bridge. */
const laps={
  'Ugarte and Moral':[[-243,-250],[-243,-311],...at('ugarte'),[x(-280),-280],...mid(-280,-215),[x(-206),-206],...at('moral').reverse().slice(1),[-243,-190.6],[-243,-250]],
  'Moral and San Agustín':[[-243,-130],[-243,-190.4],...at('moral'),[x(-195),-195],...mid(-195,-100),[x(-89),-89],...at('agustin').reverse().slice(1),[-243,-68.8],[-243,-130]],
  'under the bridge':[[x(-60),-60],...mid(-60,70),[x(82),82],[x(82)-1,80],...mid(-60,70).reverse(),[x(-60),-60]],
  'over the bridge':[[-268,53.6],[-330,53.3],[-390,53],[-470,54.8],[-490,54.6],[-520,52.7],[-545,51.2],[-545,50.2],[-520,51.7],[-490,53.6],[-470,54],[-390,52.4],[-268,53.2]],
}
for(const [name,lap] of Object.entries(laps))for(const [dir,way] of [['forward',lap],['back',[...lap].reverse()]]){
  test(`${name}, ${dir}, on foot without a step or a stop`,()=>{
    const w=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]})
    let i=1,y=w.feet.y
    for(let k=0;k<60*500&&i<way.length;k++){
      const dx=way[i][0]-w.feet.x,dz=way[i][1]-w.feet.z,d=Math.hypot(dx,dz)
      if(d<.6){i++;continue}
      w.step(1/60,dx/d,dz/d)
      assert.ok(Math.abs(w.feet.y-y)<.12,`step at ${w.feet.x} ${w.feet.z} ${y} ${w.feet.y}`)
      y=w.feet.y
    }
    assert.equal(i,way.length,`stopped at ${w.feet.x} ${w.feet.z} on the way to ${way[i]}`)
  })
  test(`${name}, ${dir}, by bicycle`,()=>{
    const walker=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]}),{blocks}=walker,sample=t.groundSampler()
    let y=walker.feet.y,i=1,far=0
    const bike=createBicycle({ground:p=>sample({x:p.x,z:p.z,y}),blocks,start:{x:way[0][0],z:way[0][1],yaw:Math.atan2(way[0][0]-way[1][0],way[0][1]-way[1][1])}}),s=bike.state
    blocks.arrange(y)
    for(let k=0;k<60*400&&i<way.length;k++){
      const dx=way[i][0]-s.x,dz=way[i][1]-s.z,d=Math.hypot(dx,dz)
      // The two ways of the bridge and of the avenue turn in the road.
      if(d<2.2){i++;continue}
      const want=Math.atan2(-dx,-dz),turn=Math.atan2(Math.sin(want-s.yaw),Math.cos(want-s.yaw))
      if(Math.abs(turn)>2.4){s.yaw=want;s.speed=0;far++}
      bike.step(1/60,{drive:Math.abs(turn)<.7&&s.speed<4?1:.1,brake:s.speed>4.5?.4:0,steer:Math.max(-1,Math.min(1,-turn*2.4)),sprint:false})
      y=s.y;blocks.arrange(y)
    }
    assert.ok(far<4,String(far))
    assert.equal(i,way.length,`stopped at ${s.x} ${s.z} on the way to ${way[i]}`)
  })
}
test('the climbs are as steep as reported, and the wheel still stops at stairs',()=>{
  // Height over length, without the metres at both ends that are level or bend into the slope.
  const steep=(way,level)=>{const line=plan.ways[way],end=q=>plan.wayLevel(way,q[0],q[1]);return (end(line[0])-end(line.at(-1)))/(line.slice(1).reduce((l,q,i)=>l+Math.hypot(q[0]-line[i][0],q[1]-line[i][1]),0)-level)}
  const [ugarte,moral,agustin,bolognesi]=[steep('ugarte',23.5),steep('moral',23.5),steep('agustin',38.5),steep('bolognesi',16)]
  assert.ok(ugarte>.15&&ugarte<.18&&moral>.11&&moral<.14&&agustin>.08&&agustin<.12&&bolognesi>.05&&bolognesi<.08,JSON.stringify([ugarte,moral,agustin,bolognesi]))
  const ride=ground=>{
    const b=createBicycle({ground,blocks:[],start:{x:0,z:0,yaw:0}})
    for(let k=0;k<60*16;k++)b.step(1/60,{drive:1,brake:0,steer:0,sprint:false})
    return b.state.z
  }
  const up=ride(p=>Math.max(0,-p.z-4)*.17);assert.ok(up<-14,String(up))
  assert.ok(ride(p=>Math.ceil(Math.max(0,-p.z-4)/.3)*.15)>-5)
  assert.ok(ride(p=>Math.ceil(Math.max(0,-p.z-4)/.39)*.17)>-5)
  // Low and deep steps are ridden (VEH_06).
  assert.ok(ride(p=>Math.ceil(Math.max(0,-p.z-4)/.6)*.1)<-14)
})
test('rails end the bridge and La Marina, and open every older one',()=>{
  const ids=exits.map(e=>e.id)
  for(const id of ['moral-marina','agustin-marina','bolognesi-puente'])assert.ok(!ids.includes(id),id)
  assert.ok(ids.includes('puente-pardo'))
  for(const [x0,z0,dx,dz,bound] of [[-540,50.6,-1,0,p=>p.x>plan.farRail-.5&&p.x<plan.farRail+3],[x(70),70,0,1,p=>p.z<plan.southEnd+.5&&p.z>plan.southEnd-6]]){
    const w=t.createTraversal(bays,floor,{x:x0,z:z0})
    for(let k=0;k<900;k++)w.step(1/60,dx,dz,true)
    assert.ok(bound(w.feet),`${w.feet.x} ${w.feet.z}`)
  }
})
test('nobody walks off the bridge or into its feet',()=>{
  for(let px=-545;px<-478;px+=4)for(const dz of [-1,1]){
    const w=t.createTraversal(bays,floor,{x:px,z:m.behind(px,52)<-2?52:54}),y=w.feet.y
    for(let k=0;k<240;k++)w.step(1/60,0,dz,true)
    assert.ok(Math.abs(w.feet.y-y)<.4&&m.behind(w.feet.x,w.feet.z)<.05,`${px} ${dz} ${w.feet.x} ${w.feet.z} ${w.feet.y}`)
  }
})
const {dataFloor}=await load('dataStreets/layout.ts')
test('nobody leaves the open ground on any of the three levels',()=>{
  const w=t.createTraversal(bays,floor,{x:-243,z:-311}),{blocks}=w,step=.3,tier=y=>c.belowArch(y)?2:c.below(y)?1:0,sets=[c.road,plan.bridgeLevel,-19.5].map(y=>{blocks.arrange(y);return blocks.slice()}),near={}
  const nearby=(l,px,pz)=>{const i=Math.floor(px/8),j=Math.floor(pz/8);return near[l+','+i+','+j]??=sets[l].filter(b=>Math.hypot(b.x-(i+.5)*8,b.z-(j+.5)*8)<Math.hypot(b.w,b.d)+7)}
  const key=(px,pz,l)=>`${Math.round(px/step)},${Math.round(pz/step)},${l}`,seen=new Set([key(-243,-311,0)]),queue=[[-243,-311,w.feet.y]],tiers=[0,0,0]
  while(queue.length){
    const [px,pz,y]=queue.pop(),l=tier(y);tiers[l]++
    for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const u=px+i*step,v=pz+j*step
      if(u>-240||v<-420)continue
      if(barrierLimit({x:px,z:pz},{x:u,z:v})<1)continue
      if(nearby(l,u,v).some(b=>{const a=u-b.x,e=v-b.z,p=b.c*a-b.s*e,q=b.s*a+b.c*e;return Math.hypot(Math.max(0,Math.abs(p)-b.w),Math.max(0,Math.abs(q)-b.d))<t.radius}))continue
      const h=c.chiliFloor(u,v,y)??m.bolivarFloor(u,v)??dataFloor(u,v)
      assert.ok(h!==undefined,`out at ${u.toFixed(1)} ${v.toFixed(1)} from ${y.toFixed(1)}`)
      // ENV_88. Stepped sidewalks stand up to half a metre over the road.
      assert.ok(Math.abs(h-y)<(plan.nearest(u,v,['ugarte','moral','agustin']).d<6?.6:.25),`fall of ${(h-y).toFixed(2)} at ${u.toFixed(1)} ${v.toFixed(1)}`)
      const k=key(u,v,tier(h));if(!seen.has(k)){seen.add(k);queue.push([u,v,h])}
    }
  }
  assert.ok(tiers.every(n=>n>15000),String(tiers))
})
test('the sizes of the bridge in the game are those of its survey',()=>{
  const facts=JSON.parse(readFileSync('src/puenteBolognesi/facts.json','utf8')),all=JSON.parse(readFileSync('src/puenteBolognesi/bridge.json','utf8'))
  for(const [k,v] of Object.entries(facts))assert.deepEqual(v,all[k]??all.facts?.[k],k)
})
test('no gap in the walls of the slopes, no house on La Marina, and every end of a street has a name',()=>{
  const steep=m.walls.filter(w=>/-marina$|bolognesi-3|^puente$/.test(w.street))
  assert.ok(steep.length>20)
  for(const w of steep){const X=(w.a.x+w.b.x)/2,Z=(w.a.z+w.b.z)/2;assert.ok(m.inside(X+w.nx*.3,Z+w.nz*.3)&&!m.inside(X-w.nx*.3,Z-w.nz*.3),`${w.street} ${X} ${Z}`)}
  for(const {street,wall} of houses)if(/-marina$/.test(street))for(const u of [-.5,.5])for(const d of [0,7.5]){
    const X=wall.x-wall.nx*d+wall.nz*u*wall.width,Z=wall.z-wall.nz*d-wall.nx*u*wall.width,q=c.near('east',X,Z)
    assert.ok(q.side<0||q.d>c.widths.park-.35,`${street} ${X} ${Z} ${q.d}`)
  }
  for(const [px,pz,name] of [[-300,-308,'Calle Ugarte'],[-300,-191.4,'Calle Moral'],[-330,-70.3,'Calle San Agustín'],[-400,53,'Calle Puente Bolognesi'],[-520,52,'Puente Bolognesi']])assert.equal(marketName(px,pz),name)
})
test('the scenery beside the avenue stays small enough for a phone',async()=>{
  let triangles=0,bytes=0
  ;(await load('marina/build.ts')).marinaSouth().traverse(o=>{if(o.isMesh){const g=o.geometry;triangles+=g.index.count/3;for(const q of [g.index,...Object.values(g.attributes)])bytes+=q.array.byteLength}})
  assert.ok(triangles<95000&&bytes<5.5e6,`${triangles} ${bytes}`)
})
void arch
