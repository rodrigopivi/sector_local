import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=p=>vite.ssrLoadModule('/src/'+p)
const j=await load('jerusalen/layout.ts'),mode=await load('jerusalen/mode.ts'),t=await load('traversal.ts'),{district}=await load('sanFrancisco/contracts.ts')
const {exits}=await load('barriers.ts'),rain=await load('rain.ts'),{createBicycle}=await load('vehicles/bicycle.ts'),{houses}=await load('jerusalen/build.ts'),{marketName}=await load('mercaderes/route.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const loop=[[188,-184.8],[187.3,-196],[187.4,-206],[189.2,-225],[189.6,-240],[191,-280],[191,-300],[189,-307.9],[150,-307.9],[110,-307.9],[90,-307.9],[66,-307.8],[66,-240],[66,-185],[110,-184.9],[150,-184.8],[186,-184.8]]

test('the new block is open, and both old rails are gone',()=>{
  assert.equal(mode.openedNorth,true)
  const ids=exits.map(e=>e.id)
  for(const id of ['jerusalen-2','ugarte-east'])assert.ok(!ids.includes(id),id)
  for(const id of ['san-jose','santa-marta','jerusalen-3'])assert.ok(ids.includes(id),id)
})
test('the ground meets Ugarte at its old rail, and the outline closes',()=>{
  for(let z=-312.2;z<-303.4;z+=.1){
    const a=district.height(j.ugarteStart-.001,z),b=j.height(j.ugarteStart+.001,z)
    assert.ok(Math.abs(a-b)<.02,`${z} ${a} ${b}`)
  }
  for(const w of j.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    assert.ok(j.inside(x+w.nx*.05,z+w.nz*.05)&&!j.inside(x-w.nx*.05,z-w.nz*.05),`${w.street} ${x} ${z}`)
  }
})
test('sidewalks and road keep their width, and only the doubtful corner is narrow',()=>{
  for(let z=-296;z<-196;z+=.5){
    const xs=[];for(let x=183;x<199;x+=.02)if(j.inside(x,z))xs.push(x)
    const west=j.kerbs.west(z)-xs[0],east=xs.at(-1)-j.kerbs.east(z),road=j.kerbs.east(z)-j.kerbs.west(z),tight=z> -209
    assert.ok(west>=(tight?.7:1.15)&&east>=(tight?.7:1.2),`${z} ${west.toFixed(2)} ${east.toFixed(2)}`)
    assert.ok(road>=(tight?3.85:3.9),`${z} ${road}`)
  }
  for(let x=93;x<182;x+=.5){
    const zs=[];for(let z=-316;z<-300;z+=.02)if(j.inside(x,z))zs.push(z)
    assert.ok(j.kerbs.north2(x)-zs[0]>=1.35&&zs.at(-1)-j.kerbs.south2(x)>=1.25,String(x))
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
      assert.ok(Math.abs(w.feet.y-y)<.06,`step at ${w.feet.x} ${w.feet.z}`)
      y=w.feet.y
    }
    assert.equal(i,way.length,`stopped at ${w.feet.x} ${w.feet.z}`)
  }
})
test('a bicycle rides the new loop both ways',()=>{
  const {blocks}=t.collisionLayout(bays,floor),ground=t.groundSampler()
  for(const path of [loop,[...loop].reverse()]){
    const bike=createBicycle({ground,blocks,start:{x:path[0][0],z:path[0][1],yaw:Math.atan2(path[0][0]-path[1][0],path[0][1]-path[1][1])}}),s=bike.state
    let i=1
    for(let k=0;k<60*400&&i<path.length;k++){
      const dx=path[i][0]-s.x,dz=path[i][1]-s.z
      if(Math.hypot(dx,dz)<3){i++;continue}
      const e=Math.atan2(Math.sin(Math.atan2(-dx,-dz)-s.yaw),Math.cos(Math.atan2(-dx,-dz)-s.yaw))
      bike.step(1/60,{drive:s.speed<3?1:0,brake:s.speed>4?.4:0,steer:Math.max(-1,Math.min(1,-e*2))})
      assert.ok(ground({x:s.x,z:s.z})!==undefined,`off the floor ${s.x} ${s.z}`)
      assert.ok(s.stopped===null,`${s.stopped} at ${s.x} ${s.z}`)
    }
    assert.equal(i,path.length,`stopped at ${s.x} ${s.z}`)
  }
})
test('both new rails hold a sprint jump',()=>{
  for(const [x,z,dx,dz] of [[200,-306,1,0],[190,-318,0,-1]]){
    const w=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<120;k++)w.step(1/30,dx,dz,true,k%20===4)
    assert.ok(j.inside(w.feet.x,w.feet.z),`${w.feet.x} ${w.feet.z}`)
  }
})
test('rain reaches the new streets and their joins, not the houses',()=>{
  for(let x=86;x<96;x+=.1)assert.ok(rain.clearance(x,-307.8)>1,`Ugarte ${x}`)
  for(const [x,z] of [[187.4,-200],[189.5,-240],[191,-280],[140,-307.8],[200,-306]])assert.ok(rain.clearance(x,z)>.5,`${x} ${z}`)
  for(const [x,z] of [[180,-240],[200,-240],[140,-298]])assert.ok(rain.clearance(x,z)<0,`${x} ${z}`)
})
test('every house on the new block stands on its line and knows its street',()=>{
  const mine=houses.filter(h=>['ugarte','jerusalen-2','santa-marta','jerusalen-3'].includes(h.street))
  assert.ok(mine.length>=24,String(mine.length))
  assert.equal(new Set(houses.map(h=>h.id)).size,houses.length)
  assert.equal(marketName(150,-308),'Calle Ugarte');assert.equal(marketName(190,-250),'Calle Jerusalén');assert.equal(marketName(202,-306),'Calle Santa Marta')
  assert.equal(marketName(187,-198),'Calle Jerusalén');assert.equal(marketName(150,-185),'Calle Moral');assert.equal(marketName(202,-184),'Calle San José')
})
