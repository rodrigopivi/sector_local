import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Mesh,MeshStandardMaterial,Object3D,PerspectiveCamera,Raycaster,Scene,Texture,Vector3,BufferGeometry} from 'three/webgpu'
import {createServer} from 'vite'

// ENV_62: a textile shop on Mercaderes behind ?shop, and several places at once.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule(p)
const {allThresholds,collisionLayout,createTraversal,currentThreshold,groundSampler,openThreshold,radius}=await load('/src/traversal.ts')
const {followCamera}=await load('/src/follow.ts')
const {createRideControl}=await load('/src/rideControl.ts')
const {parkedBicycles}=await load('/src/vehicles/parking.ts')
const {marketBuildings}=await load('/src/mercaderes/build.ts')
const {shoppers}=await load('/src/mercaderes/life.ts')
const {approach,problems}=await load('/src/interiors/layout.ts')
const {furnishedCafe}=await load('/src/interiors/cafe.ts')
const {buildShop,openShop,shopGlow,shopPlan,shopShade,shopSite,walkIn}=await load('/src/interiors/shop.ts')
const {activeGlow,cafeGlow,doorway,enter,indoors}=await load('/src/interiors/shelter.ts')
const {hideDistant}=await load('/src/interiors/distant.ts')
const {placeOn,shopByDefault}=await load('/src/places.ts')
const {createRain,clearance}=await load('/src/rain.ts')
const {pavingVisibility}=await load('/src/rainVisibility.ts')
await server.close()

const bays={Flores:15,Municipal:15,'San Agustín':15},floor=.01
const c=Math.cos(shopSite.yaw),s=Math.sin(shopSite.yaw)
const at=(u,v)=>({x:shopSite.x+c*u+s*v,z:shopSite.z-s*u+c*v})
const gap=(b,p)=>{const x=p.x-b.x,z=p.z-b.z;return Math.hypot(Math.max(0,Math.abs(b.c*x-b.s*z)-b.w),Math.max(0,Math.abs(b.s*x+b.c*z)-b.d))}
const run=(door,seconds,people=[])=>{for(let i=0;i<Math.round(seconds*60);i++)door.step(1/60,people)}
function opened(t,open=true){
  const cafe=furnishedCafe(),shop=openShop()
  openThreshold(cafe.threshold,shop.threshold)
  if(open){shop.threshold.toggle();run(shop.threshold,2)}
  t.after(()=>openThreshold())
  return {cafe,shop}
}
function built(t,open){
  const {shop,cafe}=opened(t,open),map=new Texture(),stone=new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
  const market=marketBuildings(stone,undefined,undefined,walkIn),scene=new Scene(),[masonry,panes]=market.group.children
  const store=buildShop(shop,scene,stone,masonry.material,panes.material)
  scene.add(store.front,store.room);store.show(true)
  // Rays only need the part of the street around the shop.
  for(const mesh of [masonry,panes]){
    const p=mesh.geometry.getAttribute('position'),index=mesh.geometry.index.array,near=[]
    for(let i=0;i<index.length;i+=3)if([0,1,2].some(k=>Math.hypot(p.getX(index[i+k])-shopSite.x,p.getZ(index[i+k])-shopSite.z)<14))near.push(index[i],index[i+1],index[i+2])
    mesh.geometry.setIndex(near);scene.add(mesh)
  }
  function hit(from,to){
    scene.updateMatrixWorld(true)
    const p=at(from[0],from[2]),q=at(to[0],to[2]),a=new Vector3(p.x,from[1],p.z),b=new Vector3(q.x,to[1],q.z)
    const seen=new Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b)).intersectObjects(scene.children,true)
      .filter(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return h.object.name!=='Tienda · vidrio'})
    return seen[0]&&{name:seen[0].object.name,v:s*(seen[0].point.x-shopSite.x)+c*(seen[0].point.z-shopSite.z)}
  }
  return {shop,cafe,store,scene,hit}
}

test('the shop needs ?shop, and the older shop study keeps it shut',()=>{
  assert.equal(placeOn('shop','?play'),shopByDefault)
  for(const q of ['?shop','?play&shop'])assert.equal(placeOn('shop',q),true)
  for(const q of ['?shop=off','?pilot&shop'])assert.equal(placeOn('shop',q),false)
})

test('the shop plan holds and its door meets the real street',t=>{
  assert.deepEqual(problems(shopPlan),[])
  const {shop}=opened(t),{blocks}=collisionLayout(bays,6.8)
  openThreshold()
  const a=approach(shop.place,'shop-door',groundSampler(),blocks.filter(b=>b.w>.01))
  assert.deepEqual(a.problems,[])
  // The two people at the window stand clear of the way in.
  for(const p of shoppers)assert.ok(gap(shop.threshold.landing,p)>.3)
})

test('two places at once: each cuts only its own wall, and the nearest door answers',t=>{
  const plain=collisionLayout(bays,6.8).blocks.map(b=>JSON.stringify(b)),cafe=furnishedCafe()
  t.after(()=>openThreshold())
  openThreshold(cafe.threshold)
  const one=collisionLayout(bays,6.8).blocks.map(b=>JSON.stringify(b))
  const {shop}=opened(t,false),both=collisionLayout(bays,6.8).blocks.map(b=>JSON.stringify(b))
  assert.equal(plain.filter(b=>!one.includes(b)).length,1)
  assert.equal(one.filter(b=>!both.includes(b)).length,1)
  assert.equal(allThresholds().length,2)
  assert.match(currentThreshold({x:10,z:-120}).name,/Café/);assert.equal(currentThreshold({x:120,z:-65}),shop.threshold)
  assert.equal(currentThreshold({x:120,z:-65}).offer(at(0,1)).label,'Abrir puerta')
  assert.equal(currentThreshold({x:10.5,z:-123}).offer(at(0,1)),undefined)
  const {blocks}=createTraversal(bays,6.8),ground=groundSampler()
  assert.ok(blocks.overhead({x:10.5,z:-130})>4.5);assert.ok(Math.abs(blocks.overhead(at(0,-4))-3.21)<1e-9)
  assert.equal(blocks.overhead({x:60,z:-64}),undefined)
  assert.equal(ground({x:10.5,z:-130}),.035);assert.ok(Math.abs(ground(at(0,-4))-floor)<1e-9)
  // Doors do not move together.
  shop.threshold.toggle();run(shop.threshold,2)
  assert.equal(shop.door.amount,1);assert.equal(allThresholds()[0].moving,false)
})

test('the light belongs to the nearest place, and its door sets the light outside',t=>{
  const {shop}=built(t,true)
  enter(cafeGlow);t.after(()=>enter(cafeGlow))
  assert.equal(doorway.value,0)
  enter(shopGlow);assert.equal(activeGlow(),shopGlow);assert.equal(doorway.value,1)
  shop.threshold.toggle();run(shop.threshold,.5);assert.equal(doorway.value,shop.door.amount);assert.ok(doorway.value<1)
  enter(cafeGlow);assert.equal(doorway.value,0)
  run(shop.threshold,.2);assert.equal(doorway.value,0)
  assert.equal(indoors(at(0,-3),shopGlow),1);assert.equal(indoors(at(0,1),shopGlow),0);assert.equal(indoors(at(8,-3),shopGlow),0)
  assert.ok(indoors(at(0,-.6),shopGlow)>0 && indoors(at(0,-.6),shopGlow)<1)
  const {data,width,height}=shopShade().image,room=shopPlan.rooms[0]
  const shade=(u,v)=>data[Math.floor((v-room.far)/(room.near-room.far)*height)*width+Math.floor((u-room.left)/(room.right-room.left)*width)]
  assert.ok(shade(-2.95,-4.35)<shade(-.6,-3)*.75)
})

test('goods go on behind the glass, the open door shows the shop, and nothing gapes',t=>{
  const {shop,store,hit}=built(t,false)
  assert.match(hit([-.3,1.5,3],[-.3,1.5,-7]).name,/hoja/)
  // Between and under the things in the window the eye reaches the room behind.
  let deep=0,shown=0
  for(let u=-5.7;u<-2.5;u+=.08)for(let y=.35;y<2.5;y+=.08){
    const h=hit([u,y,3],[u,y,-8])
    assert.ok(h,`${u} ${y}`)
    if(h.v<-1)deep++;else shown++
  }
  assert.ok(deep>300 && shown>250,`${deep} ${shown}`)
  shop.threshold.toggle();run(shop.threshold,2)
  let back=0
  for(let u=-.95;u<1;u+=.1)for(let y=.1;y<2.6;y+=.1){const h=hit([u,y,3],[u,y,-8]);assert.match(h.name,/Tienda/);if(h.v<-5.5)back++}
  assert.ok(back>250,`${back}`)
  // From the middle of the room every line ends in the shop, except out through the door and the window.
  let out=0
  for(let i=0;i<1500;i++){
    const y=1-2*(i+.5)/1500,r=Math.sqrt(1-y*y),a=i*2.39996,du=Math.cos(a)*r,dv=Math.sin(a)*r,h=hit([-1.2,1.7,-3.4],[-1.2+du*20,1.7+y*20,-3.4+dv*20])
    if(h?.name.startsWith('Tienda'))continue
    out++
    const k=2.3/dv,u=-1.2+du*k,up=1.7+y*k
    assert.ok(dv>0 && up>0 && up<2.7 && (Math.abs(u)<1.12 || u>-5.87 && u<-2.41),`gap towards ${u} ${up}`)
  }
  assert.ok(out>10)
  // Without the room the front still shows no hole.
  store.show(false)
  for(let u=-5.8;u<1.05;u+=.09)for(let y=.05;y<3.4;y+=.09){const h=hit([u,y,3],[u,y,-8]);assert.ok(h && h.v>-.9,`${u} ${y} ${h?.v}`)}
})

test('the rest of the front and all other fronts stay as they are',()=>{
  const map=new Texture(),stone=new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
  const a=marketBuildings(stone),b=marketBuildings(stone,undefined,undefined,walkIn)
  assert.deepEqual(a.lights,b.lights)
  const list=g=>{const p=g.geometry.getAttribute('position'),out=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();out.set(k,(out.get(k)??0)+1)}return out}
  a.group.children.forEach((mesh,i)=>{
    if(i>1)return assert.deepEqual(mesh.geometry.getAttribute('position')?.array,b.group.children[i].geometry.getAttribute('position')?.array)
    const before=list(mesh),after=list(b.group.children[i])
    for(const [k,n] of before)if((after.get(k)??0)<n){
      const [x,y,z]=k.split(',').map(Number),u=c*(x-shopSite.x)-s*(z-shopSite.z),v=s*(x-shopSite.x)+c*(z-shopSite.z)
      // Only the shop's own part and the mass and back wall of the lot.
      assert.ok(Math.abs(u)<6.22 && v<.05 && (u<2.3 || v<-.8),`${u} ${y} ${v}`)
    }
  })
})

test('shelves stop the player, every aisle can be walked, and the way back leads to the same street',t=>{
  const {shop}=opened(t),player=createTraversal(bays,6.8,at(0,2.2))
  const go=(u,v,limit=6)=>{
    for(let i=0;i<limit*60;i++){
      const q=at(u,v),dx=q.x-player.feet.x,dz=q.z-player.feet.z,d=Math.hypot(dx,dz)
      if(d<.12)return true
      player.step(1/60,dx/d,dz/d)
      for(const f of [...shop.place.fixtures,...shop.place.walls])assert.ok(gap(f,player.feet)>=radius-1e-3,f.id)
    }
    return false
  }
  // Round the table, to the counter and out again.
  for(const p of [[0,.5],[0,-2.3],[-1.5,-3],[-4.5,-2.7],[-4.5,-5.6],[-1.4,-5.6],[-.1,-5],[0,-2.3],[0,2.2]])assert.ok(go(...p),`${p} from ${JSON.stringify(player.feet)}`)
  assert.ok(player.feet.y<.03)
  // Straight into each piece of furniture from the aisle.
  for(const f of shop.place.fixtures){Object.assign(player.feet,at(-1.4,-3.2),{y:floor});player.stop();const {u,v}=shop.place.local(f);go(u,v,2)}
})

test('a person in the way holds the door, and starting shut in still leaves a way out',t=>{
  const {shop}=opened(t),man={...at(-.4,-1),radius}
  shop.threshold.toggle();run(shop.threshold,3,[man])
  assert.ok(shop.door.held && shop.door.amount>0);assert.match(shop.threshold.offer(man).hint,/se cerrará/)
  for(const b of shop.door.blocks)assert.ok(gap(b,man)>=radius)
  run(shop.threshold,2);assert.equal(shop.door.amount,0)
  const player=createTraversal(bays,6.8,at(0,-2.4)),out=()=>{for(let i=0;i<150;i++){player.step(1/60,s,c);shop.threshold.step(1/60,[{...player.feet,radius}])}}
  out();assert.ok(shop.place.local(player.feet).v<-.4)
  // Too close to open: one step back frees it.
  shop.threshold.toggle();run(shop.threshold,1,[{...player.feet,radius}])
  if(shop.door.held){assert.match(shop.threshold.offer(player.feet).hint,/paso atrás/);for(let i=0;i<60;i++)player.step(1/60,-s,-c);run(shop.threshold,2,[{...player.feet,radius}])}
  assert.equal(shop.door.amount,1)
  out();assert.ok(shop.place.local(player.feet).v>.5)
})

test('the neighbours stay shut',t=>{
  const walk=()=>[-9,-6.6,-4.1,-1.75,1.75,3,4.1,5.5,8].map(u=>{
    const player=createTraversal(bays,6.8,at(u,2.5))
    for(let i=0;i<150;i++)player.step(1/60,-s,-c)
    return player.feet.z.toFixed(4)
  })
  const before=walk()
  opened(t)
  assert.deepEqual(walk(),before)
})

test('the camera stays under the beams and out of the walls',t=>{
  const {shop}=opened(t),{blocks}=createTraversal(bays,6.8)
  let inside=0
  for(const [u,v] of [[0,-.5],[0,-2.3],[-4.5,-2.7],[-4.4,-5.6],[-1.3,-5.7],[0,-5.2],[1.33,-5]])for(let turn=0;turn<16;turn++)for(const pitch of [0,160]){
    const camera=new PerspectiveCamera(65,16/9,.18),rig=followCamera(camera,blocks)
    rig.orbit(-turn*Math.PI/8/.005,pitch);rig.zoom(4000);rig.follow({...at(u,v),y:floor},1/60,true)
    const roof=shop.threshold.overhead(camera.position)
    if(roof!==undefined){inside++;assert.ok(camera.position.y<roof-.1,`${[u,v,turn]} ${camera.position.y} ${roof}`)}
    for(const b of blocks)if(b.top>camera.position.y)assert.ok(gap(b,camera.position)>=.1499,`${[u,v,turn]}`)
  }
  assert.ok(inside>120)
})

test('rain stays outside, fades with the door, and the plaza mirror rests in the shop',t=>{
  const {shop}=opened(t,false),stone=()=>{const m=new MeshStandardMaterial(),map=new Texture();Object.assign(m,{map,normalMap:map,roughnessMap:map,aoMap:map});return m}
  for(let u=-5.8;u<1.9;u+=.3)for(let v=-6.7;v<-.1;v+=.3){const p=at(u,v);assert.ok(clearance(p.x,p.z)<0)}
  const rain=createRain(new Scene(),stone(),new Mesh(new BufferGeometry(),stone()),false),hear=(u,v)=>{const p=at(u,v);return rain.audible(p.x,p.z)}
  rain.enable(true)
  const shut=hear(0,-3);assert.ok(shut>0 && shut<.25 && hear(0,4)===1)
  shop.threshold.toggle();run(shop.threshold,2);assert.ok(hear(0,-3)>shut*1.5)
  for(let v=2,before=hear(0,v);v>-5;v-=.02){const now=hear(0,v);assert.ok(Math.abs(now-before)<.04,`${v}`);before=now}
  const visible=pavingVisibility(new Matrix4(),currentThreshold),camera=new PerspectiveCamera(56,16/9,.25,1000)
  const look=(u,v,U,V)=>{const p=at(u,v),q=at(U,V);camera.position.set(p.x,1.8,p.z);camera.lookAt(q.x,1.4,q.z);camera.updateMatrixWorld(true);return visible(camera)}
  assert.equal(look(-1,-3,-1,-6),false);assert.equal(look(-1,-3,0,3),true)
  shop.threshold.toggle();run(shop.threshold,2)
  assert.equal(look(-1,-3,-4,0),true);assert.equal(look(-1,-5,1.8,-5),false)
})

test('a rider is told to walk in, and does not cross the landing',t=>{
  const {shop}=opened(t),ride=createRideControl(new Scene()),world=createTraversal(bays,6.8),line=shop.threshold.landing
  ride.attach(world.blocks)
  const bike=parkedBicycles[0],actor={reset(){},ride(){},root:new Object3D()}
  assert.ok(ride.mount({x:bike.x,y:.05,z:bike.z+.5},actor))
  for(let i=0;i<120;i++)ride.step(1/60,{drive:0,brake:0,steer:0},actor,true)
  Object.assign(ride.state,{...at(0,4),yaw:shopSite.yaw,speed:0})
  let told
  for(let i=0;i<240;i++){ride.step(1/60,{drive:1,brake:0,steer:0},actor,true);told??=ride.atDoor()}
  assert.match(told,/tienda/);assert.ok(gap(line,ride.state)>.4)
  Object.assign(ride.state,{x:10.5,z:-121.3,yaw:0,speed:0})
  assert.match(ride.atDoor()??'',/^$/)
})

test('the shop is light and builds the same every time',t=>{
  const count=({store})=>{let triangles=0,draws=0;const sizes=[];for(const g of [store.room,store.front])g.traverse(o=>{if(o.isMesh){draws++;triangles+=o.geometry.index.count/3;sizes.push([...o.geometry.getAttribute('position').array].reduce((a,b)=>a+b*b,0))}});return {triangles,draws,sizes}}
  const a=count(built(t)),b=count(built(t))
  assert.deepEqual(a,b)
  assert.ok(a.draws<=12 && a.triangles<50000,`${a.draws} draws ${a.triangles} triangles`)
})

test('distant streets rest only well inside a room, and come back before the door',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(),market=new Object3D(),avenue=new Object3D(),park=new Object3D(),church=new Object3D(),arcade=new Object3D()
  park.name='Jardines';church.name='Basílica Catedral de Arequipa';arcade.name='Flores'
  scene.add(market,avenue,park,church,arcade)
  let preparing=false
  scene.onBeforeRender=()=>{market.visible=avenue.visible=true}
  hideDistant(scene,camera,()=>preparing,market,[avenue])
  const look=(x,y,z)=>{camera.position.set(x,y,z);scene.onBeforeRender();return [market,avenue,park,church,arcade].map(o=>+o.visible).join('')}
  enter(cafeGlow)
  // The street wall of the cafe ends at Z -126.4.
  assert.equal(look(10.5,2,-120),'11111');assert.equal(look(10.5,2,-127.6),'11111')
  assert.equal(look(10.5,2,-127.8),'00010')
  // It comes back a little nearer to the door than it went, so standing there does not flicker.
  assert.equal(look(10.5,2,-127.4),'00010');assert.equal(look(10.5,2,-127.2),'11111');assert.equal(look(10.5,2,-127.6),'11111')
  assert.equal(look(10.5,9,-130),'11111');assert.equal(look(20,2,-130),'11111')
  preparing=true;assert.equal(look(10.5,2,-130),'11111');preparing=false
  enter(shopGlow)
  const p=at(-1,-4);assert.equal(look(p.x,2,p.z),'10001')
  enter(cafeGlow);assert.equal(look(10.5,2,-100),'11111')
})
