import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('grau/layout.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),rain=await load('rain.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {houses}=await load('grau/build.ts'),{marketName}=await load('mercaderes/route.ts'),{grauRoutes,grauWalkers}=await load('grau/walkers.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
// Church square, lane, Puente Grau, Jerusalén and back by Zela.
const loop=[[9.5,-442],[9.2,-482],[7.6,-500],[6.6,-540],[6.5,-554.5],[30,-554.8],[90,-555.6],[150,-556],[188,-556.6],[195.2,-555],[194.7,-530],[194,-490],[193.3,-446],[193,-431],[180,-429.7],[100,-429.7],[70,-431],[40,-431.5],[9.5,-433.5],[9.5,-442]]

test('three new rails replace the two at the old ends',()=>{
  const ids=exits.map(e=>e.id)
  for(const id of ['tejada','jerusalen-5','ayacucho'])assert.ok(ids.includes(id),id)
  for(const id of ['jerusalen-4','puente-grau-east'])assert.ok(!ids.includes(id),id)
})
test('the outline closes, and every wall faces the street',()=>{
  for(const w of m.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    assert.ok(m.inside(x+w.nx*.05,z+w.nz*.05)&&!m.inside(x-w.nx*.05,z-w.nz*.05),`${w.street} ${x} ${z}`)
  }
})
test('the ground meets Jerusalén, and Tejada its street, without a step',()=>{
  const ground=t.groundSampler()
  for(let x=188.8;x<197.9;x+=.1)assert.ok(Math.abs(ground({x,z:-444.99})-ground({x,z:-445.01}))<.02,`x ${x} ${ground({x,z:-444.99})} ${ground({x,z:-445.01})}`)
  for(let x=57.2;x<60.8;x+=.4)for(let z=-565;z< -556;z+=.05)assert.ok(Math.abs(ground({x,z})-ground({x,z:z+.05}))<.02,`${x} ${z}`)
})
test('sidewalks and road keep their width',()=>{
  for(let x=29;x<188;x+=.5){
    const road=m.kerbs.south(x)-m.kerbs.north(x),s=m.wallAt('south',x)-m.kerbs.south(x)
    assert.ok(road>=4.4&&s>=1.5,`${x} ${s.toFixed(2)} ${road.toFixed(2)}`)
    if(x>55.5&&x<63)continue
    const n=m.kerbs.north(x)-m.wallAt('north',x)
    assert.ok(n>=1.55,`${x} ${n.toFixed(2)}`)
  }
  for(let z=-545;z<-445.5;z+=.5){
    const w=m.kerbs.west2(z)-m.wallAt('west',z,'jerusalen'),e=m.wallAt('east',z,'jerusalen')-m.kerbs.east2(z)
    assert.ok(w>=1.5&&e>=1.5,`${z} ${w.toFixed(2)} ${e.toFixed(2)}`)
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
      if(w.feet.z<-482||w.feet.x>100)assert.ok(Math.abs(w.feet.y-y)<.06,`step at ${w.feet.x} ${w.feet.z}`)
      y=w.feet.y
    }
    assert.equal(i,way.length,`stopped at ${w.feet.x} ${w.feet.z}`)
  }
})
test('a bicycle rides the new streets both ways',()=>{
  const {blocks}=t.collisionLayout(bays,floor),ground=t.groundSampler(),part=loop.slice(1,16)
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
  for(const [x,z,dx,dz] of [[59,-561,0,-1],[198,-566,0,-1],[207,-557.5,1,0],[194,-500,1,0],[194,-500,-1,0],[186,-556,0,1],[186,-556,0,-1],[203,-545,1,0],[100,-556,0,1]]){
    const w=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<120;k++)w.step(1/30,dx,dz,true,k%20===4)
    assert.ok(m.inside(w.feet.x,w.feet.z),`${w.feet.x} ${w.feet.z}`)
  }
})
test('rain reaches the streets and not the houses',()=>{
  for(const [x,z] of [[26,-555],[100,-556],[59,-564],[186,-556],[195,-557],[209,-557],[198,-569],[194,-500],[194,-446],[194,-444]])assert.ok(rain.clearance(x,z)>.5,`${x} ${z} ${rain.clearance(x,z)}`)
  for(const [x,z] of [[100,-540],[100,-566],[205,-500],[205,-535],[70,-566]])assert.ok(rain.clearance(x,z)<0,`${x} ${z} ${rain.clearance(x,z)}`)
})
test('streets have names, houses their own line, and residents free ground',()=>{
  for(const [x,z,name] of [[7,-520,'Calle San Francisco'],[100,-556,'Calle Puente Grau'],[59,-564,'Calle Tejada'],[194,-500,'Calle Jerusalén'],[198,-569,'Calle Jerusalén'],[209,-557,'Calle Ayacucho'],[195,-557,'Calle Puente Grau']])assert.equal(marketName(x,z)??(z>-501?'Calle Santa Catalina':undefined),name,`${x} ${z}`)
  assert.ok(houses.length>=50,String(houses.length));assert.equal(new Set(houses.map(h=>h.id)).size,houses.length)
  const {blocks}=t.collisionLayout(bays,floor)
  for(const [id,r] of Object.entries(grauRoutes))for(const [x,z] of r.points)for(const b of blocks){
    const dx=x-b.x,dz=z-b.z,u=Math.abs(dx*b.c-dz*b.s)-b.w,v=Math.abs(dx*b.s+dz*b.c)-b.d
    assert.ok(Math.max(u,v)>.32,`${id} ${x} ${z}`)
  }
  assert.ok(grauWalkers.length===15&&grauWalkers.every(w=>grauRoutes[w.route]))
})
