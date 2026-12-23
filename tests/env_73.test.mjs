import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=p=>vite.ssrLoadModule('/src/'+p)
const j=await load('jerusalen/layout.ts'),mode=await load('jerusalen/mode.ts'),t=await load('traversal.ts'),{district}=await load('sanFrancisco/contracts.ts')
const {exits}=await load('barriers.ts'),rain=await load('rain.ts'),{createBicycle}=await load('vehicles/bicycle.ts'),{houses}=await load('jerusalen/build.ts'),{marketName}=await load('mercaderes/route.ts')
test.after(()=>vite.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const loop=[[189,-307.9],[190,-320],[190.3,-345],[191.5,-368],[192,-396],[192.5,-420],[192,-429.7],[186,-429.7],[150,-429.7],[110,-429.7],[96,-431],[71,-431.5],[70,-400],[66,-330],[66,-308],[90,-307.9],[150,-307.9],[186,-307.9]]

test('the new block is open, and both old rails are gone',()=>{
  assert.equal(mode.openedZela,true)
  const ids=exits.map(e=>e.id)
  for(const id of ['jerusalen-3','zela-east'])assert.ok(!ids.includes(id),id)
  for(const id of ['san-jose','santa-marta','melgar'])assert.ok(ids.includes(id),id)
})
test('the ground meets Zela at its old rail, and the outline closes',()=>{
  for(let z=-435.9;z<-427.5;z+=.1){
    const a=district.height(j.zelaStart-.001,z),b=j.height(j.zelaStart+.001,z)
    assert.ok(Math.abs(a-b)<.02,`${z} ${a} ${b}`)
  }
  for(const w of j.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    assert.ok(j.inside(x+w.nx*.05,z+w.nz*.05)&&!j.inside(x-w.nx*.05,z-w.nz*.05),`${w.street} ${x} ${z}`)
  }
})
test('sidewalks and road keep their width',()=>{
  for(let z=-417;z<-316;z+=.5){
    const xs=[];for(let x=183;x<201;x+=.02)if(j.inside(x,z))xs.push(x)
    const west=j.kerbs.west(z)-xs[0],east=xs.at(-1)-j.kerbs.east(z),road=j.kerbs.east(z)-j.kerbs.west(z)
    assert.ok(west>=1.4&&east>=1.4&&road>=4.79,`${z} ${west.toFixed(2)} ${east.toFixed(2)} ${road}`)
  }
  for(let x=93;x<186;x+=.5){
    const zs=[];for(let z=-438;z<-420;z+=.02)if(j.inside(x,z))zs.push(z)
    assert.ok(j.kerbs.north3(x)-zs[0]>=1.55&&zs.at(-1)-j.kerbs.south3(x)>=1.55,`${x} ${(j.kerbs.north3(x)-zs[0]).toFixed(2)} ${(zs.at(-1)-j.kerbs.south3(x)).toFixed(2)}`)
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
// Jerusalén past Zela belongs to ENV_76.
test('the new rail holds a sprint jump',()=>{
  for(const [x,z,dx,dz] of [[200,-430,1,0]]){
    const w=t.createTraversal(bays,floor,{x,z})
    for(let k=0;k<120;k++)w.step(1/30,dx,dz,true,k%20===4)
    assert.ok(j.inside(w.feet.x,w.feet.z),`${w.feet.x} ${w.feet.z}`)
  }
})
test('rain reaches the new streets and their joins, not the houses',()=>{
  for(let x=86;x<98;x+=.1)assert.ok(rain.clearance(x,-431)>1,`Zela ${x}`)
  for(const [x,z] of [[190,-325],[191.5,-368],[192,-396],[192.5,-429],[140,-429.7],[202,-429]])assert.ok(rain.clearance(x,z)>.5,`${x} ${z}`)
  for(const [x,z] of [[180,-350],[203,-350],[140,-418],[140,-439]])assert.ok(rain.clearance(x,z)<0,`${x} ${z}`)
})
test('every house on the new block stands on its line and knows its street',()=>{
  const mine=houses.filter(h=>['zela','jerusalen-3','melgar','jerusalen-4'].includes(h.street))
  assert.ok(mine.length>=30,String(mine.length))
  assert.equal(new Set(houses.map(h=>h.id)).size,houses.length)
  for(const [x,z,name] of [[150,-430,'Calle Francisco de Zela'],[191,-370,'Calle Jerusalén'],[202,-429,'Calle Mariano Melgar'],[193,-440,'Calle Jerusalén'],[202,-306,'Calle Santa Marta'],[150,-308,'Calle Ugarte'],[190,-320,'Calle Jerusalén']])
    assert.equal(marketName(x,z),name,`${x} ${z}`)
})
