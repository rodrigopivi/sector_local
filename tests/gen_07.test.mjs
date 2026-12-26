// GEN_07 • One resident on the shared body: gaze, turning in place, gestures and disposal.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_07/test-cache',logLevel:'error'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const T=await server.ssrLoadModule('three/webgpu')
const {createResident,sharedFrom}=await load('residents/resident')
const L=await load('residentLooks')
const P=await load('pedestrians')
const M=await load('residents/model')
await server.close()

const {spec}=JSON.parse(readFileSync('content/fixtures/residents/keeper.json','utf8'))
const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
const sha=x=>createHash('sha256').update(x).digest('hex')

function materials(){
  const map=[new T.Texture(),new T.Texture()]
  const mats=map.map(m=>new T.MeshStandardMaterial({map:m}))
  const disposed=[]
  for(const x of [...mats,...map])x.dispose=()=>disposed.push(x)
  return {mats,map,disposed}
}
function keeper(spec,options){
  const {mats,map,disposed}=materials()
  const r=createResident(spec,{data,materials:mats},options)
  return {r,mats,map,disposed}
}

// Pose sampling --------------------------------------------------------------
const v=new T.Vector3(),q=new T.Quaternion()
function footVertices(r){
  const g=r.mesh.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,bones=r.mesh.skeleton.bones
  const feet=bones.map((b,i)=>b.name.startsWith('foot')?i:-1).filter(i=>i>=0)
  const out=feet.map(()=>[])
  for(let i=0;i<g.attributes.position.count;i++)for(let c=0;c<4;c++){
    const j=feet.indexOf(si.getComponent(i,c))
    if(j>=0 && sw.getComponent(i,c)>.5)out[j].push(i)
  }
  return out
}
function sample(r,verts){
  const bones=r.mesh.skeleton.bones
  const soles=verts.map(list=>{let lo=Infinity;for(const i of list){r.mesh.getVertexPosition(i,v);lo=Math.min(lo,v.y)}return lo})
  const ankles=bones.filter(b=>b.name.startsWith('foot')).map(b=>b.getWorldPosition(new T.Vector3()))
  const quats=bones.map(b=>b.getWorldQuaternion(new T.Quaternion()))
  return {soles,ankles,quats,state:r.state}
}
const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.dot(b))))
/** Run frames and report ground contact, foot slip, the largest per-frame bone
 * rotation (jump) and the largest change in that rotation between frames (kick):
 * a snap is a velocity discontinuity, which kick exposes even in fast gestures. */
function run(r,frames,each=()=>{},dt=1/60){
  const verts=footVertices(r),ground=r.root.getObjectByName('shadow').position.y-.004
  let prev=sample(r,verts),jump=0,kick=0,below=0,slip=0,lifted=0,both=0,steps=null
  for(let i=0;i<frames;i++){
    each(i)
    r.update(dt)
    const now=sample(r,verts)
    const turned=now.quats.map((x,j)=>angle(x,prev.quats[j]))
    jump=Math.max(jump,...turned)
    if(steps)kick=Math.max(kick,...turned.map((a,j)=>Math.abs(a-steps[j])))
    steps=turned
    now.state.feet.forEach((f,j)=>{
      if(f.planted && prev.state.feet[j].planted){
        below=Math.max(below,ground-now.soles[j])
        slip=Math.max(slip,Math.hypot(now.ankles[j].x-prev.ankles[j].x,now.ankles[j].z-prev.ankles[j].z))
      }else lifted++
    })
    if(now.state.feet.every(f=>!f.planted))both++
    prev=now
  }
  return {jump,kick,below,slip,lifted,both,last:prev}
}

// Tests ------------------------------------------------------------------------
test('existing pedestrians are unchanged (fingerprints from 18e42f2)',()=>{
  const pinned={looks: "cb0289b0e9ebe35cbd2cdbeca2d741f5d6923412ad90e737ac8a0028620663a6",
     crowd: "227b393d2bca901782647fdf960383167b74b607e9b3d88354e73670aae5794a",
     people: 130, geometry: [
    "a8d41362a12e3b706735c00cab85ad17b749c22255f11a4800205f9ced2a8148",
     "b628a269f2421683adc1dcdedd8957e648fd4bb439d032a6b59c543f2449f69e",
     "469c7f706cfb6899e44f8b0d670597c1441a3b977590e82b7530f18c1d59db52",
     "9e753544b80c391035e7d1f516d7dcd6f8033ed91178b60f198bc08e880032fa",
     "b502dd5fa498b45004ef2f0e9278d82613740c1e2a209b717ee42c4bbcd5b9ac"]}
  // The streets opened later added their people after these (ENV_69 to ENV_87).
  const crowd=P.crowdSimulation({market:true,west:true}).people.slice(0,pinned.people).map(p=>p.look)
  assert.equal(crowd.length,pinned.people)
  assert.equal(sha(JSON.stringify(L.looks(130,10))),pinned.looks)
  assert.equal(sha(JSON.stringify(crowd)),pinned.crowd)
  // Vertex attributes of five residents, repinned when ART_33 curled the fingers
  // and when CORE_27 dropped hidden vertices and packed the rest. Every drawn corner stayed the same.
  const attributes=g=>sha(Buffer.concat(Object.values(g.attributes).map(a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))))
  assert.deepEqual([0,7,40,95,129].map(i=>attributes(P.residentMesh(data,crowd[i]).geometry)),pinned.geometry)
})

test('the keeper borrows the crowd atlases, adds one skinned mesh and frees only its own resources',()=>{
  const {r,mats,map,disposed}=keeper(spec)
  assert.equal(r.mesh.material[0],mats[0])
  assert.equal(r.mesh.material[1],mats[1])
  const textures=new Set(),materialsSeen=new Set()
  r.root.traverse(o=>{for(const m of [o.material].flat().filter(Boolean)){materialsSeen.add(m);if(m.map)textures.add(m.map)}})
  assert.deepEqual([...textures],map)
  assert.equal(materialsSeen.size,3)  // two atlases and the own blob shadow
  assert.deepEqual(r.mesh.geometry.groups.map(g=>g.materialIndex),[0,1])
  let meshes=0;r.root.traverse(o=>{if(o.isMesh)meshes++})
  assert.equal(meshes,2)
  // Shared crowd materials from a loaded crowd.
  const crowd={meshes:[undefined,{material:mats}],root:new T.Group()}
  const blob=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());blob.name='shadows';crowd.root.add(blob)
  const borrowed=sharedFrom(crowd,data)
  assert.deepEqual([borrowed.materials[0],borrowed.materials[1],borrowed.shadow],[mats[0],mats[1],blob.material])
  assert.equal(sharedFrom({meshes:[],root:new T.Group()},data),undefined)
  const withShadow=createResident(spec,borrowed)
  assert.equal(withShadow.root.getObjectByName('shadow').material,blob.material)
  // Disposal: own geometry, skeleton and shadow; never the borrowed atlases.
  const scene=new T.Scene();scene.add(r.root)
  const events=[];r.mesh.geometry.addEventListener('dispose',()=>events.push('geometry'))
  r.root.getObjectByName('shadow').geometry.addEventListener('dispose',()=>events.push('shadow'))
  r.dispose();r.dispose()
  assert.deepEqual(events,['geometry','shadow'])
  assert.equal(r.root.parent,null)
  assert.deepEqual(disposed,[])
  const blobDisposed=[];blob.material.dispose=()=>blobDisposed.push(1)
  withShadow.dispose()
  assert.deepEqual(blobDisposed,[])
  r.update(1/60);r.reset()  // inert after disposal
})

test('a dress that does not fit the portrait is refused, and only adults are cast',()=>{
  const dress={outfit:'male_casualsuit05',shoes:'shoes01',hat:null,hair:'short02',style:'plain',top:0x6b4a35,bottom:0x2c3442}
  const cast=(portrait,change={})=>L.castLook({portrait},{...dress,...change},()=>.5,1.68)
  assert.equal(cast('28').height,1.68)
  for(const [field,change] of [['outfit',{outfit:'female_casualsuit01'}],['outfit',{outfit:'shoes01'}],['shoes',{shoes:'fedora01'}],['hat',{hat:'fedora01'}],['hair',{hair:'braid01'}],['top',{top:0xcc9a7f}],['style',{style:'stripes'}]])
    assert.throws(()=>cast('28',change),new RegExp('^Error: '+field+': '))
  assert.ok(cast('28',{hat:'fedora01',hair:null}))
  // Portrait 27 is 17 years old, and every garment fits.
  assert.throws(()=>cast('27',{outfit:'female_casualsuit01',hair:null}),/^Error: portrait: Adult residents need an adult portrait$/)
})

test('a scarf layer is owned and disposed with the keeper',()=>{
  const {r}=keeper({...spec,look:{...spec.look,style:'scarf'}})
  const layer=r.root.getObjectByName('scarf')
  assert.ok(layer)
  const events=[];layer.geometry.addEventListener('dispose',()=>events.push('geometry'));layer.material.addEventListener('dispose',()=>events.push('material'))
  r.dispose()
  assert.deepEqual(events.sort(),['geometry','material'])
})

test('grounded idle: soles stay on the pavement, the stance holds and the gaze is at eye height',()=>{
  const {r}=keeper(spec)
  const g=r.gaze()
  assert.equal(g.id,'keeper.pilot.gaze')
  assert.ok(Math.abs(g.y-spec.transform.y-1.58)<.05,'eyes of a person of 1.68 m: '+g.y)
  assert.ok(Math.hypot(g.x-spec.transform.x,g.z-spec.transform.z)<.15)
  const out=run(r,20*60)
  assert.equal(out.lifted,0,'no steps at rest')
  assert.ok(out.below<.008,'soles at most 8 mm into the pavement: '+out.below)
  assert.ok(out.slip<1e-4,'planted feet hold: '+out.slip)
  assert.ok(out.jump<.02,'idle motion is gentle: '+out.jump)
  assert.ok(Math.abs(out.last.state.yaw-spec.transform.yaw)<1e-9)
  const soles=out.last.soles.map(y=>y-spec.transform.y)
  assert.ok(soles.every(y=>y<.003 && y>-.008),'feet down: '+soles)
  // Idle actually moves (breath, glances) and the gaze follows the head.
  const later=r.gaze()
  assert.ok(Math.hypot(later.x-g.x,later.y-g.y,later.z-g.z)>.002)
  r.dispose()
})

test('turning in place: eyes lead, feet stay planted and step one at a time to the new facing',()=>{
  const {r}=keeper(spec)
  const t=spec.transform
  // A visitor to the keeper's front right: a glance only.
  r.attend({x:t.x-Math.sin(t.yaw+.3)*1.5,y:1.6,z:t.z-Math.cos(t.yaw+.3)*1.5})
  let out=run(r,120)
  assert.equal(out.lifted,0)
  assert.ok(Math.abs(out.last.state.yaw-t.yaw)<1e-9,'small offsets stay in the head and chest')
  // Behind the left shoulder: a full turn in place.
  const target={x:t.x-Math.sin(t.yaw-2.2)*1.4,y:1.55,z:t.z-Math.cos(t.yaw-2.2)*1.4}
  r.attend(target)
  out=run(r,4*60)
  const bearing=Math.atan2(-(target.x-t.x),-(target.z-t.z))
  assert.ok(Math.abs(Math.atan2(Math.sin(out.last.state.yaw-bearing),Math.cos(out.last.state.yaw-bearing)))<.01,'faces the visitor')
  assert.ok(out.lifted>0,'stepped')
  assert.equal(out.both,0,'never both feet in the air')
  assert.ok(out.slip<.012,'planted feet slip under 12 mm per frame: '+out.slip)
  assert.ok(out.below<.01,'soles within 1 cm: '+out.below)
  assert.ok(out.jump<.1 && out.kick<.03,'no snaps: '+out.jump+' '+out.kick)
  assert.ok(out.last.state.feet.every(f=>f.planted && f.lift===0),'settled on both feet')
  // Home: settles back to the authored facing with feet under the hips.
  r.attend(null)
  out=run(r,4*60)
  assert.ok(Math.abs(out.last.state.yaw-t.yaw)<1e-3)
  assert.equal(out.last.state.stepping,-1)
  r.dispose()
})

test('interruptions mid-turn and mid-step stay continuous; a lifted foot always lands',()=>{
  const {r}=keeper({...spec,gesture:'wave'})
  const t=spec.transform,at=a=>({x:t.x-Math.sin(t.yaw+a)*1.5,y:1.6,z:t.z-Math.cos(t.yaw+a)*1.5})
  r.attend(at(2.4))
  let worst=0,stepFrames=0,interruptedStep=false
  const out=run(r,8*60,i=>{
    // Change of mind at awkward moments: mid-turn, mid-step, during a wave, then dismissal.
    if(i===25)r.attend(at(-2.4))
    if(i===40)r.greet()
    if(r.state.stepping>=0){stepFrames++;if(!interruptedStep && i>60){interruptedStep=true;r.attend(at(.9));r.greet()}}
    if(i===200)r.attend(null)
    if(i===230)r.attend({x:NaN,y:0,z:0})
  })
  worst=out.kick
  assert.ok(interruptedStep && stepFrames>0)
  assert.ok(out.jump<.2,'largest per-frame bone rotation '+out.jump)
  assert.ok(worst<.03,'largest velocity change '+worst)
  assert.equal(out.both,0)
  assert.ok(out.below<.01)
  assert.ok(out.last.state.feet.every(f=>f.planted))
  assert.equal(out.last.state.gesture,-1,'wave finished')
  assert.ok(Math.abs(out.last.state.yaw-t.yaw)<1e-3,'invalid targets fall back to the authored facing')
  r.dispose()
})

test('gestures follow the given parameter and reduced motion damps them',()=>{
  const arm=(r)=>r.mesh.skeleton.bones.find(b=>b.name==='armR').getWorldPosition(new T.Vector3()).y
  const elbow=r=>r.mesh.skeleton.bones.find(b=>b.name==='elbowR').getWorldPosition(new T.Vector3()).y
  const peak=(gesture,reduced)=>{
    const {r}=keeper({...spec,gesture},{reduced:()=>reduced})
    run(r,30)
    const rest=elbow(r)
    r.greet()
    let top=-Infinity,started=r.state.gesture
    for(let i=0;i<180;i++){r.update(1/60);top=Math.max(top,elbow(r))}
    const end=r.state.gesture
    r.dispose()
    return {lift:top-rest,started,end}
  }
  const none=peak('none',false),wave=peak('wave',false),calm=peak('wave',true)
  assert.equal(none.started,-1)
  assert.ok(none.lift<.01)
  assert.ok(wave.started===0 && wave.end===-1)
  assert.ok(wave.lift>.15,'elbow raised '+wave.lift)
  assert.ok(calm.lift<wave.lift && calm.lift>.05)
  void arm
})

test('deterministic frames, reset replays a reload and zero time freezes the pose',()=>{
  const pose=r=>r.mesh.skeleton.bones.map(b=>[...b.position.toArray(),...b.quaternion.toArray()].map(x=>+x.toFixed(9))).join()
  const script=r=>{r.attend({x:120,y:1.6,z:-69});run(r,90);r.attend(null);run(r,200)}
  const a=keeper(spec).r,b=keeper(spec).r
  const first=pose(a)
  script(a);script(b)
  assert.equal(pose(a),pose(b))
  const end=pose(a)
  a.update(0);a.update(-1);a.update(NaN)
  assert.equal(pose(a),end)
  a.reset()
  assert.equal(pose(a),first)
  script(a)
  assert.equal(pose(a),end)
  a.dispose();b.dispose()
})

test('poses do not depend on global random state',()=>{
  const random=Math.random
  const pose=r=>r.mesh.skeleton.bones.map(b=>b.quaternion.toArray().map(x=>+x.toFixed(9))).join()
  let first,second
  try{
    // three.js draws object UUIDs from Math.random; poses must not care which values it gets.
    for(const value of [.125,.875]){
      Math.random=()=>value
      const {r}=keeper(spec)
      r.attend({x:120,y:1.6,z:-69});run(r,120);r.greet()
      const p=pose(r);r.dispose()
      if(first===undefined)first=p;else second=p
    }
  }finally{Math.random=random}
  assert.equal(first,second)
  const runtime=readFileSync('src/residents/resident.ts','utf8')
  assert.doesNotMatch(runtime,/Math\.random|document|window|Renderer|new Texture|Loader|fetch/)
})
