import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const options={server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}
const vite=await createServer(options),load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('bolivar/layout.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {marketName}=await load('mercaderes/route.ts'),{bolivarRoutes}=await load('bolivar/walkers.ts'),{bolivarPaving,houses}=await load('bolivar/build.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const lap=[[-243,-110],[-243,-78],[-246.5,-66],[-257,-34],[-268,1],[-270.7,16],[-272.4,40]]
test('Villalba goes on into Cruz Verde down to the rail, both ways on foot',()=>{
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
test('a bicycle rides it both ways',()=>{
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
test('both sidewalks turn the corner, and rails close the streets that go on',()=>{
  const ids=exits.map(e=>e.id)
  for(const id of ['cruz-verde-bolognesi','agustin-marina','sucre-bolognesi'])assert.ok(ids.includes(id))
  assert.ok(!ids.includes('cruz-verde'))
  for(const path of [[[-239.4,-90],[-239.4,-74.5],[-239.6,-68],[-243.8,-63],[-262,-7]],[[-246.7,-90],[-246.7,-75],[-251.4,-69],[-251.6,-64.5],[-272.3,1]]]){
    const w=t.createTraversal(bays,floor,{x:path[0][0],z:path[0][1]})
    for(const [x,z] of path){let k=0;for(;k<2400;k++){const dx=x-w.feet.x,dz=z-w.feet.z,d=Math.hypot(dx,dz);if(d<.5)break;w.step(1/60,dx/d,dz/d)}assert.ok(k<2400,`${w.feet.x} ${w.feet.z}`)}
  }
  for(const [x,z,dx,dz,at] of [[-272,30,0,1,46],[-270,30,0,1,46],[-276,30,0,1,46],[-245,-68.5,-1,0,-262]]){
    const w=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<900;k++)w.step(1/60,dx,dz,true)
    const p=dz?w.feet.z:w.feet.x
    assert.ok(Math.abs(p-at)<3&&(dz?p<at:p>at),String(p))
  }
})
test('no gap in the walls, and every front faces open ground',()=>{
  for(const w of m.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    if(z<-549)continue
    assert.ok(m.inside(x+w.nx*.3,z+w.nz*.3)&&!m.inside(x-w.nx*.3,z-w.nz*.3),`${w.street} ${w.side} ${x} ${z}`)
  }
  // Points just past every edge of the open ground stand in a wall or behind an open end.
  for(let x=-279;x<-200;x+=.5)for(let z=-180;z<45;z+=.5){
    if(m.inside(x,z)||![[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([i,j])=>m.inside(x+i,z+j)))continue
    if(x<-261&&z<-60)continue
    const near=Math.min(...m.walls.map(({a,b,length})=>{const dx=b.x-a.x,dz=b.z-a.z,u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length**2));return Math.hypot(x-a.x-u*dx,z-a.z-u*dz)}))
    assert.ok(near<.56,`${x} ${z}`)
  }
})
test('names, residents and size',()=>{
  assert.equal(marketName(-256,-37),'Calle Cruz Verde');assert.equal(marketName(-272,30),'Calle Cruz Verde')
  assert.equal(marketName(-243,-100),'Calle Villalba');assert.equal(marketName(-215,-68),'Calle San Agustín')
  for(const [id,r] of Object.entries(bolivarRoutes))for(const [x,z] of r.points)assert.ok(m.fromRoad(x,z)>.3&&m.clearance(x,z)>.45,`${id} ${x} ${z}`)
  assert.ok(houses.filter(h=>h.street==='cruzverde').length>15)
  const p=bolivarPaving()
  assert.ok((p.walks.index.count+p.road.index.count)/3<76000)
})
test('?cruzverde=off ends Villalba at San Agustín again',async()=>{
  globalThis.location={search:'?play&cruzverde=off'}
  const server=await createServer(options)
  try{
    const list=(await server.ssrLoadModule('/src/barriers.ts')).exits
    assert.ok(list.some(e=>e.id==='cruz-verde'&&e.at===-57)&&!list.some(e=>e.id==='cruz-verde-bolognesi'))
    assert.equal((await server.ssrLoadModule('/src/mercaderes/route.ts')).marketName(-272,30),undefined)
  }finally{delete globalThis.location;await server.close()}
})
