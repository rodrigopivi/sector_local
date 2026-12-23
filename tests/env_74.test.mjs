import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('moran/layout.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),rain=await load('rain.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {houses}=await load('moran/build.ts'),{marketName,market}=await load('mercaderes/route.ts'),{moranRoutes,moranWalkers}=await load('moran/walkers.ts'),{stand,cloister}=await load('compania/stand.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const loop=[[62,55],[74,55],[100,55.2],[140,57.3],[170,59],[180.5,58.6],[181.8,50],[182.5,3],[183,-21],[184.4,-46],[184.5,-64],[120,-64],[80,-64],[62,-64],[60,-40],[61,0],[61,45]]

test('both old rails and the invented corner house are gone',()=>{
  const ids=exits.map(e=>e.id)
  for(const id of ['alvarez-thomas','santo-domingo','san-juan-2'])assert.ok(ids.includes(id),id)
  assert.ok(!exits.includes(market.crossings[0].returns[1])&&!exits.some(e=>e.axis==='x'&&e.at===74))
  assert.ok(!t.collisionLayout(bays,floor).blocks.some(b=>b.w===10.2&&b.x>0&&b.z>60))
})
test('the outline closes, and every wall faces the street',()=>{
  for(const w of m.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    assert.ok(m.inside(x+w.nx*.05,z+w.nz*.05)&&!m.inside(x-w.nx*.05,z-w.nz*.05),`${w.street} ${x} ${z}`)
  }
})
test('the ground meets the plaza and Mercaderes without a step',()=>{
  const ground=t.groundSampler()
  for(let z=49;z<58;z+=.2)assert.ok(Math.abs(ground({x:73.99,z})-ground({x:74.01,z}))<.02,`x 74 z ${z}`)
  for(let x=181;x<189.5;x+=.2)assert.ok(Math.abs(ground({x,z:-48.51})-ground({x,z:-48.49}))<.02,`x ${x}`)
})
test('sidewalks and road keep their width',()=>{
  for(let x=84;x<173;x+=.5){
    const n=m.kerbs.north(x)-m.wallAt('north',x),s=m.wallAt('south',x)-m.kerbs.south(x),road=m.kerbs.south(x)-m.kerbs.north(x)
    assert.ok(n>=1.6&&s>=1.6&&road>=5.1,`${x} ${n.toFixed(2)} ${s.toFixed(2)} ${road.toFixed(2)}`)
  }
  for(let z=-48;z<54;z+=.5){
    const w=m.kerbs.west(z)-m.wallAt('west',z),e=m.wallAt('east',z)-m.kerbs.east(z),road=m.kerbs.east(z)-m.kerbs.west(z)
    assert.ok(w>=1.5&&e>=1.5&&road>=3.85,`${z} ${w.toFixed(2)} ${e.toFixed(2)} ${road.toFixed(2)}`)
  }
})
test('the new loop can be walked both ways without a step',()=>{
  for(const way of [loop,[...loop].reverse()]){
    const w=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]})
    let i=1,y=w.feet.y
    for(let k=0;k<60*600&&i<way.length;k++){
      const dx=way[i][0]-w.feet.x,dz=way[i][1]-w.feet.z,d=Math.hypot(dx,dz)
      if(d<.5){i++;continue}
      w.step(1/60,dx/d,dz/d)
      if(w.feet.x>73&&w.feet.z>-55)assert.ok(Math.abs(w.feet.y-y)<.06,`step at ${w.feet.x} ${w.feet.z}`)
      y=w.feet.y
    }
    assert.equal(i,way.length,`stopped at ${w.feet.x} ${w.feet.z}`)
  }
})
test('a bicycle rides the new streets both ways',()=>{
  const {blocks}=t.collisionLayout(bays,floor),ground=t.groundSampler(),part=loop.slice(1,12)
  for(const path of [part,[...part].reverse()]){
    const bike=createBicycle({ground,blocks,start:{x:path[0][0],z:path[0][1],yaw:Math.atan2(path[0][0]-path[1][0],path[0][1]-path[1][1])}}),s=bike.state
    let i=1
    for(let k=0;k<60*400&&i<path.length;k++){
      const dx=path[i][0]-s.x,dz=path[i][1]-s.z
      if(Math.hypot(dx,dz)<3){i++;continue}
      const e=Math.atan2(Math.sin(Math.atan2(-dx,-dz)-s.yaw),Math.cos(Math.atan2(-dx,-dz)-s.yaw))
      bike.step(1/60,{drive:s.speed<3?1:0,brake:s.speed>4?.4:0,steer:Math.max(-1,Math.min(1,-e*2))})
      assert.ok(s.stopped===null,`${s.stopped} at ${s.x} ${s.z}`)
    }
    assert.equal(i,path.length,`stopped at ${s.x} ${s.z}`)
  }
})
test('rails, yard and walls hold a sprint jump',()=>{
  for(const [x,z,dx,dz] of [[200,61,1,0],[182.5,70,0,1],[72,60,0,1],[87.4,60,0,1],[80,60,0,1],[95,60,0,1],[118,60,0,1]]){
    const w=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<120;k++)w.step(1/30,dx,dz,true,k%20===4)
    assert.ok(m.inside(w.feet.x,w.feet.z),`${w.feet.x} ${w.feet.z}`)
  }
})
test('rain reaches the streets and not the houses',()=>{
  for(const [x,z] of [[80,55],[74,55],[120,56],[160,58.5],[182,58],[182.5,20],[184,-47],[184,-50],[200,61],[182.5,70],[70,61]])assert.ok(rain.clearance(x,z)>.5,`${x} ${z} ${rain.clearance(x,z)}`)
  for(const [x,z] of [[110,44],[120,67],[170,20],[195,20]])assert.ok(rain.clearance(x,z)<0,`${x} ${z}`)
})
test('streets have names, houses their own line, and residents free ground',()=>{
  for(const [x,z,name] of [[100,56,'Calle General Morán'],[182,20,'Calle San Juan de Dios'],[200,61,'Calle Santo Domingo'],[182,70,'Calle San Juan de Dios'],[72,61,'Calle Álvarez Thomas'],[184,-50,'Calle San Juan de Dios']])assert.equal(marketName(x,z),name,`${x} ${z}`)
  assert.ok(houses.length>=30,String(houses.length));assert.equal(new Set(houses.map(h=>h.id)).size,houses.length)
  const {blocks}=t.collisionLayout(bays,floor)
  for(const [id,r] of Object.entries(moranRoutes))for(const [x,z] of r.points)for(const b of blocks){
    const dx=x-b.x,dz=z-b.z,u=Math.abs(dx*b.c-dz*b.s)-b.w,v=Math.abs(dx*b.s+dz*b.c)-b.d
    assert.ok(Math.max(u,v)>.32,`${id} ${x} ${z}`)
  }
  assert.ok(moranWalkers.every(w=>moranRoutes[w.route]))
})
test('no view along the open streets ends in the open',async()=>{
  const {DoubleSide,Mesh,MeshBasicMaterial,MeshStandardMaterial,Raycaster,Texture,Vector3}=await vite.ssrLoadModule('three/webgpu')
  const map=new Texture(),stone=()=>new MeshStandardMaterial({map,normalMap:map,roughnessMap:map}),{streets}=await load('streets.ts'),{moranBuildings}=await load('moran/build.ts')
  const plain=new MeshBasicMaterial({side:DoubleSide}),meshes=[]
  for(const root of [streets(stone()),moranBuildings(stone()).group])root.traverse(o=>{if(o.isMesh)meshes.push(new Mesh(o.geometry,plain))})
  const see=(x,z,dx,dz)=>new Raycaster(new Vector3(x,1.65,z),new Vector3(dx,0,dz).normalize()).intersectObjects(meshes)[0]?.distance
  for(const z of [51,54,56])assert.ok(see(0,z,1,.045)>100,`east from ${z}: ${see(0,z,1,.045)}`)
  for(const x of [58,64,70,74])assert.ok(see(x,45,0,1)>20,`south from ${x}: ${see(x,45,0,1)}`)
  for(const x of [180,182,184])assert.ok(see(x,40,0,1)>30,`south from ${x}: ${see(x,40,0,1)}`)
  // Every direction from the crossing meets a house, except north to Mercaderes and west to the plaza.
  for(let a=0;a<360;a+=3){
    const dx=Math.cos(a*Math.PI/180),dz=Math.sin(a*Math.PI/180)
    if((a>170&&a<190)||(a>264&&a<276))continue
    assert.ok(see(182,58.5,dx,dz),`empty towards ${a}`)
  }
})
test('church and cloister wall stand behind the lines that stop the player',()=>{
  const at=(s,x,z)=>[s.x+x*Math.cos(s.yaw)+z*Math.sin(s.yaw),s.z-x*Math.sin(s.yaw)+z*Math.cos(s.yaw)]
  for(let x=-9;x<=9.6;x+=.4){const [X,Z]=at(stand,x,13.36);assert.ok(!m.inside(X,Z),`railing ${X} ${Z}`)}
  for(let x=.5;x<43;x+=1){
    const [X,Z]=at(cloister,x,.05);assert.ok(Math.abs(Z-m.wallAt('south',X))<.12,`cloister ${X} ${Z}`)
  }
})
