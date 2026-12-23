import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('chili/layout.ts'),t=await load('traversal.ts'),{exits,barrierLimit}=await load('barriers.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {houses}=await load('chili/build.ts'),{marketName}=await load('mercaderes/route.ts'),{chiliRoutes,chiliWalkers}=await load('chili/walkers.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const over=[[-60,-555.5],[-90,-555.4],[-175,-555],[-247,-555],[-300,-555.2],[-372,-555.4],[-395,-555.7],[-430,-556],[-449,-556]]
// Down one road of La Marina, under the newer arch, and back up under the old one.
const loop=[[-230,-555],[-247.5,-556],[-246,-575],[-246.5,-600],[-250,-620],[-272,-626],[-300,-626],[-328,-616.4],[-342,-606],[-351,-594.5],[-358.2,-579.4],[-365.9,-555.5],[-370,-537],[-378,-510.5],
  [-378,-492],[-388.3,-492],[-393.4,-532.1],[-394.4,-555.5],[-394,-570],[-391,-582],[-387.2,-592.2],[-378.7,-606],[-367.3,-618],[-341,-633.1],[-289.4,-646.4],[-262,-650],[-248,-649],[-250,-625]]
function walk(way,check=()=>{},speed=1/60){
  const w=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]})
  let i=1,y=w.feet.y
  for(let k=0;k<60*900&&i<way.length;k++){
    const dx=way[i][0]-w.feet.x,dz=way[i][1]-w.feet.z,d=Math.hypot(dx,dz)
    if(d<.6){i++;continue}
    w.step(speed,dx/d,dz/d)
    assert.ok(Math.abs(w.feet.y-y)<.14,`step of ${(w.feet.y-y).toFixed(2)} at ${w.feet.x} ${w.feet.z}`)
    y=w.feet.y;check(w)
  }
  assert.equal(i,way.length,`stopped at ${w.feet.x} ${w.feet.z}`)
  return w
}
test('the bridge can be crossed both ways, level',()=>{
  for(const way of [over,[...over].reverse()])walk(way,w=>{if(w.feet.x< -82)assert.ok(Math.abs(w.feet.y-m.road)<.14)})
})
test('down to La Marina, under both arches and back up, both ways',()=>{
  for(const way of [loop,[...loop].reverse()]){
    let low=9,under=0
    walk(way,w=>{low=Math.min(low,w.feet.y);if(m.overlap(w.feet.x,w.feet.z)&&m.below(w.feet.y))under++})
    assert.ok(low< m.road-12.5&&under>60,`${low} ${under}`)
  }
})
test('a bicycle keeps its level on and under the bridge',()=>{
  for(const [path,low] of [[over.slice(1),false],[loop.slice(6,14),true],[loop.slice(16,25),true]])for(const way of [path,[...path].reverse()]){
    const walker=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]}),{blocks}=walker,sample=t.groundSampler()
    let y=walker.feet.y
    const bike=createBicycle({ground:p=>sample({x:p.x,z:p.z,y}),blocks,start:{x:way[0][0],z:way[0][1],yaw:Math.atan2(way[0][0]-way[1][0],way[0][1]-way[1][1])}}),s=bike.state
    blocks.arrange(y)
    let i=1
    for(let k=0;k<60*400&&i<way.length;k++){
      const dx=way[i][0]-s.x,dz=way[i][1]-s.z,d=Math.hypot(dx,dz)
      if(d<2){i++;continue}
      const want=Math.atan2(-dx,-dz),turn=Math.atan2(Math.sin(want-s.yaw),Math.cos(want-s.yaw))
      bike.step(1/60,{drive:Math.abs(turn)<.7&&s.speed<5?1:.15,brake:s.speed>5.5?.4:0,steer:Math.max(-1,Math.min(1,-turn*2.4)),sprint:false})
      assert.ok(Math.abs(s.y-y)<.3,`jump of ${s.y-y} at ${s.x} ${s.z}`)
      y=s.y;blocks.arrange(y)
      if(!low)assert.ok(y>m.road-.2)
    }
    assert.equal(i,way.length,`stopped at ${s.x} ${s.z}`)
  }
})
test('nobody leaves the open ground, on either level',()=>{
  const start=[[-60,-555.5],[-389,-500]]
  for(const [sx,sz] of start){
    const w=t.createTraversal(bays,floor,{x:sx,z:sz}),blocks=w.blocks,sample=t.groundSampler()
    const lowStart=m.below(w.feet.y),step=.3,seen=new Set(),queue=[[sx,sz,w.feet.y]]
    const key=(x,z,l)=>`${Math.round(x/step)},${Math.round(z/step)},${l}`
    const sets={},arrange=low=>{if(!sets[low]){blocks.arrange(low?m.road-11:m.road);sets[low]=blocks.slice()}return sets[low]}
    const near={}
    const nearby=(low,x,z)=>{
      const k=low+','+Math.floor(x/8)+','+Math.floor(z/8)
      return near[k]??=arrange(low).filter(b=>Math.hypot(b.x-(Math.floor(x/8)+.5)*8,b.z-(Math.floor(z/8)+.5)*8)<Math.hypot(b.w,b.d)+7)
    }
    let count=0,levels=new Set()
    seen.add(key(sx,sz,lowStart))
    while(queue.length){
      const [x,z,y]=queue.pop();count++
      const low=m.below(y);levels.add(low)
      for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const u=x+i*step,v=z+j*step
        if(u>-60)continue
        // ENV_81. Bolívar and Zela go on from here, with a test of their own.
        if((u>-182&&u<-170&&v>-549.9)||(u>-249&&u<-237&&v>-437))continue
        // ENV_87. South of the old rail tests/env_87.test.mjs goes on.
        if(v>-440&&m.southEnd>-400)continue
        if(u>-83&&(v>-548||v<-563))continue
        if(barrierLimit({x,z},{x:u,z:v})<1)continue
        if(nearby(low,u,v).some(b=>{const a=u-b.x,c=v-b.z,p=b.c*a-b.s*c,q=b.s*a+b.c*c;return Math.hypot(Math.max(0,Math.abs(p)-b.w),Math.max(0,Math.abs(q)-b.d))<t.radius}))continue
        {
          const h=u<-82?m.chiliFloor(u,v,y):sample({x:u,z:v,y})
          assert.ok(h!==undefined,`out at ${u.toFixed(1)} ${v.toFixed(1)} from ${y.toFixed(1)}`)
          assert.ok(Math.abs(h-y)<.25,`fall of ${(h-y).toFixed(1)} at ${u.toFixed(1)} ${v.toFixed(1)}`)
          if(count%50===0)assert.equal(sample({x:u,z:v,y}),h)
          const k=key(u,v,m.below(h));if(!seen.has(k)){seen.add(k);queue.push([u,v,h])}
        }
      }
    }
    assert.ok(count>60000&&levels.size===2,`${count} ${levels.size}`)
  }
})
test('rails stand at the ends and the old one is gone',()=>{
  const ids=exits.map(e=>e.id)
  for(const c of m.closures)assert.equal(ids.includes(c.id),c.id!=='bolivar-south'&&c.id!=='villalba-zela',c.id)
  assert.ok(!ids.includes('puente-grau-west'))
})
test('names tell the bridge from the road under it',()=>{
  assert.equal(marketName(-394,-555.6),'Puente Grau')
  assert.equal(marketName(-394,-555.6,m.road-12),'Avenida La Marina')
  assert.equal(marketName(-200,-555),'Calle Puente Grau')
})
test('slopes stay gentle along the roads',()=>{
  // ENV_80. The road round the park has less room for the same climb.
  for(const [name,line] of Object.entries(m.lines))for(let i=1;i<line.length;i++){
    const [a,b,c]=line[i-1],[d,e,f]=line[i]
    assert.ok(Math.abs(f-c)/Math.hypot(d-a,e-b)<(name==='loop'?.09:.067),`${d} ${e}`)
  }
})
test('residents keep to the sidewalks and never go under the bridge',()=>{
  assert.ok(chiliWalkers.length>12)
  for(const [id,r] of Object.entries(chiliRoutes))for(const [x,z] of r.points){
    assert.ok(m.clearance(x,z)>.4,`${id} ${x} ${z} ${m.clearance(x,z)}`)
    assert.ok(m.onDeck(x,z)?m.deckFromRoad(x,z)>.18:m.avenueFromRoad(x,z)>.2&&!m.overlap(x,z),`${id} ${x} ${z}`)
  }
})
test('houses are dressed the same way each time',()=>{
  assert.ok(houses.length>25)
  assert.equal(new Set(houses.map(h=>h.id)).size,houses.length)
})
