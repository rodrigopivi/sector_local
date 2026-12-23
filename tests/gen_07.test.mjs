// GEN_07 • Persistent pilot shopkeeper: resident adapter, casting and runtime.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
// CORE_33: this file guards building code against a pinned older map, so load that map.
globalThis.location={search:'?jerusalen=off&moran=off&grau=off&interiors=off&north=off'}

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_07/test-cache',logLevel:'error'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const T=await server.ssrLoadModule('three/webgpu')
const {validatePack,PackError}=await load('generative/validate')
const {resolvePack}=await load('generative/resolve')
const {marketFloor}=await load('mercaderes/route')
const {bindResident,readCasting}=await load('generative/adapters/resident')
const {bindFrontage}=await load('generative/adapters/frontage')
const {conversation}=await load('generative/camera/pilot')
const {createResident,sharedFrom}=await load('residents/pilot')
const L=await load('residentLooks')
const P=await load('pedestrians')
const M=await load('residents/model')
await server.close()

const read=p=>JSON.parse(readFileSync(p,'utf8'))
const fixture=read('content/fixtures/gen31/mercaderes.json')
const city=read('content/fixtures/gen03/cities.json')[0]
const families=read('content/fixtures/gen04/families.json')
const casting=read('content/pilot/keeper.json')
const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
const sha=x=>createHash('sha256').update(x).digest('hex')
const MARKET={kind:'outfit',version:1,variant:'standard',source:{type:'registered',key:'keeper.market'}}

/** The revision 2 pack with the casting record, optionally changed. */
function packFor({change=p=>p,extra=[],policy=city}={}){
  const pack=structuredClone(fixture)
  pack.records=pack.records.map(r=>r.id===casting.record.id?structuredClone(casting.record):r)
  pack.catalog.resources.push({id:'keeper.market',...MARKET},...extra)
  const installed={...policy,resources:[...policy.resources,MARKET,...extra.map(({id,...r})=>r)]}
  return validatePack(JSON.stringify(change(pack)),installed)
}
const scenario=(pack,records)=>({id:'author.b',packId:pack.id,contentVersion:pack.contentVersion,records})
function bind(o={}){
  const pack=o.pack??packFor()
  const scene=resolvePack(pack,{families:o.families??families,ground:marketFloor,scenario:o.records?scenario(pack,o.records):undefined})
  return {pack,scene,spec:bindResident(pack,scene,'keeper.pilot',o.casting??casting,o.options??{gaze:true})}
}
const rejects=(fn,code,at)=>assert.throws(fn,e=>e instanceof PackError && e.code===code && (at===undefined || e.at===at),code+' '+(at??''))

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
const bufferHash=g=>sha(Buffer.concat(Object.values({...g.attributes,index:g.index}).map(a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))))
/** Stable identity of an assembled resident: look, geometry and rest skeleton. */
function fingerprint(spec){
  const {r}=keeper(spec)
  const bones=r.mesh.skeleton.bones.map(b=>b.position.toArray().map(v=>+v.toFixed(6)))
  const out={look:sha(JSON.stringify(spec.look)),geometry:bufferHash(r.mesh.geometry),bones:sha(JSON.stringify(bones)),
    identity:spec.identity.stable,seeds:spec.seeds}
  r.dispose()
  return out
}

// A fresh process prints the keeper's fingerprint for the reload test.
if(process.env.GEN07_FINGERPRINT){
  process.stdout.write(JSON.stringify(fingerprint(bind().spec)))
  process.exit(0)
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
test('the casting record is the measured revision 2 record and binds one adult keeper',()=>{
  assert.deepEqual(casting.record,fixture.records.find(r=>r.id==='keeper.pilot'))
  const {spec,scene}=bind()
  assert.equal(spec.id,'keeper.pilot')
  assert.equal(spec.anchor,'shop.pilot.counter')
  assert.equal(spec.portrait,'28')
  assert.deepEqual(spec.outfit,{resource:'keeper.standard',requested:'keeper.standard',worn:'keeper.standard',substituted:null})
  const counter=scene.anchors.find(a=>a.id==='shop.pilot.counter')
  assert.deepEqual(spec.transform,{x:counter.x,y:counter.y,z:counter.z,yaw:counter.yaw})
  assert.equal(spec.transform.y,marketFloor(counter.x,counter.z))
  assert.equal(spec.gaze.id,'keeper.pilot.gaze')
  assert.equal(spec.gaze.y,counter.y+1.58)
  assert.equal(spec.look.height,1.68)
  assert.deepEqual([spec.gesture,spec.idleLook],['none',true])
  assert.ok(Object.isFrozen(spec) && Object.isFrozen(spec.look) && Object.isFrozen(spec.look.shape))
  // GEN_06 still binds the same shop around the keeper.
  assert.equal(bindFrontage(scene).lookAt,spec.gaze)
})

test('identity survives crowd reorder, unrelated residents and a reload in a fresh process',()=>{
  const base=fingerprint(bind().spec)
  const shuffled=packFor({change:p=>{
    p.records.reverse();p.catalog.anchors.reverse();p.catalog.resources.reverse()
    p.catalog.anchors.push({id:'npc.spot',frame:'local',owner:'shop.pilot',x:-1,y:0,z:-1.6,yaw:0,ground:'sample',clearanceM:.6})
    p.records.unshift({kind:'resident',id:'npc.vendor',anchor:'npc.spot',family:'adult',seed:1,outfit:'keeper.market',voice:'subtitles'})
    return p
  }})
  assert.deepEqual(fingerprint(bind({pack:shuffled}).spec),base)
  // The other resident is a different person on the same assets.
  const scene=resolvePack(shuffled,{families,ground:marketFloor})
  const other=bindResident(shuffled,scene,'npc.vendor',casting)
  assert.notEqual(other.identity.stable,base.identity)
  assert.notDeepEqual(other.seeds,base.seeds)
  const fresh=JSON.parse(execFileSync(process.execPath,[fileURLToPath(import.meta.url)],
    {env:{...process.env,GEN07_FINGERPRINT:'1'},encoding:'utf8',maxBuffer:1<<20}))
  assert.deepEqual(fresh,base)
  // The record seed changes the body draw; the portrait and outfit stay.
  const reseeded=bind({pack:packFor({change:p=>{p.records.find(r=>r.id==='keeper.pilot').seed=7;return p}})}).spec
  assert.notEqual(reseeded.look.shape.proportions,bind().spec.look.shape.proportions)
  assert.equal(reseeded.portrait,'28')
})

test('existing pedestrians are unchanged (fingerprints from 18e42f2)',()=>{
  const pinned={looks: "cb0289b0e9ebe35cbd2cdbeca2d741f5d6923412ad90e737ac8a0028620663a6",
     crowd: "227b393d2bca901782647fdf960383167b74b607e9b3d88354e73670aae5794a",
     people: 130, geometry: [
    "a8d41362a12e3b706735c00cab85ad17b749c22255f11a4800205f9ced2a8148",
     "b628a269f2421683adc1dcdedd8957e648fd4bb439d032a6b59c543f2449f69e",
     "469c7f706cfb6899e44f8b0d670597c1441a3b977590e82b7530f18c1d59db52",
     "9e753544b80c391035e7d1f516d7dcd6f8033ed91178b60f198bc08e880032fa",
     "b502dd5fa498b45004ef2f0e9278d82613740c1e2a209b717ee42c4bbcd5b9ac"]}
  const crowd=P.crowdSimulation({market:true,west:true}).people.map(p=>p.look)
  assert.equal(crowd.length,pinned.people)
  assert.equal(sha(JSON.stringify(L.looks(130,10))),pinned.looks)
  assert.equal(sha(JSON.stringify(crowd)),pinned.crowd)
  // Vertex attributes of five residents, repinned when ART_33 curled the fingers
  // and when CORE_27 dropped hidden vertices and packed the rest. Every drawn corner stayed the same.
  const attributes=g=>sha(Buffer.concat(Object.values(g.attributes).map(a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))))
  assert.deepEqual([0,7,40,95,129].map(i=>attributes(P.residentMesh(data,crowd[i]).geometry)),pinned.geometry)
})

test('two registered outfits fit the same body; the second author selects one by data',()=>{
  const a=bind().spec,b=bind({records:{'keeper.pilot':{outfit:'keeper.market'}}}).spec
  assert.deepEqual(b.outfit,{resource:'keeper.market',requested:'keeper.market',worn:'keeper.market',substituted:null})
  for(const key of ['keeper.standard','keeper.market'])
    assert.deepEqual(L.misfits(L.FACES.find(f=>f.id==='28'),readCasting(casting).wardrobe.get(key)),[],key)
  assert.deepEqual([b.portrait,b.look.shape,b.look.face,b.look.height,b.identity],[a.portrait,a.look.shape,a.look.face,a.look.height,a.identity])
  assert.notEqual(a.look.outfit,b.look.outfit)
  const ka=keeper(a).r,kb=keeper(b).r
  // Same head: identical face-atlas group, different clothing.
  const head=r=>{const g=r.mesh.geometry,[group]=g.groups;return sha(JSON.stringify(Array.from(g.index.array.slice(group.start,group.start+group.count),i=>[g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.uv.getX(i)])))}
  assert.equal(head(ka),head(kb))
  assert.notEqual(bufferHash(ka.mesh.geometry),bufferHash(kb.mesh.geometry))
  ka.dispose();kb.dispose()
})

test('an unfitting dress wears the declared fallback, or is rejected in strict mode',()=>{
  const wrong={...casting,wardrobe:{...casting.wardrobe,'keeper.market':{...casting.wardrobe['keeper.market'],outfit:'female_casualsuit01'}}}
  const {spec}=bind({casting:wrong,records:{'keeper.pilot':{outfit:'keeper.market'}}})
  assert.equal(spec.outfit.worn,'keeper.standard')
  assert.equal(spec.look.outfit,'male_casualsuit05')
  assert.deepEqual(spec.outfit.substituted.map(m=>m.field),['outfit'])
  rejects(()=>bind({casting:wrong,records:{'keeper.pilot':{outfit:'keeper.market'}},options:{strict:true,gaze:true}}),'outfit','/records/keeper.pilot/outfit')
  const {fallback,...none}=wrong
  rejects(()=>bind({casting:none,records:{'keeper.pilot':{outfit:'keeper.market'}}}),'outfit')
  // A fallback that does not fit is a casting error, found before any binding.
  rejects(()=>readCasting({...wrong,fallback:'keeper.market'}),'outfit','/casting/wardrobe/keeper.market')
  // Garment and body rules.
  const face=L.FACES.find(f=>f.id==='28'),dress=readCasting(casting).wardrobe.get('keeper.standard')
  const fields=d=>L.misfits(face,{...dress,...d}).map(m=>m.field)
  assert.deepEqual(fields({hat:'fedora01'}),['hat'])
  assert.deepEqual(fields({hat:'fedora01',hair:null}),[])
  assert.deepEqual(fields({hair:'braid01'}),['hair'])
  assert.deepEqual(fields({outfit:'shoes01'}),['outfit'])
  assert.deepEqual(fields({shoes:'fedora01'}),['shoes'])
  assert.deepEqual(fields({top:0xcc9a7f}),['top'])
  assert.deepEqual(fields({style:'stripes'}),['style'])
  assert.deepEqual(L.misfits(L.FACES.find(f=>f.id==='17'),{...dress,outfit:'female_sportsuit01',hair:'long01'}).map(m=>m.field),[])
  assert.deepEqual(L.misfits(L.FACES.find(f=>f.id==='09'),{...dress,outfit:'female_sportsuit01',hair:'long01'}).map(m=>m.field),['outfit'])
  assert.deepEqual(L.misfits(L.FACES.find(f=>f.id==='40'),dress).map(m=>m.field),['portrait'])
})

test('casting and catalog errors are structured PackErrors at the field',()=>{
  const c=structuredClone(casting)
  rejects(()=>readCasting({...c,extra:1}),'unknown','/casting/extra')
  rejects(()=>readCasting({...c,cast:{portrait:'99'}}),'missing','/casting/cast/portrait')
  rejects(()=>readCasting({...c,cast:{portrait:'28',build:{reach:1}}}),'unknown','/casting/cast/build/reach')
  rejects(()=>readCasting({...c,cast:{portrait:'28',build:{weight:'heavy'}}}),'type','/casting/cast/build/weight')
  rejects(()=>readCasting({...c,wardrobe:{}}),'missing','/casting/wardrobe')
  rejects(()=>readCasting({...c,fallback:'keeper.none'}),'missing','/casting/fallback')
  rejects(()=>readCasting({...c,wardrobe:{a:{...c.wardrobe['keeper.standard'],top:'#ABCDEF'}}}),'format','/casting/wardrobe/a/top')
  rejects(()=>readCasting({...c,wardrobe:{a:{...c.wardrobe['keeper.standard'],style:'loud'}}}),'variant','/casting/wardrobe/a/style')
  rejects(()=>readCasting({...c,wardrobe:{a:{...c.wardrobe['keeper.standard'],cape:true}}}),'unknown','/casting/wardrobe/a/cape')
  rejects(()=>readCasting({...c,wardrobe:{a:{...c.wardrobe['keeper.standard'],hair:''}}}),'type','/casting/wardrobe/a/hair')
  // Registered outfit with no casting entry.
  const {'keeper.market':_,...standardOnly}=c.wardrobe
  rejects(()=>bind({casting:{...c,wardrobe:standardOnly},records:{'keeper.pilot':{outfit:'keeper.market'}}}),'missing','/records/keeper.pilot/outfit')
  // Wrong record, kind and scene.
  const {pack,scene}=bind()
  rejects(()=>bindResident(pack,scene,'keeper.none',casting),'missing','/records/keeper.none')
  rejects(()=>bindResident(pack,scene,'bike.pilot',casting),'kind','/records/bike.pilot')
  rejects(()=>bindResident({...pack,contentVersion:1},scene,'keeper.pilot',casting),'version')
  const noGaze=structuredClone(scene);noGaze.anchors=noGaze.anchors.filter(a=>a.id!=='keeper.pilot.gaze')
  rejects(()=>bindResident(pack,noGaze,'keeper.pilot',casting,{gaze:true}),'missing','/anchors/keeper.pilot.gaze')
  assert.equal(bindResident(pack,noGaze,'keeper.pilot',casting).gaze,null)
  const stray=structuredClone(scene);stray.anchors.find(a=>a.id==='keeper.pilot.gaze').ground=-.01
  rejects(()=>bindResident(pack,stray,'keeper.pilot',casting),'anchor','/anchors/keeper.pilot.gaze')
  const noStream=families.map(f=>f.kind==='resident'?{...f,streams:['body','face']}:f)
  rejects(()=>bind({families:noStream}),'missing','/records/keeper.pilot/seeds/idle')
  // GEN_04 still guards the resource kind and the override list.
  rejects(()=>bind({records:{'keeper.pilot':{outfit:'subtitles'}}}),'kind','/scenario/records/keeper.pilot/outfit')
  rejects(()=>bind({records:{'keeper.pilot':{voice:'subtitles'}}}),'override')
})

test('adult casting excludes a 17-year-old even when every garment fits',()=>{
  const dress={...casting.wardrobe['keeper.standard'],outfit:'female_casualsuit01',hair:null}
  const teen={...casting,cast:{portrait:'27'},wardrobe:{...casting.wardrobe,'keeper.standard':dress}}
  const face=L.FACES.find(f=>f.id===teen.cast.portrait)
  assert.equal(face.age,17)
  rejects(()=>bind({casting:teen}),'outfit','/casting/wardrobe/keeper.standard')
  const fit=readCasting({...teen,cast:undefined}).wardrobe.get('keeper.standard')
  assert.deepEqual(L.misfits(face,fit).map(m=>m.field),['portrait'])
  assert.deepEqual(L.misfits({...face,age:18},fit),[])
})

test('no cast: the face stream picks a fitting adult portrait deterministically',()=>{
  const {cast,...open}=casting
  const a=bind({casting:open}).spec,b=bind({casting:open}).spec
  assert.equal(a.portrait,b.portrait)
  const face=L.FACES.find(f=>f.id===a.portrait)
  assert.ok(face.sex===1 && face.age>=18)
  assert.equal(a.outfit.substituted,null)
})

test('the keeper borrows the crowd atlases, adds one skinned mesh and frees only its own resources',()=>{
  const {spec}=bind()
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

test('a scarf layer is owned and disposed with the keeper',()=>{
  const scarf={...casting,wardrobe:{...casting.wardrobe,'keeper.standard':{...casting.wardrobe['keeper.standard'],style:'scarf'}}}
  const {r}=keeper(bind({casting:scarf}).spec)
  const layer=r.root.getObjectByName('scarf')
  assert.ok(layer)
  const events=[];layer.geometry.addEventListener('dispose',()=>events.push('geometry'));layer.material.addEventListener('dispose',()=>events.push('material'))
  r.dispose()
  assert.deepEqual(events.sort(),['geometry','material'])
})

test('grounded idle: soles stay on the pavement, the stance holds and the gaze anchor matches the eyes',()=>{
  const {spec}=bind()
  const {r}=keeper(spec)
  const g=r.gaze()
  assert.equal(g.id,'keeper.pilot.gaze')
  assert.ok(Math.abs(r.eyeOffset)<.03,'eyes within 3 cm of the authored gaze: '+r.eyeOffset)
  assert.ok(Math.hypot(g.x-spec.gaze.x,g.y-spec.gaze.y,g.z-spec.gaze.z)<.15)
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
  const {spec}=bind()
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
  const {spec}=bind({records:{'keeper.pilot':{gesture:'wave'}}})
  const {r}=keeper(spec)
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

test('gestures follow the authored parameter and reduced motion damps them',()=>{
  const arm=(r)=>r.mesh.skeleton.bones.find(b=>b.name==='armR').getWorldPosition(new T.Vector3()).y
  const elbow=r=>r.mesh.skeleton.bones.find(b=>b.name==='elbowR').getWorldPosition(new T.Vector3()).y
  const peak=(gesture,reduced)=>{
    const {r}=keeper(bind({records:gesture?{'keeper.pilot':{gesture}}:undefined}).spec,{reduced:()=>reduced})
    run(r,30)
    const rest=elbow(r)
    r.greet()
    let top=-Infinity,started=r.state.gesture
    for(let i=0;i<180;i++){r.update(1/60);top=Math.max(top,elbow(r))}
    const end=r.state.gesture
    r.dispose()
    return {lift:top-rest,started,end}
  }
  const none=peak(undefined,false),wave=peak('wave',false),calm=peak('wave',true)
  assert.equal(none.started,-1)
  assert.ok(none.lift<.01)
  assert.ok(wave.started===0 && wave.end===-1)
  assert.ok(wave.lift>.15,'elbow raised '+wave.lift)
  assert.ok(calm.lift<wave.lift && calm.lift>.05)
  void arm
})

test('deterministic frames, reset replays a reload and zero time freezes the pose',()=>{
  const {spec}=bind()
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

test('the GEN_09 conversation shot takes the live keeper gaze',()=>{
  const {spec,scene}=bind()
  const {r}=keeper(spec)
  const t=spec.transform
  const feet={x:t.x-Math.sin(t.yaw)*1.3,y:t.y,z:t.z-Math.cos(t.yaw)*1.3}
  r.attend({x:feet.x,y:1.6,z:feet.z})
  run(r,60)
  const camera=new T.PerspectiveCamera(60,16/9,.1,500)
  camera.position.set(t.x-Math.sin(t.yaw)*4,1.8,t.z-Math.cos(t.yaw)*4);camera.lookAt(t.x,1.5,t.z);camera.updateMatrixWorld()
  const shot=conversation(camera,scene,[],{suspend:()=>()=>{},reducedMotion:true})
  assert.ok(shot)
  for(let i=0;i<5;i++){r.update(1/60);assert.equal(shot.update(1/60,feet,r.gaze()),true)}
  const g=r.gaze(),ahead=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion)
  const to=new T.Vector3(g.x,g.y,g.z).sub(camera.position).normalize()
  assert.ok(ahead.dot(to)>.99,'framed on the eyes')
  shot.complete()
  r.dispose()
})

test('binding never reads global random state; poses do not depend on it',()=>{
  const random=Math.random
  const pose=r=>r.mesh.skeleton.bones.map(b=>b.quaternion.toArray().map(x=>+x.toFixed(9))).join()
  let spec,first,second
  try{
    // The adapter is pure data.
    Math.random=()=>{throw new Error('global random')}
    spec=bind().spec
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
  const adapter=readFileSync('src/generative/adapters/resident.ts','utf8')
  assert.doesNotMatch(adapter,/from 'three|Math\.random|document|window/)
  const runtime=readFileSync('src/residents/pilot.ts','utf8')
  assert.doesNotMatch(runtime,/Math\.random|document|window|Renderer|new Texture|Loader|fetch/)
})
