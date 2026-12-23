import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('grau/layout.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),rain=await load('rain.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {houses}=await load('grau/build.ts'),{marketName}=await load('mercaderes/route.ts'),{grauRoutes,grauWalkers}=await load('grau/walkers.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
// Church square, lane, Puente Grau, Santa Catalina and back by Zela.
const loop=[[9.5,-442],[9.2,-482],[7.6,-500],[6.6,-540],[6.5,-554.5],[-20,-554.5],[-50,-555.5],[-59.5,-554],[-59.8,-520],[-58,-500],[-57,-480],[-57,-434],[-46,-431.5],[-10,-431.5],[9.5,-433.5],[9.5,-442]]

test('three new rails replace the one on Santa Catalina',()=>{
  const ids=exits.map(e=>e.id)
  for(const {id} of m.closures)assert.equal(ids.includes(id),id!=='puente-grau-west',id)
  assert.ok(!exits.some(e=>e.axis==='z'&&e.at===-501))
})
test('the outline closes, and every wall faces the street',()=>{
  for(const w of m.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    assert.ok(m.inside(x+w.nx*.05,z+w.nz*.05)&&!m.inside(x-w.nx*.05,z-w.nz*.05),`${w.street} ${x} ${z}`)
  }
})
test('the ground meets the park and Santa Catalina without a step',()=>{
  const ground=t.groundSampler()
  for(let x=5;x<11;x+=.2)assert.ok(Math.abs(ground({x,z:-483.88})-ground({x,z:-483.93}))<.02,`x ${x}`)
  for(let x=-63.2;x<-50.2;x+=.2)assert.ok(Math.abs(ground({x,z:-500.99})-ground({x,z:-501.01}))<.02,`x ${x} ${ground({x,z:-500.99})} ${ground({x,z:-501.01})}`)
})
test('sidewalks and road keep their width',()=>{
  for(let x=-81;x<24;x+=.5){
    if(x>-66.5&&x<-51)continue
    const n=m.kerbs.north(x)-m.wallAt('north',x),road=m.kerbs.south(x)-m.kerbs.north(x)
    assert.ok(n>=1.55&&road>=4.4,`${x} ${n.toFixed(2)} ${road.toFixed(2)}`)
    if(x>3.13&&x<10)continue
    const s=m.wallAt('south',x)-m.kerbs.south(x)
    assert.ok(s>=1.5,`${x} ${s.toFixed(2)}`)
  }
  for(let z=-549;z<-502.5;z+=.5){
    const w=m.kerbs.west(z)-m.wallAt('west',z),e=m.wallAt('east',z)-m.kerbs.east(z),road=m.kerbs.east(z)-m.kerbs.west(z)
    assert.ok(w>=1.5&&e>=1.5&&road>=4.9,`${z} ${w.toFixed(2)} ${e.toFixed(2)} ${road.toFixed(2)}`)
  }
  for(let z=-549;z<-484;z++)assert.ok(m.wallAt('east',z,true)-m.wallAt('west',z,true)>6.5)
})
test('the new loop can be walked both ways without a step',()=>{
  for(const way of [loop,[...loop].reverse()]){
    const w=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]})
    let i=1,y=w.feet.y
    for(let k=0;k<60*600&&i<way.length;k++){
      const dx=way[i][0]-w.feet.x,dz=way[i][1]-w.feet.z,d=Math.hypot(dx,dz)
      if(d<.5){i++;continue}
      w.step(1/60,dx/d,dz/d)
      if(w.feet.z<-482)assert.ok(Math.abs(w.feet.y-y)<.06,`step at ${w.feet.x} ${w.feet.z}`)
      y=w.feet.y
    }
    assert.equal(i,way.length,`stopped at ${w.feet.x} ${w.feet.z}`)
  }
})
test('a bicycle rides the new streets both ways',()=>{
  const {blocks}=t.collisionLayout(bays,floor),ground=t.groundSampler(),part=loop.slice(1,11)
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
test('rails and walls hold a sprint jump',()=>{
  for(const [x,z,dx,dz] of [[18,-554.5,1,0],[-58,-568,0,-1],[8,-500,1,0],[8,-500,-1,0],[7,-552,0,-1],[-58,-520,1,0],[-58,-520,-1,0]]){
    const w=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<120;k++)w.step(1/30,dx,dz,true,k%20===4)
    assert.ok(m.inside(w.feet.x,w.feet.z),`${w.feet.x} ${w.feet.z}`)
  }
})
test('rain reaches the streets and not the houses',()=>{
  for(const [x,z] of [[8,-482],[8,-484],[8,-520],[6,-550],[-20,-554.5],[-59,-555],[-59,-520],[-57,-501],[-57,-499],[20,-555],[-78,-555.5],[-58,-570]])assert.ok(rain.clearance(x,z)>.5,`${x} ${z} ${rain.clearance(x,z)}`)
  for(const [x,z] of [[-10,-530],[20,-530],[-40,-530],[-40,-566],[-72,-530],[20,-486]])assert.ok(rain.clearance(x,z)<0,`${x} ${z} ${rain.clearance(x,z)}`)
})
test('streets have names, houses their own line, and residents free ground',()=>{
  for(const [x,z,name] of [[7,-520,'Calle San Francisco'],[-20,-554,'Calle Puente Grau'],[-59,-555,'Calle Puente Grau'],[-59,-520,'Calle Santa Catalina'],[-59,-499,'Calle Santa Catalina'],[-58,-570,'Calle Santa Catalina'],[-78,-555,'Calle Puente Grau']])assert.equal(marketName(x,z)??(z>-501?'Calle Santa Catalina':undefined),name,`${x} ${z}`)
  assert.ok(houses.length>=18,String(houses.length));assert.equal(new Set(houses.map(h=>h.id)).size,houses.length)
  const {blocks}=t.collisionLayout(bays,floor)
  for(const [id,r] of Object.entries(grauRoutes))for(const [x,z] of r.points)for(const b of blocks){
    const dx=x-b.x,dz=z-b.z,u=Math.abs(dx*b.c-dz*b.s)-b.w,v=Math.abs(dx*b.s+dz*b.c)-b.d
    assert.ok(Math.max(u,v)>.32,`${id} ${x} ${z}`)
  }
  assert.ok(grauWalkers.length===15&&grauWalkers.every(w=>grauRoutes[w.route]))
})
