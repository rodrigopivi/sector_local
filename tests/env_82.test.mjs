import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const options={server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}
const vite=await createServer(options),load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('bolivar/layout.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {marketName}=await load('mercaderes/route.ts'),{bolivarRoutes}=await load('bolivar/walkers.ts'),{bolivarPaving,houses}=await load('bolivar/build.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const lap=[[-58,-300],[-60,-288.4],[-110,-288.6],[-170,-289.3],[-176,-293],[-176.2,-306],[-181,-310.7],[-236,-311.3],[-242.4,-316],[-243,-425],[-238,-431.5],[-182,-430.9],[-176.3,-426],[-176.6,-400],[-176.4,-355],[-176,-292]]
test('Ugarte, Villalba, Zela and Bolívar close a loop, both ways on foot',()=>{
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
test('two rails close the streets that go on, and the old ones are gone',()=>{
  const ids=exits.map(e=>e.id)
  for(const id of ['bolivar-moral','villalba-moral'])assert.ok(ids.includes(id))
  for(const id of ['bolivar-ugarte','villalba-ugarte'])assert.ok(!ids.includes(id))
  assert.equal(ids.filter(id=>id==='outer').length,0)
  for(const [x,from,rail] of [[-175.9,-281,-272],[-242.5,-305,-297]]){
    const w=t.createTraversal(bays,floor,{x,z:from})
    for(let k=0;k<900;k++)w.step(1/60,0,1)
    assert.ok(w.feet.z>rail-3&&w.feet.z<rail,String(w.feet.z))
  }
})
test('no gap in the walls, and every front faces open ground',()=>{
  for(const w of m.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    if(z<-549)continue
    assert.ok(m.inside(x+w.nx*.3,z+w.nz*.3)&&!m.inside(x-w.nx*.3,z-w.nz*.3),`${w.street} ${w.side} ${x} ${z}`)
  }
  // Points just past every edge of the open ground stand in a wall or behind an open end.
  for(let x=-249;x<-78;x+=.5)for(let z=-549;z<-298;z+=.5){
    if(m.inside(x,z)||![[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([i,j])=>m.inside(x+i,z+j)))continue
    if(z<-436.9&&x<-238)continue
    const near=Math.min(...m.walls.map(({a,b,length})=>{const dx=b.x-a.x,dz=b.z-a.z,u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length**2));return Math.hypot(x-a.x-u*dx,z-a.z-u*dz)}))
    assert.ok(near<.51,`${x} ${z}`)
  }
})
test('names, residents and size',()=>{
  assert.equal(marketName(-120,-288.6),'Calle Ugarte');assert.equal(marketName(-206,-311),'Calle Ugarte')
  assert.equal(marketName(-176,-360),'Calle Simón Bolívar');assert.equal(marketName(-243,-350),'Calle Villalba')
  for(const [id,r] of Object.entries(bolivarRoutes))for(const [x,z] of r.points)assert.ok(m.fromRoad(x,z)>.3&&m.clearance(x,z)>.45,`${id} ${x} ${z}`)
  assert.ok(houses.length>80)
  const p=bolivarPaving()
  assert.ok((p.walks.index.count+p.road.index.count)/3<60000)
})
test('?ugarteoeste=off brings the rails past Zela back',async()=>{
  globalThis.location={search:'?play&ugarteoeste=off'}
  const server=await createServer(options)
  try{
    const ids=(await server.ssrLoadModule('/src/barriers.ts')).exits.map(e=>e.id)
    assert.ok(ids.includes('bolivar-ugarte')&&ids.includes('villalba-ugarte')&&!ids.includes('bolivar-moral'))
    assert.equal((await server.ssrLoadModule('/src/mercaderes/route.ts')).marketName(-120,-288.6),undefined)
  }finally{delete globalThis.location;await server.close()}
})
