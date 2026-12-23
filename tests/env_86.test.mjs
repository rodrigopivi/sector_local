import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const options={server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}
const vite=await createServer(options),load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('bolivar/layout.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {marketName}=await load('mercaderes/route.ts'),{bolivarRoutes}=await load('bolivar/walkers.ts'),{bolivarPaving,houses}=await load('bolivar/build.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const lap=[[-20,52],[-62,52.5],[-80,54],[-110,54],[-150,53.6],[-200,53.6],[-268,53.6],[-273,46],[-270.7,16],[-268,1],[-257,-34],[-247.5,-64],[-238,-68.4],[-205,-68],[-184.5,-66.5],[-180.8,-60],[-180.6,-30],[-179.6,2],[-179.7,30],[-179.5,46],[-178.8,51.5],[-172,54],[-110,54],[-62,52.5],[-20,52]]
test('the plaza, Bolognesi, Cruz Verde, San Agustín and Sucre close a loop, both ways on foot',()=>{
  for(const way of [lap,[...lap].reverse()]){
    const w=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]})
    let i=1,y=w.feet.y
    for(let k=0;k<60*400&&i<way.length;k++){
      const dx=way[i][0]-w.feet.x,dz=way[i][1]-w.feet.z,d=Math.hypot(dx,dz)
      if(d<.6){i++;continue}
      w.step(1/60,dx/d,dz/d)
      assert.ok(Math.abs(w.feet.y-y)<.12,`step at ${w.feet.x} ${w.feet.z}`)
      y=w.feet.y
    }
    assert.equal(i,way.length,`stopped at ${w.feet.x} ${w.feet.z}`)
  }
})
test('a bicycle rides the loop both ways',()=>{
  for(const way of [lap,[...lap].reverse()]){
    const walker=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]}),{blocks}=walker,sample=t.groundSampler()
    let y=walker.feet.y,i=1
    const bike=createBicycle({ground:p=>sample({x:p.x,z:p.z,y}),blocks,start:{x:way[0][0],z:way[0][1],yaw:Math.atan2(way[0][0]-way[1][0],way[0][1]-way[1][1])}}),s=bike.state
    blocks.arrange(y)
    for(let k=0;k<60*300&&i<way.length;k++){
      const dx=way[i][0]-s.x,dz=way[i][1]-s.z,d=Math.hypot(dx,dz)
      if(d<2){i++;continue}
      const want=Math.atan2(-dx,-dz),turn=Math.atan2(Math.sin(want-s.yaw),Math.cos(want-s.yaw))
      bike.step(1/60,{drive:Math.abs(turn)<.7&&s.speed<4?1:.1,brake:s.speed>4.5?.4:0,steer:Math.max(-1,Math.min(1,-turn*2.4)),sprint:false})
      y=s.y;blocks.arrange(y)
    }
    assert.equal(i,way.length,`stopped at ${s.x} ${s.z}`)
  }
})
test('both sidewalks lead from the plaza to Cruz Verde, and rails close the streets that go on',()=>{
  const ids=exits.map(e=>e.id)
  for(const id of ['cruz-verde-palacio','sucre-palacio','bolognesi-puente'])assert.ok(ids.includes(id))
  assert.ok(!ids.includes('cruz-verde-bolognesi')&&!ids.includes('sucre-bolognesi')&&!exits.some(e=>e.axis==='x'&&e.at===-64))
  for(const path of [[[-58,58.9],[-80,59.3],[-114,59],[-150,57.6],[-171,57.4],[-184,57],[-250,56.8]],[[-68,45],[-76,49.8],[-100,51.4],[-150,51],[-174,51.2],[-184,50.2],[-205,50.5],[-266,50.4]]]){
    const w=t.createTraversal(bays,floor,{x:path[0][0],z:path[0][1]})
    for(const [x,z] of path){let k=0;for(;k<2400;k++){const dx=x-w.feet.x,dz=z-w.feet.z,d=Math.hypot(dx,dz);if(d<.5)break;w.step(1/60,dx/d,dz/d)}assert.ok(k<2400,`${w.feet.x} ${w.feet.z}`)}
  }
  for(const [x,z,dx,dz,at] of [[-178,56,0,1,65],[-275,58,0,1,65],[-280,53.5,-1,0,-287],[-51,55,0,1,64]]){
    const w=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<600;k++)w.step(1/60,dx,dz,true)
    const p=dz?w.feet.z:w.feet.x
    assert.ok(Math.abs(p-at)<3&&(dz?p<at:p>at),String(p))
  }
})
test('the short return behind the church stops a walker',()=>{
  const w=t.createTraversal(bays,floor,{x:-175.4,z:-4})
  for(let k=0;k<300;k++)w.step(1/60,0,1,true)
  assert.ok(w.feet.z<-2||w.feet.x<-175.9,`${w.feet.x} ${w.feet.z}`)
  assert.notEqual(t.groundSampler()(w.feet),undefined)
})
test('Bolognesi falls from the plaza without a step',()=>{
  const g=t.groundSampler()
  let y=g({x:-60,z:54})
  for(let x=-60;x>-286;x-=.25){const q=g({x,z:53.6+Math.max(0,Math.min(1,(x+140)/60))*.7});assert.ok(q!==undefined&&Math.abs(q-y)<.03,`${x} ${y} ${q}`);y=q}
  assert.ok(y<-.55)
})
test('no gap in the walls, and every front faces open ground',()=>{
  for(const w of m.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    if(z<-549)continue
    assert.ok(m.inside(x+w.nx*.3,z+w.nz*.3)&&!m.inside(x-w.nx*.3,z-w.nz*.3),`${w.street} ${w.side} ${x} ${z}`)
  }
  // Points just past every edge of the open ground stand in a wall or behind an open end.
  for(let x=-286;x<-67;x+=.5)for(let z=-2;z<64;z+=.5){
    if(m.inside(x,z)||![[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([i,j])=>m.inside(x+i,z+j)))continue
    if(z<-1.9)continue
    const near=Math.min(...m.walls.map(({a,b,length})=>{const dx=b.x-a.x,dz=b.z-a.z,u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length**2));return Math.hypot(x-a.x-u*dx,z-a.z-u*dz)}))
    assert.ok(near<.56,`${x} ${z}`)
  }
})
test('names, residents and size',()=>{
  for(const x of [-70,-120,-230,-280])assert.equal(marketName(x,54),'Calle Puente Bolognesi')
  assert.equal(marketName(-179.7,20),'Calle Sucre');assert.equal(marketName(-274,62),'Calle Cruz Verde')
  for(const [id,r] of Object.entries(bolivarRoutes))for(const [x,z] of r.points)assert.ok(m.fromRoad(x,z)>.3&&m.clearance(x,z)>.45,`${id} ${x} ${z}`)
  assert.ok(houses.filter(h=>h.street.startsWith('bolognesi')).length>30)
  const p=bolivarPaving()
  assert.ok((p.walks.index.count+p.road.index.count)/3<90000)
})
test('?bolognesi=off brings the rail at the plaza back',async()=>{
  globalThis.location={search:'?play&bolognesi=off'}
  const server=await createServer(options)
  try{
    const list=(await server.ssrLoadModule('/src/barriers.ts')).exits
    assert.ok(list.some(e=>e.axis==='x'&&e.at===-64)&&list.some(e=>e.id==='cruz-verde-bolognesi')&&!list.some(e=>e.id==='bolognesi-puente'))
    assert.equal((await server.ssrLoadModule('/src/mercaderes/route.ts')).marketName(-120,54),undefined)
  }finally{delete globalThis.location;await server.close()}
})
