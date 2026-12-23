import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const options={server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}
const vite=await createServer(options),load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('bolivar/layout.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {marketName}=await load('mercaderes/route.ts'),{bolivarRoutes}=await load('bolivar/walkers.ts'),{bolivarPaving,houses}=await load('bolivar/build.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const lap=[[-58,-250],[-60,-186],[-110,-186],[-150,-187.5],[-176,-188.5],[-210,-190],[-240,-191],[-243,-196],[-242.8,-250],[-242.6,-306],[-236,-311.2],[-182,-310.7],[-176.2,-306],[-176,-250],[-176.7,-198],[-174.8,-191],[-168,-187.5],[-150,-187],[-110,-186],[-60,-184]]
test('Moral, Villalba, Ugarte and Bolívar close a loop, both ways on foot',()=>{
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
test('rails close the streets that go on, and Moral is open at Santa Catalina',()=>{
  const ids=exits.map(e=>e.id)
  for(const id of ['bolivar-agustin','villalba-agustin','moral-marina'])assert.ok(ids.includes(id))
  assert.ok(!ids.includes('moral-catalina')&&!ids.includes('bolivar-moral')&&!ids.includes('villalba-moral'))
  for(const [x,z,dx,dz] of [[-178.1,-170,0,1],[-243,-184,0,1],[-240,-191.5,-1,0],[-240,-189,-1,0]]){
    const w=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<900;k++)w.step(1/60,dx,dz)
    if(dz)assert.ok(w.feet.z<(x<-200?-174:-150)&&w.feet.z>(x<-200?-177:-153),String(w.feet.z))
    // The gap for the car stops people too.
    else assert.ok(w.feet.x> -252&&w.feet.x< -249,String(w.feet.x))
  }
})
test('Casa del Moral: in through the door, round the patio and out again',()=>{
  const go=(w,to)=>{for(const [x,z] of to){let k=0;for(;k<1500;k++){const dx=x-w.feet.x,dz=z-w.feet.z,d=Math.hypot(dx,dz);if(d<.5)break;w.step(1/60,dx/d,dz/d)}if(k===1500)return `${w.feet.x} ${w.feet.z}`}}
  const w=t.createTraversal(bays,floor,{x:-156.2,z:-186})
  assert.equal(go(w,[[-156.2,-181],[-156.2,-172],[-156.2,-165],[-150,-162],[-156.2,-172],[-156.2,-186]]),undefined)
  assert.equal(m.inCasa(-156.2,-177),'passage');assert.equal(m.inCasa(-156.2,-165),'patio')
  assert.equal(marketName(-156.2,-165),'Casa del Moral')
  // Its walls stop a run from the street, on both fronts.
  for(const [x,z,dx,dz] of [[-145,-186,0,1],[-168,-186,0,1],[-177,-165,1,0]]){
    const r=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<600;k++)r.step(1/60,dx,dz,true)
    assert.ok(m.inside(r.feet.x,r.feet.z),`${r.feet.x} ${r.feet.z}`)
  }
})
test('no gap in the walls, and every front faces open ground',()=>{
  for(const w of m.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    if(z<-549)continue
    assert.ok(m.inside(x+w.nx*.3,z+w.nz*.3)&&!m.inside(x-w.nx*.3,z-w.nz*.3),`${w.street} ${w.side} ${x} ${z}`)
  }
  // Points just past every edge of the open ground stand in a wall or behind an open end.
  for(let x=-249;x<-78;x+=.5)for(let z=-549;z<-178;z+=.5){
    if(m.inside(x,z)||![[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([i,j])=>m.inside(x+i,z+j)))continue
    if(z<-436.9&&x<-238)continue
    const near=Math.min(...m.walls.map(({a,b,length})=>{const dx=b.x-a.x,dz=b.z-a.z,u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length**2));return Math.hypot(x-a.x-u*dx,z-a.z-u*dz)}))
    assert.ok(near<.51,`${x} ${z}`)
  }
})
test('names, residents and size',()=>{
  assert.equal(marketName(-120,-186),'Calle Moral');assert.equal(marketName(-206,-190),'Calle Moral')
  assert.equal(marketName(-176,-240),'Calle Simón Bolívar');assert.equal(marketName(-243,-250),'Calle Villalba')
  for(const [id,r] of Object.entries(bolivarRoutes))for(const [x,z] of r.points)assert.ok(m.fromRoad(x,z)>.3&&m.clearance(x,z)>.45,`${id} ${x} ${z}`)
  assert.ok(houses.length>150)
  const p=bolivarPaving()
  assert.ok((p.walks.index.count+p.road.index.count)/3<60000)
})
test('?moraloeste=off brings the rails past Ugarte back',async()=>{
  globalThis.location={search:'?play&moraloeste=off'}
  const server=await createServer(options)
  try{
    const ids=(await server.ssrLoadModule('/src/barriers.ts')).exits.map(e=>e.id)
    assert.ok(ids.includes('bolivar-moral')&&ids.includes('villalba-moral')&&ids.includes('moral-catalina')&&!ids.includes('moral-marina'))
    assert.equal((await server.ssrLoadModule('/src/mercaderes/route.ts')).marketName(-120,-186),undefined)
  }finally{delete globalThis.location;await server.close()}
})
