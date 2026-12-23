import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'})
const j=await vite.ssrLoadModule('/src/jerusalen/layout.ts')
const {opened}=await vite.ssrLoadModule('/src/jerusalen/mode.ts')
const {district}=await vite.ssrLoadModule('/src/sanFrancisco/contracts.ts')
const {streetLevel}=await vite.ssrLoadModule('/src/passageLayout.ts')
test.after(()=>vite.close())

test('Jerusalén is part of the ordinary map',()=>assert.equal(opened,true))
test('every wall faces open ground, with a house behind it',()=>{
  for(const w of j.walls){
    const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2
    assert.ok(j.inside(x+w.nx*.05,z+w.nz*.05),`${w.street} ${w.side} ${x} ${z}`)
    assert.ok(!j.inside(x-w.nx*.05,z-w.nz*.05))
  }
})
test('the ground joins both ends of the closed map',()=>{
  for(let x=181;x<193;x+=.5)assert.ok(Math.abs(j.height(x,j.start.z)-streetLevel)<.001,String(x))
  for(let z=-189.7;z<-180.9;z+=.1){
    const today=district.height(j.start.x-.001,z)
    assert.ok(Math.abs(today-j.height(j.start.x+.001,z))<.02,`${z} ${today} ${j.height(j.start.x+.001,z)}`)
  }
})
test('no step is higher than a kerb and no slope steeper than the streets in the game',()=>{
  for(let x=90.2;x<208;x+=.35)for(let z=-444.9;z<-82.2;z+=.35){
    const h=j.jerusalenFloor(x,z)
    if(h===undefined)continue
    for(const [u,v] of [[x+.05,z],[x,z+.05]]){
      const k=j.jerusalenFloor(u,v)
      if(k!==undefined)assert.ok(Math.abs(h-k)<=.1,`${x} ${z}`)
    }
  }
  assert.ok(Math.abs(j.street(-100)-j.street(-101))<.005)
})
test('both sidewalks and the road are wide enough all along',()=>{
  for(let z=-172;z<-84;z+=1){
    const xs=[];for(let x=179;x<198;x+=.02)if(j.inside(x,z))xs.push(x)
    const west=j.kerbs.west(z)-xs[0],east=xs.at(-1)-j.kerbs.east(z)
    assert.ok(west>=1.7&&east>=1.8,`${z} ${west.toFixed(2)} ${east.toFixed(2)}`)
    assert.ok(Math.abs(j.kerbs.east(z)-j.kerbs.west(z)-5.2)<.02)
  }
  for(let x=92;x<182;x+=1){
    const zs=[];for(let z=-196;z<-175;z+=.02)if(j.inside(x,z))zs.push(z)
    assert.ok(j.kerbs.north(x)-zs[0]>=1.4&&zs.at(-1)-j.kerbs.south(x)>=1.4,String(x))
  }
})

// The same modules again, with the switch on.
globalThis.location={search:'?play&jerusalen',href:'http://localhost/?play&jerusalen'}
const second=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'})
const load=p=>second.ssrLoadModule(p)
const t=await load('/src/traversal.ts'),mode=await load('/src/jerusalen/mode.ts')
// Jerusalén goes on to Puente Grau (ENV_76).
const {grauFloor}=await load('/src/grau/layout.ts')
const {crowdSimulation}=await load('/src/pedestrians.ts'),rain=await load('/src/rain.ts'),{createBicycle}=await load('/src/vehicles/bicycle.ts')
delete globalThis.location
test.after(()=>second.close())
const bays={Flores:15,Municipal:15,'San Agustín':15},floor=6.8
const {blocks}=t.collisionLayout(bays,floor),ground=t.groundSampler()
const west=[[179,-66],[181.6,-84],[182.2,-112],[182.9,-148],[184.4,-174]],east=[[190,-67],[190.6,-84],[190.3,-106],[191,-120],[192.6,-148],[193.9,-174]]
const paths={
  'west sidewalk and the plaza side of Moral':[...west,[180,-179.6],[150,-180],[118,-179.6],[95,-181],[88,-181.7],[67,-183]],
  'east sidewalk and the far side of Moral':[...east,[193.4,-181],[193,-187.7],[186,-190.4],[156,-190.8],[151,-188.8],[142,-188.7],[136,-190.6],[114,-188.7],[93,-188.7],[88,-189],[67,-187]],
  road:[[186,-65],[186,-90],[186,-120],[187,-150],[188,-184.8],[150,-184.8],[100,-185],[70,-185]],
}
test('open: both sidewalks and the road can be walked end to end, both ways',()=>{
  assert.equal(mode.opened,true)
  for(const [name,path] of Object.entries(paths))for(const way of [path,[...path].reverse()]){
    const w=t.createTraversal(bays,floor,{x:way[0][0],z:way[0][1]})
    let i=1,y=w.feet.y
    for(let k=0;k<60*400&&i<way.length;k++){
      const dx=way[i][0]-w.feet.x,dz=way[i][1]-w.feet.z,d=Math.hypot(dx,dz)
      if(d<.5){i++;continue}
      w.step(1/60,dx/d,dz/d)
      assert.ok(Math.abs(w.feet.y-y)<.06,`${name}: step at ${w.feet.x} ${w.feet.z}`)
      y=w.feet.y
    }
    assert.equal(i,way.length,`${name}: stopped at ${w.feet.x} ${w.feet.z}`)
  }
})
test('open: nobody runs or jumps through a wall or a rail',()=>{
  for(let x=91;x<207;x+=6.9)for(let z=-443;z<-84;z+=6.9){
    if(!j.inside(x,z)||j.clearance(x,z)<.5)continue
    for(let a=0;a<8;a++){
      const w=t.createTraversal(bays,floor,{x,z})
      for(let k=0;k<150;k++)w.step(1/20,Math.cos(a*Math.PI/4),Math.sin(a*Math.PI/4),true,k%25===0)
      const {x:u,z:v}=w.feet
      assert.ok(j.inside(u,v)||grauFloor(u,v)!==undefined||u<91.3||v>-83,`${x} ${z} ${a}: ${u} ${v}`)
    }
  }
})
test('open: a bicycle rides Mercaderes to San Francisco and back',()=>{
  const way=paths.road
  for(const path of [way,[...way].reverse()]){
    const yaw=Math.atan2(path[0][0]-path[1][0],path[0][1]-path[1][1])
    const bike=createBicycle({ground,blocks,start:{x:path[0][0],z:path[0][1],yaw}}),s=bike.state
    let i=1
    for(let k=0;k<60*240&&i<path.length;k++){
      const dx=path[i][0]-s.x,dz=path[i][1]-s.z
      if(Math.hypot(dx,dz)<3.5){i++;continue}
      const e=Math.atan2(Math.sin(Math.atan2(-dx,-dz)-s.yaw),Math.cos(Math.atan2(-dx,-dz)-s.yaw))
      bike.step(1/60,{drive:s.speed<3.5?1:0,brake:s.speed>4.5?.4:0,steer:Math.max(-1,Math.min(1,-e*2))})
      assert.ok(ground({x:s.x,z:s.z})!==undefined,`off the floor ${s.x} ${s.z}`)
      assert.ok(s.stopped===null,`${s.stopped} at ${s.x} ${s.z}`)
    }
    assert.equal(i,path.length,`stopped at ${s.x} ${s.z}`)
  }
})
test('open: residents walk the four new sidewalks clear of the walls',()=>{
  const sim=crowdSimulation({west:true,market:true}),mine=sim.people.filter(p=>p.route?.startsWith('jerusalen-'))
  assert.equal(mine.length,26)
  for(let k=0;k<60*60;k++){
    sim.update(1/60)
    if(k%20===0)for(const p of mine){
      assert.ok(j.inside(p.x,p.z)&&j.clearance(p.x,p.z)>.3,`${p.route} ${p.x} ${p.z}`)
      assert.ok(j.fromRoad(p.x,p.z)>-.15,`${p.route} on the road ${p.x} ${p.z}`)
    }
  }
})
test('open: rain reaches the street, not the houses',()=>{
  // No dry strip where the two old rails stood.
  for(let x=86;x<95;x+=.1)assert.ok(rain.clearance(x,-185)>1,`Moral ${x}`)
  for(let z=-86;z<-78;z+=.1)assert.ok(rain.clearance(186,z)>1&&rain.clearance(191.6,z)>.3,`Jerusalén ${z}`)
  for(const [x,z] of [[186,-100],[191.4,-76],[150,-185],[188,-184]])assert.ok(rain.clearance(x,z)>.5,`${x} ${z}`)
  for(const [x,z] of [[178,-100],[196,-100],[150,-174]])assert.ok(rain.clearance(x,z)<0,`${x} ${z}`)
})
