import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const options={server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}
const vite=await createServer(options),load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('bolivar/layout.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {marketName}=await load('mercaderes/route.ts'),{bolivarRoutes}=await load('bolivar/walkers.ts'),{bolivarPaving,houses}=await load('bolivar/build.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const lap=[[-45,-66],[-70,-66],[-110,-66.7],[-150,-67],[-177,-67],[-210,-68],[-240,-68.4],[-243,-74],[-243,-120],[-243,-184],[-238,-190.2],[-210,-189.2],[-184,-188],[-178,-182],[-178.2,-140],[-178.2,-75],[-178,-69.2],[-172,-66.4],[-110,-67],[-70,-67],[-45,-64]]
test('the plaza, San Agustín, Villalba, Moral and Bolívar close a loop, both ways on foot',()=>{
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
test('rails close the streets that go on, and the plaza is open to San Agustín',()=>{
  const ids=exits.map(e=>e.id)
  for(const id of ['sucre-bolognesi','cruz-verde','agustin-marina','moral-marina'])assert.ok(ids.includes(id))
  for(const id of ['bolivar-agustin','villalba-agustin'])assert.ok(!ids.includes(id))
  assert.ok(!exits.some(e=>e.axis==='x'&&e.at===-65))
  for(const [x,z,dx,dz,at] of [[-179.7,-20,0,1,-3],[-243,-66,0,1,-57],[-243,-68.5,-1,0,-252]]){
    const w=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<900;k++)w.step(1/60,dx,dz)
    const p=dz?w.feet.z:w.feet.x
    assert.ok(Math.abs(p-at)<3&&(dz?p<at:p>at),String(p))
  }
})
test('San Agustín: through the gate to the door and out again, and nowhere else',()=>{
  const go=(w,to)=>{for(const [x,z] of to){let k=0;for(;k<1500;k++){const dx=x-w.feet.x,dz=z-w.feet.z,d=Math.hypot(dx,dz);if(d<.5)break;w.step(1/60,dx/d,dz/d)}if(k===1500)return `${w.feet.x} ${w.feet.z}`}}
  const w=t.createTraversal(bays,floor,{x:-162,z:-67})
  assert.equal(go(w,[[-162,-62],[-162,-50],[-170,-52],[-156,-54],[-162,-58],[-162,-67]]),undefined)
  assert.equal(marketName(-162,-55),'San Agustín')
  // Railing, low wall and the church stop a run from both streets.
  for(const [x,z,dx,dz] of [[-168,-67,0,1],[-155,-67,0,1],[-180,-55,1,0],[-180,-25,1,0]]){
    const r=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<600;k++)r.step(1/60,dx,dz,true)
    assert.ok(m.inside(r.feet.x,r.feet.z)&&!m.inCourt(r.feet.x,r.feet.z-.4),`${r.feet.x} ${r.feet.z}`)
  }
})
test('the street falls from the plaza without a step',()=>{
  const g=t.groundSampler()
  let y=g({x:-60,z:-66})
  for(let x=-60;x>-178;x-=.25){const q=g({x,z:-66.8});assert.ok(q!==undefined&&Math.abs(q-y)<.03,`${x} ${y} ${q}`);y=q}
  assert.ok(Math.abs(g({x:-66.1,z:-66})+.01)<.01&&y<-.55)
})
test('no gap in the walls, and every front faces open ground',()=>{
  for(const w of m.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    if(z<-549)continue
    assert.ok(m.inside(x+w.nx*.3,z+w.nz*.3)&&!m.inside(x-w.nx*.3,z-w.nz*.3),`${w.street} ${w.side} ${x} ${z}`)
  }
  // Points just past every edge of the open ground stand in a wall or behind an open end.
  for(let x=-249;x<-67;x+=.5)for(let z=-549;z<-4;z+=.5){
    if(m.inside(x,z)||![[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([i,j])=>m.inside(x+i,z+j)))continue
    if(z<-436.9&&x<-238||z>-58&&x<-236||z<-100&&x>-78)continue
    const near=Math.min(...m.walls.map(({a,b,length})=>{const dx=b.x-a.x,dz=b.z-a.z,u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length**2));return Math.hypot(x-a.x-u*dx,z-a.z-u*dz)}))
    assert.ok(near<.56,`${x} ${z}`)
  }
})
test('names, residents and size',()=>{
  assert.equal(marketName(-120,-67),'Calle San Agustín');assert.equal(marketName(-210,-68),'Calle San Agustín')
  assert.equal(marketName(-180,-20),'Calle Sucre');assert.equal(marketName(-178,-110),'Calle Simón Bolívar');assert.equal(marketName(-243,-120),'Calle Villalba')
  for(const [id,r] of Object.entries(bolivarRoutes))for(const [x,z] of r.points)assert.ok(m.fromRoad(x,z)>.3&&m.clearance(x,z)>.45,`${id} ${x} ${z}`)
  assert.ok(houses.length>200)
  const p=bolivarPaving()
  assert.ok((p.walks.index.count+p.road.index.count)/3<70000)
})
test('?agustin=off brings the rail at the plaza back',async()=>{
  globalThis.location={search:'?play&agustin=off'}
  const server=await createServer(options)
  try{
    const list=(await server.ssrLoadModule('/src/barriers.ts')).exits,ids=list.map(e=>e.id)
    assert.ok(ids.includes('bolivar-agustin')&&ids.includes('villalba-agustin')&&!ids.includes('cruz-verde'))
    assert.ok(list.some(e=>e.axis==='x'&&e.at===-65))
    assert.equal((await server.ssrLoadModule('/src/mercaderes/route.ts')).marketName(-120,-67),undefined)
  }finally{delete globalThis.location;await server.close()}
})
