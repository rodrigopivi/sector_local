// GEN_04: stable identities, per-ID streams, family defaults, scenario
// overrides and anchor resolution against the GEN_02 measurements.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},logLevel:'silent'})
const load=path=>server.ssrLoadModule(path)
const {streamKey,streamSeed,stream,hash32,identity,STREAM_VERSION}=await load('/src/generative/identity.ts')
const {resolvePack,familyTable,toWorld,wrapYaw}=await load('/src/generative/resolve.ts')
const {validatePack,PackError}=await load('/src/generative/validate.ts')
const {marketFloor}=await load('/src/mercaderes/route.ts')
await server.close()

const read=path=>readFileSync(path,'utf8')
const json=path=>JSON.parse(read(path))
const families=json('content/fixtures/gen04/families.json')
const scenario=json('content/fixtures/gen04/scenario.json')
const vectors=json('content/fixtures/gen04/vectors.json')
const [arequipa]=json('content/fixtures/gen03/cities.json')
const revision2=read('content/fixtures/gen31/mercaderes.json')
const revision1=read('content/fixtures/gen01/mercaderes.json')
const gen02=json('tasks/evidence/GEN_02/reference.json')
const ground=(x,z)=>marketFloor(x,z)
const resolve=(text,options={})=>resolvePack(validatePack(text,arequipa),{families,ground,...options})
const byId=(list,id)=>list.find(e=>e.id===id)
function rejects(fn,code,at){
  assert.throws(fn,e=>{
    assert.ok(e instanceof PackError,String(e))
    assert.equal(e.code,code,e.message)
    if(at!==undefined)assert.equal(e.at,at)
    return true
  })
}
const close=(a,b,tol,label)=>assert.ok(Math.abs(a-b)<=tol,`${label}: ${a} vs ${b}`)

test('streams reproduce the published vectors, also in an independent Python implementation',()=>{
  assert.equal(vectors.streamVersion,STREAM_VERSION)
  for(const [text,h] of Object.entries(vectors.hash32))assert.equal(hash32(text),h)
  for(const v of vectors.vectors){
    assert.equal(streamKey(v.key).replaceAll('\0','\\0'),v.text)
    assert.equal(streamSeed(v.key),v.seed)
    const s=stream(v.key)
    assert.deepEqual([s.next(),s.next(),s.next(),s.next()],v.next)
    assert.equal(stream(v.key).float(),v.float)
    assert.equal(stream(v.key).int(10),v.int10)
  }
  const python=spawnSync('python3',['tasks/evidence/GEN_04/crosscheck.py'],{encoding:'utf8'})
  if(python.error)return // No Python on this host: the Node vectors above still hold.
  assert.equal(python.status,0,python.stderr)
  assert.match(python.stdout,/12 vectors, 3 hashes match/)
})

test('stream keys distinguish absent and zero seeds and depend only on their own fields',()=>{
  const key={generatorVersion:1,worldSeed:33,packId:'pilot.mercaderes',recordId:'bike.pilot',feature:'wear'}
  assert.notEqual(streamSeed(key),streamSeed({...key,seed:0}))
  assert.notEqual(streamSeed(key),streamSeed({...key,generatorVersion:2}))
  // An ID is opaque: a dot is part of it, never a separator.
  assert.notEqual(streamSeed({...key,recordId:'bike.pilot'}),streamSeed({...key,packId:'pilot.mercaderes.bike',recordId:'pilot'}))
  // Streams are private: interleaving does not perturb either one.
  const a=stream(key),b=stream({...key,feature:'paint'})
  const alone=[stream(key).next(),stream(key).next()]
  const solo=stream(key),pair=[solo.next(),solo.next()]
  const mixed=[a.next(),(b.next(),b.next(),a.next())]
  assert.deepEqual(mixed,pair)
  assert.equal(alone[0],pair[0])
  for(const bad of [{...key,worldSeed:-1},{...key,seed:2**32},{...key,seed:1.5},{...key,recordId:''},{...key,generatorVersion:0}])
    assert.throws(()=>streamSeed(bad),/Invalid/)
  const s=stream(key)
  for(let i=0;i<2000;i++){const f=s.float();assert.ok(f>=0 && f<1);const n=s.int(7);assert.ok(Number.isInteger(n)&&n>=0&&n<7)}
})

test('all five resolved revision 2 anchors match the GEN_02 measurements',()=>{
  const scene=resolve(revision2)
  const study=gen02.studies[2].anchors
  for(const id of ['market.north.pilot','shop.pilot.entry','shop.pilot.counter','shop.pilot.stand','keeper.pilot.gaze']){
    const a=byId(scene.anchors,id),g=study[id]
    // GEN_02 rounded positions to 1 mm and yaw to 0.1 mrad.
    close(a.x,g.x,6e-4,id+' x');close(a.y,g.y,6e-4,id+' y');close(a.z,g.z,6e-4,id+' z')
    if(id==='keeper.pilot.gaze')continue
    // The stand already carries its quarter-turn: compare with the bicycle yaw GEN_02 reported.
    close(a.yaw,id==='shop.pilot.stand'?g.bike.yaw:g.yaw,1e-4,id+' yaw')
    close(a.ground,g.ground,6e-4,id+' ground')
  }
  assert.equal(byId(scene.anchors,'keeper.pilot.gaze').ground,null)
  // Records take their anchor's resolved transform.
  const bike=byId(scene.records,'bike.pilot'),stand=byId(scene.anchors,'shop.pilot.stand')
  assert.deepEqual(bike.transform,{x:stand.x,y:stand.y,z:stand.z,yaw:stand.yaw})
  // Forward of the parked bicycle points east along the street.
  assert.ok(-Math.sin(bike.transform.yaw)>.99)
})

test('revision 1 stays a regression control: its yaw puts the shop anchors off the floor',()=>{
  rejects(()=>resolve(revision1),'ground')
  // With ground everywhere it resolves, behind the façade, exactly where GEN_02 found it.
  const scene=resolve(revision1,{ground:()=>-.01})
  for(const id of ['shop.pilot.entry','shop.pilot.counter','shop.pilot.stand']){
    const a=byId(scene.anchors,id),g=gen02.studies[0].anchors[id]
    close(a.x,g.x,6e-4,id+' x');close(a.z,g.z,6e-4,id+' z')
    assert.equal(marketFloor(a.x,a.z),undefined,id+' is inside the building')
  }
  // Same records, same identities and the same streams as revision 2.
  const two=resolve(revision2)
  for(const r of two.records){
    const one=byId(scene.records,r.id)
    assert.equal(one.identity.stable,r.identity.stable)
    assert.notEqual(one.identity.revision,r.identity.revision)
    assert.deepEqual(one.seeds,r.seeds)
  }
})

test('reordering declarations and inserting an unrelated resident change nothing that existed',()=>{
  const base=resolve(revision2)
  const pack=JSON.parse(revision2)
  pack.records.reverse()
  pack.catalog.anchors.reverse()
  pack.catalog.anchors.splice(2,0,{id:'npc.spot',frame:'local',owner:'shop.pilot',x:-5,y:0,z:-1.5,yaw:0,ground:'sample',clearanceM:.6})
  pack.records.splice(1,0,{kind:'resident',id:'npc.vendor',anchor:'npc.spot',family:'adult',seed:0,outfit:'keeper.standard',voice:'subtitles'})
  const scene=resolve(JSON.stringify(pack))
  for(const a of base.anchors)assert.deepEqual(byId(scene.anchors,a.id),a)
  for(const r of base.records)assert.deepEqual(byId(scene.records,r.id),r)
  const npc=byId(scene.records,'npc.vendor')
  assert.ok(npc && npc.seeds.face!==byId(scene.records,'keeper.pilot').seeds.face)
  assert.deepEqual(scene.records.map(r=>r.id),[...scene.records.map(r=>r.id)].sort())
})

test('defaults, instance values and allowlisted overrides apply in order, keeping zero and false',()=>{
  const plain=resolve(revision2)
  const shop=byId(plain.records,'shop.pilot'),bike=byId(plain.records,'bike.pilot'),keeper=byId(plain.records,'keeper.pilot')
  // The authored finish beats the family default; inherited defaults reach the step frame.
  assert.equal(shop.params.finish,'stone');assert.equal(shop.sources.finish,'instance')
  assert.equal(bike.params.stand,'kickstand');assert.equal(bike.sources.stand,'default')
  assert.equal(bike.params.lean,-.12)
  assert.equal(bike.params.rideable,false);assert.equal(bike.sources.rideable,'instance')
  assert.equal(keeper.params.idleLook,true);assert.equal(keeper.params.heightM,1.68)
  // Stock follows the authored seed through the published vectors.
  assert.equal(shop.seeds.stock,vectors.vectors[0].seed)

  const b=resolve(revision2,{scenario})
  assert.equal(b.scenario,'author.b')
  const p=id=>byId(b.records,id)
  assert.equal(p('shop.pilot').params.seed,8);assert.equal(p('shop.pilot').seeds.stock,vectors.vectors[1].seed)
  assert.equal(p('bike.pilot').params.lean,0);assert.equal(p('bike.pilot').sources.lean,'override')
  assert.equal(p('bike.pilot').params.basket,'none');assert.equal(p('bike.pilot').params.paint,'#6e1f1c')
  assert.equal(p('keeper.pilot').params.idleLook,false);assert.equal(p('keeper.pilot').params.gesture,'wave')
  assert.equal(p('shot.keeper').params.blendSeconds,0);assert.equal(p('shot.keeper').params.fovDegrees,52)
  // Overrides never move anything, and records they do not name are untouched.
  assert.deepEqual(b.anchors,plain.anchors)
  for(const id of ['talk.keeper','mission.greeting'])assert.deepEqual(p(id),byId(plain.records,id))
  assert.deepEqual(p('keeper.pilot').seeds,keeper.seeds)
})

test('overrides are rejected outside the allowlist, variants, ranges, formats and the revision',()=>{
  const at=(id,field)=>`/scenario/records/${id}/${field}`
  const run=records=>resolve(revision2,{scenario:{...scenario,records}})
  rejects(()=>run({'bike.pilot':{basket:'wicker'}}),'variant',at('bike.pilot','basket'))
  rejects(()=>run({'bike.pilot':{rideable:true}}),'override',at('bike.pilot','rideable'))
  rejects(()=>run({'bike.pilot':{paint:'#ZZZZZZ'}}),'format')
  rejects(()=>run({'bike.pilot':{lean:.5}}),'range')
  rejects(()=>run({'keeper.pilot':{heightM:'1.7'}}),'type')
  rejects(()=>run({'keeper.pilot':{heightM:undefined}}),'value')
  rejects(()=>run({'keeper.pilot':{anchor:'shop.pilot.entry'}}),'landmark')
  rejects(()=>run({'shop.pilot.counter':{x:0}}),'landmark')
  rejects(()=>run({'market.north.pilot':{yaw:0}}),'landmark')
  rejects(()=>run({'talk.keeper':{lines:[]}}),'landmark')
  rejects(()=>run({'nobody':{seed:1}}),'missing')
  rejects(()=>resolve(revision2,{scenario:{...scenario,contentVersion:1}}),'version','/scenario/contentVersion')
  rejects(()=>resolve(revision2,{scenario:{...scenario,packId:'harbor.delta'}}),'version')
  // An authored value outside the family's variants is caught too.
  const strict=families.map(f=>f.family==='base'?{...f,variants:{...f.variants,basket:['none']}}:f)
  rejects(()=>resolve(revision2,{families:strict}),'variant')
})

test('inheritance rejects cycles, missing parents and incompatible versions',()=>{
  const bike=(family,ext,more={})=>({kind:'bicycle',family,version:1,generator:1,...(ext?{extends:ext}:{}),...more})
  rejects(()=>familyTable([bike('a',{family:'b',version:1}),bike('b',{family:'a',version:1})],1),'cycle')
  rejects(()=>familyTable([bike('a',{family:'a',version:1})],1),'cycle')
  rejects(()=>familyTable([bike('a',{family:'c',version:1}),bike('b',{family:'a',version:1})],1),'missing')
  rejects(()=>familyTable([bike('a',null,{version:2}),bike('b',{family:'a',version:1})],1),'version','/families/1/extends/version')
  rejects(()=>familyTable([bike('a',null,{generator:2})],1),'version','/families/0/generator')
  rejects(()=>familyTable([bike('a'),bike('a')],1),'duplicate')
  rejects(()=>resolve(revision2,{families:families.filter(f=>f.kind!=='camera')}),'family')
  // Three levels merge parent first.
  const t=familyTable([bike('c',{family:'b',version:1},{defaults:{paint:'#000003'}}),
    bike('a',null,{defaults:{paint:'#000001',lean:0}}),bike('b',{family:'a',version:1},{defaults:{paint:'#000002',steer:.1}})],1)
  assert.deepEqual(t.get('bicycle/c').defaults,{paint:'#000003',lean:0,steer:.1})
})

test('a graded example resolves local frames, yaw, child anchors and ground height',()=>{
  // Ground rises 0.1 per metre east and falls 0.05 per metre south.
  const plane=(x,z)=>1+.1*x-.05*z
  const pack=JSON.parse(revision2)
  const set=(id,v)=>Object.assign(pack.catalog.anchors.find(a=>a.id===id),v)
  set('market.north.pilot',{x:10,y:0,z:20,yaw:Math.PI/2})
  set('shop.pilot.entry',{x:0,y:0,z:-2,yaw:0})
  set('shop.pilot.counter',{x:2,y:0,z:-3,yaw:0})
  set('shop.pilot.stand',{x:-1,y:0,z:-2,yaw:Math.PI/2})
  // A third level: a lamp on the bicycle, at an absolute height above it.
  pack.catalog.anchors.push({id:'bike.pilot.lamp',frame:'local',owner:'bike.pilot',x:0,y:1.1,z:-1,yaw:Math.PI/2,ground:'absolute',clearanceM:0})
  const scene=resolvePack(validatePack(JSON.stringify(pack),arequipa),{families,ground:plane})
  const expect={
    'market.north.pilot':[10,1,20,Math.PI/2],
    'shop.pilot.entry':[8,.8,20,Math.PI/2],
    'shop.pilot.counter':[7,.8,18,Math.PI/2],
    'keeper.pilot.gaze':[7,2.38,18,Math.PI/2],
    'shop.pilot.stand':[8,.75,21,Math.PI],
    'bike.pilot.lamp':[8,1.85,22,-Math.PI/2],
  }
  for(const [id,[x,y,z,yaw]] of Object.entries(expect)){
    const a=byId(scene.anchors,id)
    close(a.x,x,1e-12,id+' x');close(a.y,y,1e-12,id+' y');close(a.z,z,1e-12,id+' z');close(a.yaw,yaw,1e-12,id+' yaw')
  }
  assert.equal(byId(scene.anchors,'shop.pilot.stand').ground,plane(8,21))
  // Ground is sampled at the transformed point, and only there.
  const asked=[]
  resolvePack(validatePack(JSON.stringify(pack),arequipa),{families,ground:(x,z)=>{asked.push([x,z]);return plane(x,z)}})
  assert.equal(asked.length,pack.catalog.anchors.filter(a=>a.ground==='sample').length)
  rejects(()=>resolvePack(validatePack(JSON.stringify(pack),arequipa),{families,ground:(x,z)=>z>20.5?undefined:plane(x,z)}),'ground')
  // Transform helpers follow the contract formula and normalise yaw.
  const w=toWorld({x:0,z:0,yaw:Math.PI},{x:1,z:0,yaw:Math.PI})
  close(w.x,-1,1e-12,'x');close(w.z,0,1e-12,'z');close(w.yaw,0,1e-12,'yaw')
  assert.equal(wrapYaw(-Math.PI),Math.PI)
})

test('resolution is pure: frozen, repeatable, and never touches Math.random or the renderer',()=>{
  const random=Math.random
  Math.random=()=>{throw Error('Math.random used')}
  let a,b
  try{a=resolve(revision2,{scenario});b=resolve(revision2,{scenario})}finally{Math.random=random}
  assert.equal(Math.random,random)
  assert.deepEqual(a,b)
  assert.ok(Object.isFrozen(a) && Object.isFrozen(a.records[0].params) && Object.isFrozen(a.anchors[0]))
  for(const file of ['packages/gen-core/src/identity.ts','src/generative/identity.ts','src/generative/resolve.ts']){
    const source=read(file)
    assert.doesNotMatch(source,/from ['"]three|Math\.random\(|document\.|window\./,file)
  }
  const id=identity({cityId:'arequipa',id:'pilot.mercaderes',contentVersion:2},'keeper.pilot')
  assert.equal(id.stable,'["arequipa","pilot.mercaderes","keeper.pilot"]')
  assert.equal(id.revision,'["arequipa","pilot.mercaderes",2,"keeper.pilot"]')
})

// Review findings, 21 December 2026 (GEN_32 cross-check).
test('review 1: resource overrides must name a catalog resource of the right kind',()=>{
  const run=records=>resolve(revision2,{scenario:{...scenario,records}})
  const at='/scenario/records/keeper.pilot/outfit'
  rejects(()=>run({'keeper.pilot':{outfit:'stone'}}),'kind',at)
  rejects(()=>run({'keeper.pilot':{outfit:'unknown'}}),'missing',at)
  rejects(()=>run({'keeper.pilot':{outfit:'keeper.pilot'}}),'missing',at)
  // v1 requires every resource field, so a stale family default never reaches a record.
  const loose=families.map(f=>f.family==='adult'?{...f,defaults:{...f.defaults,voice:'radio'}}:f)
  const pack=JSON.parse(revision2)
  pack.records.push({kind:'resident',id:'npc.vendor',anchor:'shop.pilot.entry',family:'adult',seed:1,outfit:'keeper.standard',voice:'subtitles'})
  assert.ok(resolve(JSON.stringify(pack),{families:loose}))
  // Valid overrides still resolve to the declared resource.
  assert.equal(byId(run({'keeper.pilot':{outfit:'keeper.standard'}}).records,'keeper.pilot').params.outfit,'keeper.standard')
})

test('review 2: seed overrides are unsigned 32-bit integers, never null',()=>{
  const at='/scenario/records/shop.pilot/seed'
  for(const seed of [null,-1,1.5,'8',2**32,true])
    rejects(()=>resolve(revision2,{scenario:{...scenario,records:{'shop.pilot':{seed}}}}),'seed',at)
  for(const seed of [0,4294967295]){
    const shop=byId(resolve(revision2,{scenario:{...scenario,records:{'shop.pilot':{seed}}}}).records,'shop.pilot')
    assert.equal(shop.params.seed,seed)
    assert.equal(shop.seeds.stock,streamSeed({generatorVersion:1,worldSeed:33,packId:'pilot.mercaderes',recordId:'shop.pilot',feature:'stock',seed}))
  }
  // Null cannot replace a non-null value elsewhere either.
  rejects(()=>resolve(revision2,{scenario:{...scenario,records:{'keeper.pilot':{idleLook:null}}}}),'type','/scenario/records/keeper.pilot/idleLook')
  rejects(()=>resolve(revision2,{scenario:{...scenario,records:{'bike.pilot':{paint:null}}}}),'type')
})

test('review 3: an override for a record without a registered family is a PackError at the field',()=>{
  const without=families.filter(f=>f.kind!=='resident')
  rejects(()=>resolve(revision2,{families:without,scenario:{...scenario,records:{'keeper.pilot':{gesture:'wave'}}}}),
    'family','/scenario/records/keeper.pilot/gesture')
  rejects(()=>resolve(revision2,{families:without,scenario}),'family')
})

test('review 4: resolving never freezes or shares the caller\'s families, pack or scenario',()=>{
  const nested=structuredClone(families)
  const adult=nested.find(f=>f.family==='adult')
  adult.defaults.palette={skin:[.62,.45,.36],hair:['black']}
  adult.overridable.push('palette')
  const changes={...scenario,records:{...scenario.records,'keeper.pilot':{palette:{skin:[.5,.4,.3],hair:['grey']}}}}
  const before=JSON.stringify([nested,changes])
  const plain=resolve(revision2,{families:nested})
  const b=resolve(revision2,{families:nested,scenario:changes})
  assert.equal(Object.isFrozen(adult.defaults.palette),false)
  assert.equal(Object.isFrozen(adult.defaults.palette.skin),false)
  assert.equal(Object.isFrozen(changes.records['keeper.pilot'].palette),false)
  assert.equal(JSON.stringify([nested,changes]),before)
  const keeper=byId(plain.records,'keeper.pilot').params.palette
  assert.ok(Object.isFrozen(keeper) && Object.isFrozen(keeper.skin))
  assert.notEqual(keeper,adult.defaults.palette)
  assert.deepEqual(byId(b.records,'keeper.pilot').params.palette,{skin:[.5,.4,.3],hair:['grey']})
  // The caller may still edit its own defaults; resolved output keeps its copy.
  adult.defaults.palette.skin[0]=1
  assert.equal(keeper.skin[0],.62)
})
