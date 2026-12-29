import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three/webgpu'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const {pellet,drop,enters,gun,solids,startled}=await load('cities/arequipa/pellets')
const {next,onGallery,pillar,way}=await load('cities/arequipa/gallery')
const {FLOCKS}=await load('cities/arequipa/flock')
const {flockSimulation,PAVING}=await load('pigeons')
const {createTraversal}=await load('traversal')
const {frontage,portalDimensions}=await load('portalStairs')
const {aimCamera}=await load('aimCamera')
const {feathers}=await load('feathers')
await server.close()

const plaza=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})
const eye={x:way.post.x,y:way.post.y+1.55,z:way.post.z}
const toward=(a,b)=>{const v=new Vector3(b.x-a.x,b.y-a.y,b.z-a.z).normalize();return {x:v.x,y:v.y,z:v.z}}
function fire(from,aim,{birds=[],people=[],blocks=[]}={},hz=60){
  const p=pellet(from,aim,()=>({birds,people,blocks}))
  let hit,n=0
  while(!hit&&n++<1000)hit=p.step(1/hz)
  return {hit,time:n/hz}
}
const bird=(x,z,state='ground',y=PAVING)=>({x,y,z,state,home:0})

test('the pellet takes time, is true at 50 m and falls beyond, at every frame rate',()=>{
  for(const range of [30,50,65,80])for(const hz of [20,60,144]){
    const from={x:0,y:9,z:0},target={x:range,y:9,z:0},p=pellet(from,toward(from,target),()=>({birds:[],people:[],blocks:[{x:range,z:0,w:.01,d:5,c:1,s:0,top:Infinity}]}))
    let hit,n=0
    while(!hit&&n++<500)hit=p.step(1/hz)
    assert.equal(hit.kind,'stone')
    assert.ok(Math.abs(9-hit.at.y-drop(range))<.03,range+' m at '+hz+' Hz: '+(9-hit.at.y))
  }
  assert.ok(Math.abs(drop(50))<1e-9)
  assert.ok(drop(80)>.3&&drop(80)<.6)
  const {time}=fire({x:0,y:3,z:0},toward({x:0,y:3,z:0},{x:60,y:PAVING,z:0}))
  assert.ok(time>.3&&time<.45,'a visible flight of '+time)
})

test('a bird is hit where the eye sees it, on the ground and in the air, but not a fallen one or its neighbour',()=>{
  const from={x:0,y:8,z:0},aim=z=>toward(from,{x:0,y:PAVING+.14+drop(Math.hypot(z,8)),z})
  assert.equal(fire(from,aim(45),{birds:[bird(1,45),bird(0,45)]}).hit.bird,1)
  assert.equal(fire(from,aim(45),{birds:[bird(.4,45)]}).hit.kind,'stone')
  for(const state of ['down','gone'])assert.equal(fire(from,aim(45),{birds:[bird(0,45,state)]}).hit.kind,'stone')
  assert.equal(fire(from,toward(from,{x:0,y:4,z:30}),{birds:[bird(0,30,'flee',3.86)]}).hit.kind,'bird')
  // The nearest thing on the way takes the pellet.
  const wall={x:0,z:20,w:1,d:.1,c:1,s:0,top:Infinity}
  assert.equal(fire(from,aim(45),{birds:[bird(0,45)],blocks:[wall]}).hit.kind,'stone')
  assert.equal(fire(from,aim(45),{birds:[bird(0,45)],blocks:[{...wall,top:2}]}).hit.kind,'bird')
  assert.equal(fire(from,{x:0,y:.4,z:1}).hit.kind,'gone')
})

test('blocks are entered through the side or the top, also when turned',()=>{
  const o={x:0,z:0,w:1,d:1,c:Math.SQRT1_2,s:Math.SQRT1_2,top:2}
  const at=(x,y,z)=>({x,y,z})
  assert.ok(Math.abs(enters(at(-3,1,0),at(3,1,0),o)-(3-Math.SQRT2)/6)<1e-9)
  assert.equal(enters(at(-3,2.5,0),at(3,2.5,0),o),undefined)
  assert.ok(Math.abs(enters(at(0,4,0),at(0,0,0),o)-.5)<1e-9)
  assert.equal(enters(at(-3,1,2),at(3,1,2),o),undefined)
  assert.equal(enters(at(2,1,2),at(3,1,3),o),undefined)
})

test('a pellet scares those in the open near it, and always whoever it strikes',()=>{
  const person=(id,x,sheltered=false)=>({id,x,y:PAVING,z:30,height:1.7,sheltered})
  const people=[person('near',1.5),person('far',6),person('inside',-1.5,true)],stone={kind:'stone',at:{x:0,y:PAVING,z:30}}
  assert.deepEqual(startled(people,stone),['near'])
  assert.deepEqual(startled(people,{kind:'gone',at:stone.at}),[])
  const from={x:6,y:8,z:0},{hit}=fire(from,toward(from,{x:6,y:1,z:30}),{people})
  assert.equal(hit.person,'far')
  assert.deepEqual(startled(people,hit),['far'])
  assert.deepEqual(startled([person('inside',0,true)],{kind:'person',person:'inside',at:stone.at}),['inside'])
  // From the gallery high above, nobody hears it strike the roof.
  assert.deepEqual(startled(people,{kind:'stone',at:{x:0,y:8,z:30}}),[])
})

test('the marker leads from the administrator to the railing, on foot and within half a minute',()=>{
  const walk=plaza(0,35),edge=frontage('Municipal'),seen=[]
  const lane=edge.local(way.stairs).x,turn=edge.local(way.landing).z
  // The marker shows the way. Between two of its places the player keeps to the stairs that are in view.
  const via={stairs:[edge.world(lane+2,2.5),edge.world(lane+2,-2),way.stairs],landing:[edge.world(lane,turn),way.landing],arcade:[way.arcade],rail:[way.post]}
  let time=0
  function to(p){
    for(let i=0;Math.hypot(p.x-walk.feet.x,p.z-walk.feet.z)>.35;i++){
      assert.ok(i<1200,'stuck at '+JSON.stringify(walk.feet)+' on the way to '+JSON.stringify(p))
      const d=Math.hypot(p.x-walk.feet.x,p.z-walk.feet.z)
      walk.step(1/60,(p.x-walk.feet.x)/d,(p.z-walk.feet.z)/d,true)
      time+=1/60
    }
  }
  for(let i=0;i<8&&!onGallery(walk.feet);i++){
    const place=next(walk.feet),name=Object.keys(way).find(k=>way[k]===place)
    seen.push(name)
    via[name].forEach(to)
  }
  assert.deepEqual(seen,['stairs','landing','arcade'])
  assert.equal(next(walk.feet),undefined)
  assert.ok(time<30,'took '+time)
  to(way.post)
  assert.ok(onGallery(walk.feet))
  assert.ok(!onGallery({x:0,y:PAVING,z:35})&&!onGallery({...way.post,y:PAVING})&&!onGallery({...way.post,y:13.6}))
})

test('from the marked arch nearly every bird can be hit in every place, and none lands by the administrator',()=>{
  const blocks=solids(plaza(0,35).blocks,pillar)
  for(const f of FLOCKS)for(const [x,z] of f.perches){
    let hits=0
    for(let i=0;i<60;i++){
      const r=2.2*Math.sqrt(i/60),b=bird(x+Math.cos(i*2.4)*r,z+Math.sin(i*2.4)*r)
      const range=Math.hypot(b.x-eye.x,b.z-eye.z)
      if(fire(eye,toward(eye,{x:b.x,y:b.y+.14+drop(range),z:b.z}),{birds:[b],blocks}).hit.kind==='bird')hits++
    }
    assert.ok(hits>=42,f.id+' at '+[x,z]+': '+hits+' of 60')
    assert.ok(Math.hypot(x+1.25,z-33.2)>gun.near+2.2,f.id+' lands by the administrator')
    for(let a=0;a<12;a++)assert.equal(plaza(x+Math.cos(a)*2.2,z+Math.sin(a)*2.2).feet.y,PAVING,f.id+' at '+[x,z])
  }
})

test('a bird falls, lies still and goes; its flock settles at another place; a cleared one stays away',()=>{
  const homes=[{x:0,z:18,radius:2.2,count:6},{x:-21,z:0,radius:2.2,count:5}],sim=flockSimulation({homes}),of=h=>sim.birds.filter(b=>b.home===h)
  const run=s=>{for(let i=0;i<s*60;i++)sim.update(1/60,null)}
  assert.ok(sim.drop(0,{x:0,z:17}))
  assert.equal(sim.drop(0,{x:0,z:17}),false)
  assert.equal(sim.birds[0].state,'down')
  homes[0].x=0;homes[0].z=26
  run(2.5)
  assert.equal(sim.birds[0].state,'gone')
  assert.equal(sim.birds[0].y,PAVING)
  assert.ok(of(1).every(b=>b.state==='ground'))
  run(25)
  assert.ok(of(0).slice(1).every(b=>b.state==='ground'&&Math.hypot(b.x,b.z-26)<=2.21))
  assert.equal(sim.birds[0].state,'gone')
  // In the air it drops to the paving.
  sim.alarm(1,-21,2)
  run(.7)
  const flying=sim.birds.findIndex(b=>b.home===1&&b.y>1)
  assert.ok(flying>=0&&sim.drop(flying,{x:0,z:0}))
  run(2)
  assert.equal(sim.birds[flying].y,PAVING)
  let keep=true
  sim.dismiss(1,{x:0,z:0},()=>keep)
  run(40)
  assert.ok(of(1).every(b=>b.state==='away'||b.state==='gone'))
  keep=false
  run(25)
  assert.equal(of(1).filter(b=>b.state==='ground').length,4)
})

test('the scope comes up from any view, zooms, follows the hands and leaves nothing behind',()=>{
  const camera=new PerspectiveCamera(65,1.6,.18,600),sight=aimCamera(camera,[]),feet={x:0,y:6.9,z:57}
  const step=(dt=1/60,snap=true)=>{camera.position.set(0,8.5,60);camera.rotation.set(-.2,0,0,'YXZ');return sight.apply(feet,0,-.2,dt,snap)}
  sight.allow('shoulder',true,{wide:16,narrow:5,ground:PAVING})
  assert.ok(sight.scoped&&!sight.aiming)
  sight.hold(true)
  assert.ok(sight.aiming&&sight.mode==='ots')
  step()
  assert.ok(Math.abs(camera.fov-16)<1e-9&&camera.position.x===feet.x&&camera.position.z===feet.z)
  // Zooming keeps the paving at the centre, far below the gallery.
  const centre=()=>{const d=camera.getWorldDirection(new Vector3());return d.multiplyScalar((PAVING-camera.position.y)/d.y).add(camera.position)}
  const before=centre(),slow=sight.sensitivity
  for(let i=0;i<30;i++)sight.zoom(-200)
  step()
  assert.ok(Math.abs(camera.fov-5)<1e-6)
  assert.ok(centre().distanceTo(before)<1e-6)
  assert.ok(sight.sensitivity<slow/2.5)
  sight.sway(.01,0)
  step()
  assert.ok(centre().x<before.x-.1,'the scope moves to the left')
  sight.sway(0,0)
  sight.toggleZoom();step()
  assert.ok(Math.abs(camera.fov-16)<1e-6)
  sight.hold(false)
  step()
  assert.equal(sight.mode,'third')
  assert.equal(camera.fov,65)
  // Without a scope everything is as before: the shoulder view has to be chosen first.
  sight.allow('shoulder',true)
  sight.hold(true)
  assert.ok(!sight.aiming&&!sight.scoped)
})

test('feathers fall, end and reuse their places',()=>{
  const f=feathers(30,()=>.5)
  assert.equal(f.mesh.visible,false)
  for(let i=0;i<5;i++)f.burst({x:0,y:.2,z:0},true,0x777777)
  f.burst({x:0,y:.2,z:0},false,0xffffff)
  assert.ok(f.flying&&f.mesh.visible)
  for(let i=0;i<240;i++)f.update(1/60)
  assert.ok(!f.flying&&!f.mesh.visible)
  f.dispose()
})
