import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const options={server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}
const vite=await createServer(options),load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('chili/layout.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {marketName}=await load('mercaderes/route.ts'),{chiliRoutes}=await load('chili/walkers.ts'),{villalba}=await load('villalba/build.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const round=[[-230,-555],[-250,-548],[-259.5,-540],[-258.6,-525],[-258,-511],[-262.5,-496],[-271.6,-485.8],[-284.6,-481.2],[-309,-483],[-331.6,-485.8],[-345,-490.8],[-356.7,-499.8],[-363.9,-501.7],[-377,-502],[-379,-512]]
const south=[[-225,-555],[-245,-545],[-245,-500],[-246,-470],[-243.3,-455],[-243.3,-440]]
const arches=[[-247,-535],[-252.2,-526],[-253,-505],[-254.4,-470],[-247,-466]]
function walk(way){
  const w=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]})
  let i=1,y=w.feet.y
  for(let k=0;k<60*400&&i<way.length;k++){
    const dx=way[i][0]-w.feet.x,dz=way[i][1]-w.feet.z,d=Math.hypot(dx,dz)
    if(d<.6){i++;continue}
    w.step(1/60,dx/d,dz/d)
    assert.ok(Math.abs(w.feet.y-y)<.16,`step of ${(w.feet.y-y).toFixed(2)} at ${w.feet.x} ${w.feet.z}`)
    y=w.feet.y
  }
  assert.equal(i,way.length,`stopped at ${w.feet.x} ${w.feet.z}`)
  return w
}
test('the park road joins La Marina and Puente Grau, both ways',()=>{
  assert.ok(walk(round).feet.y<m.road-12)
  assert.ok(Math.abs(walk([...round].reverse()).feet.y-m.road)<.2)
})
test('Villalba can be walked to its rail, and the arches from end to end',()=>{
  for(const way of [south,arches])for(const p of [way,[...way].reverse()])assert.ok(Math.abs(walk(p).feet.y-m.road)<.2)
  const w=t.createTraversal(bays,floor,{x:-243.3,z:-445})
  for(let k=0;k<900;k++)w.step(1/60,0,1)
  assert.ok(w.feet.z<-419&&w.feet.z>-422,String(w.feet.z))
  assert.ok(exits.some(e=>e.id==='villalba-ugarte')&&!exits.some(e=>e.id==='villalba-south'))
})
test('a bicycle climbs and descends the park road',()=>{
  for(const way of [round,[...round].reverse()]){
    const walker=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]}),{blocks}=walker,sample=t.groundSampler()
    let y=walker.feet.y,i=1
    const bike=createBicycle({ground:p=>sample({x:p.x,z:p.z,y}),blocks,start:{x:way[0][0],z:way[0][1],yaw:Math.atan2(way[0][0]-way[1][0],way[0][1]-way[1][1])}}),s=bike.state
    blocks.arrange(y)
    for(let k=0;k<60*300&&i<way.length;k++){
      const dx=way[i][0]-s.x,dz=way[i][1]-s.z,d=Math.hypot(dx,dz)
      if(d<2){i++;continue}
      const want=Math.atan2(-dx,-dz),turn=Math.atan2(Math.sin(want-s.yaw),Math.cos(want-s.yaw))
      bike.step(1/60,{drive:Math.abs(turn)<.7&&s.speed<5?1:.15,brake:s.speed>5.5?.4:0,steer:Math.max(-1,Math.min(1,-turn*2.4)),sprint:false})
      assert.ok(Math.abs(s.y-y)<.3,`jump of ${s.y-y} at ${s.x} ${s.z}`)
      y=s.y;blocks.arrange(y)
    }
    assert.equal(i,way.length,`stopped at ${s.x} ${s.z}`)
  }
})
test('places have their names, and residents stay clear of the pillars',()=>{
  assert.equal(marketName(-245,-500),'Calle Villalba')
  assert.equal(marketName(-300,-482.5),'Parque Héroes Navales')
  assert.equal(marketName(-378,-520),'Avenida La Marina')
  const p=chiliRoutes['chili-villalba-arcos'].points
  for(let i=1;i<p.length;i++)for(let k=0;k<=20;k++){
    const x=p[i-1][0]+(p[i][0]-p[i-1][0])*k/20,z=p[i-1][1]+(p[i][1]-p[i-1][1])*k/20
    for(const by of m.arches.rows)for(let j=0;j<=m.arches.n;j++){const q=m.arches.at(j,by);assert.ok(Math.hypot(q[0]-x,q[1]-z)>1,`${x} ${z}`)}
  }
})
test('the arches leave headroom and the model stays small',()=>{
  const mesh=villalba().group.children[0],{array}=mesh.geometry.attributes.position
  assert.ok(array.every(Number.isFinite))
  assert.ok(mesh.geometry.index.count/3<12000,String(mesh.geometry.index.count/3))
  for(let i=0;i<array.length;i+=3){
    const [x,y,z]=array.slice(i,i+3),{at,n,length,tx,tz}=m.arches,[ox,oz]=at(0,0),along=(x-ox)*tx+(z-oz)*tz,off=Math.abs((x-ox)*-tz+(z-oz)*tx)
    if(along>1&&along<length-1&&off<1)assert.ok(y>m.road+2.6,`${x} ${y} ${z}`)
  }
})
test('?villalba=off brings the closed corner back',async()=>{
  globalThis.location={search:'?play&villalba=off'}
  const server=await createServer(options)
  try{
    const old=await server.ssrLoadModule('/src/chili/layout.ts'),b=await server.ssrLoadModule('/src/barriers.ts')
    assert.ok(b.exits.some(e=>e.id==='villalba-south')&&!b.exits.some(e=>e.id==='villalba-zela'))
    assert.equal(old.chiliFloor(-245,-500),undefined);assert.equal(old.chiliFloor(-300,-482.5),undefined)
  }finally{delete globalThis.location;await server.close()}
})
test('the climb stays under ten in a hundred across the whole width',()=>{
  // Steeper ground counts as steps for the bicycle.
  const line=m.lines.loop
  let worst=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),tx=(c-a)/l,tz=(d-b)/l
    for(const u of [-2.4,-1.2,0,1.2,2.4]){
      const x=(a+c)/2+tz*u,z=(b+d)/2-tx*u
      worst=Math.max(worst,Math.abs(m.avenueStreet(x+tx*.3,z+tz*.3)-m.avenueStreet(x-tx*.3,z-tz*.3))/.6)
    }
  }
  assert.ok(worst<.1,String(worst))
})
