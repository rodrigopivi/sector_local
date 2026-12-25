// GEN_42 • Semantic character actions: resolver, shared clips and resident adapter.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createServer} from 'vite'
import {readRigMap} from '../tools/generative/rigs/rigmap.mjs'
import {rigBody} from '../tools/generative/rigs/retarget.mjs'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_42/test-cache',logLevel:'error'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const T=await server.ssrLoadModule('three/webgpu')
const {validatePack}=await load('generative/validate')
const {resolvePack}=await load('generative/resolve')
const {marketFloor}=await load('mercaderes/route')
const {bindResident}=await load('generative/adapters/resident')
const {createResident}=await load('residents/pilot')
const {SceneSession}=await server.ssrLoadModule('gen-core')
const {exchange}=await load('generative/dialogue/pilot')
const {pilotLedger,pilotObjective}=await load('generative/mission/pilot')
const M=await load('residents/model')
const A=await load('generative/motion/actions/resolve')
const {clipRegistry}=await load('generative/motion/actions/library')
const R=await load('generative/motion/actions/resident')
await server.close()

const read=p=>JSON.parse(readFileSync(p,'utf8'))
const HOME='content/fixtures/gen41/'
const doc=read('content/fixtures/gen42/motion.json'),casting=read('content/pilot/keeper.json')
const pack=validatePack(readFileSync('content/fixtures/gen31/mercaderes.json','utf8'),read('content/fixtures/gen03/cities.json')[0])
const families=read('content/fixtures/gen04/families.json')
const scene=resolvePack(pack,{families,ground:marketFloor})
const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
const change=f=>{const d=structuredClone(doc);f(d);return JSON.stringify(d)}
const text=JSON.stringify(doc)
const styled=(style,greet)=>change(d=>{for(const r of d.requests)r.style=style;if(greet)d.styles[style].greet.clips={[greet]:1}})
const choose=t=>A.resolveMotion(A.readMotion(t),scene)
const files=async file=>new Uint8Array(readFileSync(HOME+file))
const registry=(edit=f=>f)=>clipRegistry(()=>edit(files))

function resident(gesture='wave'){
  const spec={...bindResident(pack,scene,'keeper.pilot',casting,{gaze:true}),gesture}
  return createResident(spec,{data,materials:[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]})
}
async function mount(t=text,{reg=registry(),actor=resident(),session=new SceneSession(),options}={}){
  const draft={}
  const ticket=await session.prepare(draft,[async(d,scope)=>{
    d.motion=await R.prepareMotion(t,scene,reg,scope)
    scope.defer(()=>actor.dispose())
    d.performer=d.motion.bind(actor,options)
  }])
  assert.equal(ticket.activate(),true)
  return {...draft,actor,reg,session}
}
const bones=a=>a.mesh.skeleton.bones
const pose=a=>bones(a).flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
const apart=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
const turned=(a,b)=>Math.max(...bones(a).map((x,i)=>x.quaternion.angleTo(bones(b)[i].quaternion)))
const place=a=>{const b=bones(a).find(b=>b.name==='root');return [...a.root.position.toArray(),...b.position.toArray(),...b.quaternion.toArray()]}
function run(m,seconds,{dt=1/60,speed=0,each=()=>{}}={}){for(let i=0,n=Math.round(seconds/dt);i<n;i++){m.performer.update(dt,speed*dt);each(i*dt+dt)}}

test('bad references and versions are refused before anything loads or changes',async()=>{
  const cases=[
    ['action','/requests/0/action',d=>d.requests[0].action='sit'],
    ['action','/requests/0/action',d=>d.requests[0].action='constructor'],
    ['action','/styles/warm/dance',d=>d.styles.warm.dance=d.styles.warm.greet],
    ['missing','/requests/0/anchor',d=>d.requests[0].anchor='shop.pilot.nowhere'],
    ['anchor','/requests/1/anchor',d=>delete d.requests[1].anchor],
    ['rig','/rig',d=>d.rig.id='player.v1'],
    ['rig','/rig',d=>d.rig.rigMapVersion=2],
    ['style','/requests/2/style',d=>d.requests[2].style='angry'],
    ['style','/requests/2/style',d=>delete d.styles.warm.walk],
    ['style','/styles/warm/walk/tempo',d=>d.styles.warm.walk.tempo=[1,1.1]],
    ['style','/styles/warm/greet/tempo',d=>d.styles.warm.greet.tempo=[1,3]],
    ['style','/styles/warm/greet/gain',d=>d.styles.warm.greet.gain=[1,.6]],
    ['style','/styles/warm/greet/clips/greet.wave',d=>d.styles.warm.greet.clips['greet.wave']=0],
    ['limit','/styles/warm/greet/clips',d=>d.styles.warm.greet.clips={}],
    ['limit','/requests',d=>d.requests=Array.from({length:65},(_,i)=>({...d.requests[2],id:'r'+i}))],
    ['version','/motionVersion',d=>d.motionVersion=2],
    ['version','/library/version',d=>d.library.version=2],
    ['version','/contentVersion',d=>d.contentVersion=3],
    ['version','/packId',d=>d.packId='pilot.other'],
    ['missing','/requests/0/actor',d=>d.requests[0].actor='nobody'],
    ['kind','/requests/0/actor',d=>d.requests[0].actor='shop.pilot'],
    ['duplicate','/requests/1/id',d=>d.requests[1].id=d.requests[0].id],
    ['unknown','/requests/0/run',d=>d.requests[0].run='alert(1)'],
  ]
  const live=await mount(),{reg,session}=live,loads=reg.stats.loads
  for(const [code,at,edit] of cases){
    const draft={}
    await assert.rejects(session.prepare(draft,[async(d,scope)=>{d.motion=await R.prepareMotion(change(edit),scene,reg,scope)}]),
      e=>e.code===code&&e.at===at||assert.fail(`expected ${code} ${at}, got ${e.code} ${e.at} ${e.message}`))
    assert.equal(draft.motion,undefined)
    assert.equal(session.current.performer,live.performer)
  }
  assert.equal(reg.stats.loads,loads)
  assert.throws(()=>A.readMotion(text.replace('"motionVersion":1','"motionVersion":1,"motionVersion":1')),e=>e.code==='duplicate')
  await session.dispose()
})

test('a clip for the wrong kind of action, or a library for another rig, is refused',async()=>{
  await assert.rejects(mount(change(d=>d.styles.reserved.greet.clips={'move.walk':1})),e=>e.code==='action'&&e.at==='/styles/reserved/greet/clips/move.walk')
  const altered=edit=>registry(f=>async file=>{
    if(!file.endsWith('.json'))return f(file)
    const m=JSON.parse(new TextDecoder().decode(await f(file)));edit(m);return new TextEncoder().encode(JSON.stringify(m))
  })
  for(const [code,edit] of [['rig',m=>m.rig.id='player.v1'],['version',m=>m.clipVersion=2]])
    await assert.rejects(mount(text,{reg:altered(edit)}),e=>(e.cause??e).code===code)
})

test('a choice depends on its own request only',()=>{
  const base=choose(text)
  assert.deepEqual(base.map(r=>r.id),['keeper.greet','keeper.turn','keeper.walk'])
  assert.ok(Object.isFrozen(base)&&base.every(Object.isFrozen))
  const shuffled=change(d=>{
    d.requests.reverse()
    d.styles=Object.fromEntries(Object.entries(d.styles).reverse().map(([k,v])=>[k,{...v,greet:{...v.greet,clips:Object.fromEntries(Object.entries(v.greet.clips).reverse())}}]))
  })
  assert.deepEqual(choose(shuffled),base)
  const more=choose(change(d=>d.requests.unshift({id:'a.first',actor:'keeper.pilot',action:'greet',style:'reserved'})))
  assert.deepEqual(more.filter(r=>r.id!=='a.first'),base)
  // Pack records in another order give the same scene choices.
  const other=resolvePack({...pack,records:[...pack.records].reverse()},{families,ground:marketFloor})
  assert.deepEqual(A.resolveMotion(A.readMotion(text),other),base)
  // Editing the gain range moves neither the clip nor the tempo.
  const g=choose(change(d=>d.styles.warm.greet.gain=[.5,.6])).find(r=>r.id==='keeper.greet')
  assert.deepEqual([g.clip,g.tempo],[base[0].clip,base[0].tempo]);assert.notEqual(g.gain,base[0].gain)
})

test('two data-only styles deliver the same actions differently within their ranges',()=>{
  const many=style=>choose(change(d=>d.requests=Array.from({length:64},(_,i)=>({id:'hello.'+i,actor:'keeper.pilot',action:'greet',style}))))
  const [reserved,warm]=['reserved','warm'].map(many),share=(l,c)=>l.filter(r=>r.clip===c).length/l.length
  assert.ok(share(warm,'greet.wave')>.6&&share(warm,'greet.bow')>.1);assert.ok(share(reserved,'greet.bow')>.6&&share(reserved,'greet.wave')>.1)
  for(const [l,s] of [[reserved,'reserved'],[warm,'warm']])for(const r of l)for(const k of ['tempo','gain']){const [a,b]=doc.styles[s].greet[k];assert.ok(r[k]>=a&&r[k]<=b)}
  for(const style of ['reserved','warm'])for(const r of choose(styled(style)))if(r.action!=='greet')assert.equal(r.tempo,1)
  // A gesture's stream is not one of the resident's own.
  const seeds=scene.records.find(r=>r.id==='keeper.pilot').seeds
  assert.deepEqual(Object.keys(seeds).sort(),['body','face','idle'])
})

test('greeting is the same at every frame rate and leaves no residue',async()=>{
  const ends=[]
  for(const dt of [1/30,1/60,1/120]){
    const seen=[],m=await mount(styled('warm','greet.wave'),{options:{onMarker:x=>seen.push(x.name)}}),twin=resident()
    const before=place(m.actor),p=m.performer.play('keeper.greet');assert.equal(p.clip,'greet.wave')
    assert.equal(m.performer.play('keeper.greet'),null) // already greeting
    run(m,1.2,{dt});for(let t=0;t<1.2-1e-9;t+=dt)twin.update(dt)
    assert.ok(turned(m.actor,twin)>1,'the wave raises an arm')
    // Legs are the resident's own throughout.
    for(const [i,b] of bones(m.actor).entries())if(/^(hips|thigh|shin|foot)/.test(b.name))assert.ok(b.quaternion.angleTo(bones(twin)[i].quaternion)<1e-9)
    ends.push(bones(m.actor).find(b=>b.name==='armR').quaternion.clone())
    run(m,4,{dt});for(let i=0;i<Math.round(4/dt);i++)twin.update(dt)
    assert.equal(p.active,false);assert.ok(apart(pose(m.actor),pose(twin))<1e-12);assert.deepEqual(place(m.actor),before)
    assert.deepEqual(seen,['raised','lowering'])
    await m.session.dispose()
  }
  assert.ok(Math.max(ends[0].angleTo(ends[1]),ends[1].angleTo(ends[2]))<.02)
})

test('navigation alone moves a walk and the clip never moves the actor',async()=>{
  const stride=[]
  for(const dt of [1/30,1/60,1/120]){
    const seen=[],m=await mount(text,{options:{onMarker:x=>seen.push(x.name)}}),twin=resident(),before=place(m.actor)
    assert.equal(m.performer.walks('keeper.walk'),true)
    const walking=m.performer.play('keeper.walk')
    run(m,1,{dt});for(let i=0;i<Math.round(1/dt);i++)twin.update(dt)
    assert.ok(apart(pose(m.actor),pose(twin))<1e-12,'no travel, no walk');assert.deepEqual(seen,[])
    for(const bad of [NaN,-5,Infinity,-Infinity]){m.performer.update(dt,bad);twin.update(dt)}
    run(m,3,{dt,speed:1.3});assert.deepEqual(place(m.actor),before)
    stride.push(bones(m.actor).filter(b=>/thigh|shin/.test(b.name)).map(b=>b.quaternion.clone()))
    {const c=walking.contact;assert.ok(c.weight===1&&(c.L||c.R))}
    assert.ok(seen.length>=4&&seen.every((n,i)=>i===0||n!==seen[i-1]))
    // Navigation stops, so the stride blends back to standing.
    run(m,1,{dt});for(let i=0;i<Math.round(4/dt);i++)twin.update(dt)
    assert.ok(apart(pose(m.actor),pose(twin))<1e-12)
    walking.stop();run(m,.3,{dt});assert.equal(walking.contact,null)
    await m.session.dispose()
  }
  for(const s of [stride[0],stride[2]])s.forEach((q,i)=>assert.ok(q.angleTo(stride[1][i])<.03))
})

test('a turn keeps the resident’s own heading and steps, both ways, and adds the arms',async()=>{
  const side=async(x,z)=>{
    const m=await mount(),t=structuredClone(doc),yaw=m.actor.state.yaw,b=bones(m.actor)[0].position
    // An anchor at a chosen bearing from the keeper.
    const moved={...scene,anchors:scene.anchors.map(a=>a.id==='shop.pilot.stand'?{...a,x:b.x-Math.sin(yaw+x)*z,z:b.z-Math.cos(yaw+x)*z}:a)}
    await m.session.dispose()
    const session=new SceneSession(),actor=resident(),twin=resident(),d={}
    const ticket=await session.prepare(d,[async(d,s)=>{d.performer=(await R.prepareMotion(JSON.stringify(t),moved,registry(),s)).bind(actor)}]);ticket.activate()
    const p=d.performer.play('keeper.turn'),a=moved.anchors.find(a=>a.id==='shop.pilot.stand');twin.attend({x:a.x,y:actor.gaze().y,z:a.z})
    let most=0,heading=0,legs=0;const lower=a=>bones(a).filter(b=>/^(hips|thigh|shin|foot)/.test(b.name)).flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
    for(let i=0;i<300;i++){d.performer.update(1/60);twin.update(1/60);heading=Math.max(heading,Math.abs(actor.state.yaw-twin.state.yaw));most=Math.max(most,turned(actor,twin));legs=Math.max(legs,apart(lower(actor),lower(twin)))}
    return {p,most,heading,legs,end:turned(actor,twin),yaw:Math.abs(actor.state.yaw-yaw)}
  }
  for(const angle of [Math.PI/2,-Math.PI/2,1.2,-2,3]){
    const r=await side(angle,3)
    assert.equal(r.p.clip,'move.turn.left',String(angle));assert.ok(r.most>.15,'arms '+r.most);assert.ok(r.heading<1e-9&&r.legs<1e-9,'heading and steps stay with the resident')
    assert.ok(r.end<.05,'ends in the resident’s own stance '+r.end);assert.equal(r.p.active,false)
  }
  for(const angle of [.4,-.4]){const r=await side(angle,3);assert.equal(r.p.clip,null);assert.match(r.p.reason,/angle/);assert.ok(r.most<.05)}
})

test('a marker has no way to advance an objective',async()=>{
  const objective=pilotObjective(pack,pilotLedger(),()=>()=>{}),zone=objective.state().zone,seen=[]
  objective.dispatch({type:'enter',zone})
  const before=objective.state(),accepted=[]
  const m=await mount(styled('warm','greet.wave'),{options:{onMarker:x=>{seen.push(x);accepted.push(objective.dispatch(x))}}})
  m.performer.play('keeper.greet');run(m,4)
  m.performer.play('keeper.walk');run(m,3,{speed:1.3})
  assert.ok(seen.length>4);assert.ok(accepted.every(v=>v===false));assert.deepEqual(objective.state(),before)
  assert.ok(seen.every(x=>Object.isFrozen(x)&&!('type' in x)))
  await m.session.dispose()
})

test('dialogue owns its cues: once per line, stopped on advance, and first in line',async()=>{
  const talk=structuredClone(pack.records.find(r=>r.kind==='dialogue'))
  const lines=[0,1].map(i=>({...talk.lines[0],id:'line.'+i,speaker:'keeper.pilot'}));lines[0].gesture='wave';delete lines[1].gesture
  const spoken={...pack,records:pack.records.map(r=>r.kind==='dialogue'?{...talk,lines}:r)}
  const m=await mount(styled('warm','greet.wave'));let asked=0,p
  const e=exchange(spoken,{dialogue:talk.id,attempt:Symbol()},{label:()=>'',dispatch(){},gesture(){asked++;p=m.performer.play('keeper.greet');return ()=>p?.stop()}},()=>{},()=>{})
  run(m,.8);assert.equal(asked,1);assert.equal(p.active,true)
  e.advance('line.0');assert.equal(p.active,false);p.stop()
  // The largest turn of any joint in one frame while blending out.
  let last=bones(m.actor).map(b=>b.quaternion.clone()),jump=0
  run(m,.4,{each(){const now=bones(m.actor).map(b=>b.quaternion.clone());jump=Math.max(jump,...now.map((q,i)=>q.angleTo(last[i])));last=now}})
  assert.ok(jump<.3,'fade step '+jump);assert.equal(asked,1);e.dispose()
  // The resident's own gesture wins over a clip, and a clip will not start over it.
  p=m.performer.play('keeper.greet');run(m,.5);m.actor.greet();run(m,.05);assert.equal(p.active,false)
  assert.equal(m.performer.play('keeper.greet'),null)
  await m.session.dispose()
})

test('reduced motion makes gestures smaller and eases when it changes',async()=>{
  const reach=async reduced=>{
    const m=await mount(styled('warm','greet.wave'),{options:{reduced}}),twin=resident();m.performer.play('keeper.greet')
    run(m,1.2);for(let i=0;i<72;i++)twin.update(1/60)
    const i=bones(m.actor).findIndex(b=>b.name==='armR'),a=bones(m.actor)[i].quaternion.angleTo(bones(twin)[i].quaternion);await m.session.dispose();return a
  }
  const full=await reach(()=>false),less=await reach(()=>true)
  assert.ok(Math.abs(less/full-.6)<.02,`${less/full}`)
  let low=false;const m=await mount(styled('warm','greet.wave'),{options:{reduced:()=>low}});m.performer.play('keeper.greet');run(m,1.2)
  const arm=bones(m.actor).find(b=>b.name==='armR'),q=arm.quaternion.clone();low=true;m.performer.update(1/60);assert.ok(q.angleTo(arm.quaternion)<.12)
  await m.session.dispose()
})

test('a bow keeps its hand on the chest in every style and under reduced motion',async()=>{
  const hand=async(style,reduced)=>{
    const m=await mount(styled(style,'greet.bow'),{options:{reduced:()=>reduced}}),r=m.performer.play('keeper.greet'),{tempo}=m.motion.requests.find(r=>r.id==='keeper.greet')
    assert.equal(r.clip,'greet.bow');run(m,Math.round(1.15/tempo*60)/60);m.actor.root.updateMatrixWorld(true)
    const b=n=>bones(m.actor).find(b=>b.name===n),wrist=b('chest').worldToLocal(b('elbowR').localToWorld(new T.Vector3(0,-.25,0))),lean=2*Math.acos(b('chest').quaternion.w)
    await m.session.dispose();return {wrist,lean}
  }
  const full=await hand('warm',false)
  for(const [s,r] of [['reserved',false],['warm',true],['reserved',true]]){const h=await hand(s,r);assert.ok(h.wrist.distanceTo(full.wrist)<.012,`${s} ${r} ${h.wrist.distanceTo(full.wrist)}`);assert.ok(h.lean<full.lean*.9)}
})

test('missing or damaged clips leave the resident’s own motion',async()=>{
  const damaged=f=>async file=>{const b=await f(file);if(file.endsWith('.bin'))b[500]^=1;return b}
  const absent=()=>async()=>{throw Error('HTTP 404')}
  const notJson=()=>async()=>new TextEncoder().encode('<!doctype html>')
  const escape=f=>async file=>{const m=JSON.parse(new TextDecoder().decode(await f('library.json')));m.pack.file='../secret.bin';return new TextEncoder().encode(JSON.stringify(m))}
  const unknown=change(d=>{for(const a of Object.values(d.styles.warm))a.clips={'greet.none':1}})
  for(const [t,edit] of [[text,damaged],[text,absent],[text,notJson],[text,escape],[unknown,f=>f]]){
    const m=await mount(t,{reg:registry(edit)}),twin=resident()
    assert.deepEqual([...m.motion.fallbacks.keys()],['keeper.greet','keeper.turn','keeper.walk'])
    assert.equal(m.performer.walks('keeper.walk'),false)
    const p=m.performer.play('keeper.greet');assert.equal(p.clip,null);assert.ok(p.reason);twin.greet()
    assert.equal(m.performer.play('keeper.walk').clip,null)
    run(m,1.5,{speed:1.3});for(let i=0;i<90;i++)twin.update(1/60)
    assert.ok(m.actor.state.gesture>0);assert.ok(apart(pose(m.actor),pose(twin))<1e-12)
    m.performer.play('keeper.turn');run(m,3);assert.ok(Math.abs(m.actor.state.yaw-twin.state.yaw)>1)
    await m.session.dispose()
  }
})

test('a superseded preparation frees its share and never appears',async()=>{
  const gate=Promise.withResolvers(),reg=registry(f=>async file=>{await gate.promise;return f(file)}),session=new SceneSession(),stale={}
  const pass=async(d,scope)=>{d.motion=await R.prepareMotion(text,scene,reg,scope)}
  const lost=assert.rejects(session.prepare(stale,[pass]),{name:'AbortError'})
  await new Promise(r=>setImmediate(r))
  const next={},pending=session.prepare(next,[pass])
  await new Promise(r=>setImmediate(r));assert.deepEqual([reg.stats.loads,reg.stats.refs],[1,2])
  gate.resolve();const ticket=await pending;await lost
  assert.equal(stale.motion,undefined);assert.equal(session.current,undefined);assert.equal(ticket.activate(),true);assert.equal(reg.stats.refs,1)
  // Cancelling a finished but unused preparation frees it too.
  const spare=await session.prepare({},[pass]);assert.equal(reg.stats.refs,2);await spare.cancel();assert.equal(reg.stats.refs,1)
  await session.dispose();assert.deepEqual([reg.stats.refs,reg.stats.entries,reg.stats.disposals],[0,0,1])
})

test('ten mounts share, replay and release the same clips',async()=>{
  const reg=registry(),session=new SceneSession();let first,old
  for(let i=0;i<10;i++){
    const m=await mount(text,{reg,session});await new Promise(r=>setImmediate(r))
    if(old){const p=pose(old.actor);assert.equal(old.performer.play('keeper.greet'),null);old.performer.update(1/60);assert.deepEqual(pose(old.actor),p)}
    m.performer.play('keeper.greet');run(m,.7);const p=pose(m.actor);first??=p;assert.deepEqual(p,first)
    assert.deepEqual([reg.stats.loads,reg.stats.entries,reg.stats.refs],[1,1,1]);old=m
  }
  await session.dispose();assert.deepEqual([reg.stats.entries,reg.stats.refs,reg.stats.disposals],[0,0,1])
})

test('another skeleton is refused, and the reference body matches the rig map',async()=>{
  const r=rigBody(readRigMap('content/fixtures/gen39/resident.rig.json'),'reference')
  for(const k of ['reach','ankle','scale'])assert.ok(Math.abs(R.REFERENCE[k]-r[k])<1e-6,k)
  const actor=resident();bones(actor).find(b=>b.name==='shinL').name='calfL'
  await assert.rejects(mount(text,{actor}),e=>e.code==='rig'&&e.at==='/actors/keeper.pilot')
})

test('only the plaza visitor loads this, and only when invited',()=>{
  // GEN_51 brought the adopted motion into the game. Everything else still stays away from it.
  const all=d=>readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?all(join(d,f.name)):[join(d,f.name)])
  const allowed=[join('src','cities','arequipa','visitor.ts'),join('src','residents','visitor.ts'),join('src','residents','places.ts'),join('src','pedestrians.ts')]
  for(const f of all('src').filter(f=>/\.ts$/.test(f)&&!f.startsWith(join('src','generative','motion'))&&!allowed.includes(f)))
    assert.doesNotMatch(readFileSync(f,'utf8'),/generative\/motion|\.\/motion\/|clips\/clip\.mjs/,f)
  // The seat record is plain bookkeeping. The entry may use that file and no other.
  for(const f of allowed.slice(2))for(const [,path] of readFileSync(f,'utf8').matchAll(/^import (?!type).*from '([^']*generative[^']*)'/gm))assert.match(path,/motion\/seating\/seat$/,f)
})
