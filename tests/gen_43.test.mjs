// GEN_43 • Resident foot contact on installed ground.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {HOLD,ROUTES,STATURES,city,createContact,figures,resident,walk} from '../tasks/evidence/GEN_43/walks.mjs'

const steps=(log,from=1)=>Math.max(...log.slice(from).flatMap((f,i)=>f.bones.map((q,j)=>q.angleTo(log[from+i-1].bones[j])*57.2958)))
/** The pelvis height the resident is drawn with never jumps. */
const pelvis=(log,from=1)=>Math.max(...log.slice(from).map((f,i)=>Math.abs(f.hips-log[from+i-1].hips)*1000))
const sameRoot=(a,b)=>assert.deepEqual(a.log.map(f=>f.root),b.log.map(f=>f.root))

for(const [id,stature] of Object.entries(STATURES))test(`the ${id} body walks level ground, a slope, a curb and the side steps on its soles`,async()=>{
  for(const name of ['level','slope up','slope down','curb up','curb down','side steps up','side steps down']){
    const h=await walk(ROUTES[name],{stature}),raw=await walk(ROUTES[name],{stature,mode:'clip'}),f=figures(h),r=figures(raw),level=name==='level',say=`${id} ${name} ${JSON.stringify(f)}`
    sameRoot(h,raw)
    assert.ok(f.sinkMm<(level?6:12),say);assert.ok(f.slipMm<(level?22:62),say)
    assert.ok(f.gapShare<.2&&f.gapShare<r.gapShare,say)
    assert.ok(f.pelvisMmPerFrame<(level?7:40),say);assert.ok(f.kneeDegrees<135,say)
    // Uncorrected, the same walk goes through every step.
    if(/step|curb/.test(name))assert.ok(r.sinkMm>10&&r.pelvisMmPerFrame>90)
  }
})
test('uneven frames plant the same feet',async()=>{
  const uneven=[1/60,1/30,1/90,1/20,1/60,1/144]
  for(const name of ['level','side steps up','side steps down']){
    const f=figures(await walk(ROUTES[name],{step:i=>uneven[i%uneven.length]}))
    assert.ok(f.sinkMm<21&&f.slipMm<75,name+JSON.stringify(f));assert.ok(f.kneeDegrees<135)
  }
})
test('stopping, on the flat or on the steps, leaves no hold and no snap',async()=>{
  for(const name of ['level','side steps up','side steps down'])for(const stopAt of [1.3,1.55,1.8,2.1]){
    const h=await walk(ROUTES[name],{seconds:4,each(h){if(h.time>stopAt)h.speed=0}}),s=h.contact.state,end=h.log.at(-1)
    assert.ok(s.feet.every(f=>!f.held&&f.shift<1e-4),name+stopAt+JSON.stringify(s))
    assert.ok(Math.max(...end.sink)<.012,`${name} ${stopAt} sink ${end.sink}`);assert.ok(Math.min(...end.low)<.012&&pelvis(h.log,20)<45,`${name} ${stopAt} ${pelvis(h.log,20)}`)
    // Settled: nothing moves but breathing.
    assert.ok(steps(h.log.slice(-30))<.5)
  }
})
test('an interrupted walk returns to the resident’s own stance without moving the root',async()=>{
  const each=h=>{if(h.time>1.4){h.playback.stop();h.speed=0}}
  const a=await walk(ROUTES.level,{seconds:4,each}),b=await walk(ROUTES.level,{seconds:4,each,mode:'clip'})
  sameRoot(a,b);assert.equal(a.playback.contact,null);assert.ok(a.contact.state.feet.every(f=>!f.held&&f.shift<1e-4))
  a.log.at(-1).bones.forEach((q,i)=>assert.ok(q.angleTo(b.log.at(-1).bones[i])<.06))
})
test('turning in place and turning while walking keep the shoes on the ground',async()=>{
  const r=await resident(),contact=createContact(r.actor,{ground:city}),still=await resident();r.actor.root.position.set(0,city({x:0,z:38}),38);still.actor.root.position.copy(r.actor.root.position)
  for(const m of [r,still])m.actor.attend({x:-3,y:1.5,z:0})
  for(let i=0;i<240;i++){r.performer.update(1/60);still.performer.update(1/60);contact.update(1/60,null)}
  assert.ok(Math.abs(r.actor.state.yaw-still.actor.state.yaw)<1e-12&&Math.abs(r.actor.state.yaw)>1)
  assert.ok(contact.state.feet.every(f=>f.shift<1e-6))
  // A curved path: the root turns under a held shoe.
  const p=r.performer.play('keeper.walk');let yaw=r.actor.root.rotation.y,most=0,pace=0
  for(let i=0;i<240;i++){pace=Math.min(1.2,pace+4/60);yaw+=.6*pace/1.2/60;r.actor.root.rotation.y=yaw;const a=yaw+r.actor.state.yaw;r.actor.root.position.x-=Math.sin(a)*pace/60;r.actor.root.position.z-=Math.cos(a)*pace/60
    r.performer.update(1/60,pace/60);contact.update(1/60,p.contact);most=Math.max(most,...contact.state.feet.map(f=>f.shift))}
  assert.ok(most<HOLD.shift*.8,'a held shoe strayed '+most)
})
test('missing samples and steps too high to reach fall back to level ground',async()=>{
  const flat=()=>.055,hole=p=>p.x>-4.5&&p.x<-3?undefined:.055
  const cliff=p=>p.x<-3?.055:.9,pit=p=>p.x<-3?.055:-.8
  const plain=figures(await walk(ROUTES.level,{ground:flat}))
  const gone=await walk(ROUTES.level,{ground:hole});assert.ok(Math.abs(figures(gone).slipMm-plain.slipMm)<8);assert.ok(steps(gone.log,30)<30)
  for(const ground of [cliff,pit]){
    // The host stops before the edge. The shoes do not reach over it.
    const h=await walk(ROUTES.level,{ground,seconds:4,each(h){if(h.walked>2.75)h.speed=0}})
    assert.ok(h.log.every(f=>f.bones.every(q=>Number.isFinite(q.w))));assert.ok(h.contact.state.feet.every(f=>Math.abs(f.lift)<.02),JSON.stringify(h.contact.state));assert.ok(pelvis(h.log)<20)
  }
  // Carried up the cliff by its host, the resident starts afresh.
  const h=await walk(ROUTES.level,{ground:cliff});assert.ok(h.log.every(f=>f.bones.every(q=>Number.isFinite(q.w))));assert.ok(figures(h).kneeDegrees<135)
})
test('a distant resident fades out of correction and back without a snap or an old hold',async()=>{
  let near=true
  const h=await walk(ROUTES['side steps up'],{enabled:()=>near,each(h){near=h.time<1.5||h.time>2.4}}),raw=await walk(ROUTES['side steps up'],{mode:'clip'})
  const off=h.log.findIndex(f=>f.time>1.8),end=h.log.findIndex(f=>f.time>2.35)
  // Gone entirely while distant.
  for(let i=off;i<end;i++)h.log[i].bones.forEach((q,j)=>assert.ok(q.angleTo(raw.log[i].bones[j])<1e-7))
  const change=h.log.map((f,i)=>i&&(Math.abs(f.time-1.6)<.16||Math.abs(f.time-2.5)<.16)?Math.max(...f.bones.map((q,j)=>q.angleTo(h.log[i-1].bones[j])))*57.3:0)
  assert.ok(Math.max(...change)<32,'largest joint turn in a frame '+Math.max(...change));assert.ok(figures({log:h.log.filter(f=>f.time>3)}).sinkMm<12)
  // Released: the module stops touching the pose.
  const r=await resident(),c=createContact(r.actor,{ground:()=>.2});c.release();const before=r.list.map(b=>b.quaternion.clone());c.update(1/60,null);r.list.forEach((b,i)=>assert.deepEqual(b.quaternion.toArray(),before[i].toArray()))
})
test('reduced motion can change during a walk without a snap or a lost foothold',async()=>{
  let low=false
  const h=await walk(ROUTES['side steps up'],{reduced:()=>low,each(h){low=h.time>1.5&&h.time<2.5}}),plain=await walk(ROUTES['side steps up']),f=figures(h)
  assert.ok(h.log.some((x,i)=>x.bones.some((q,j)=>q.angleTo(plain.log[i].bones[j])>.01)),'reduced motion had no effect')
  assert.ok(f.sinkMm<12&&f.slipMm<62&&f.pelvisMmPerFrame<40,JSON.stringify(f));assert.ok(steps(h.log,30)<steps(plain.log,30)+2)
})
test('upper body, player and crowd are untouched, and rain does not move the ground',async()=>{
  const a=await walk(ROUTES['side steps up'],{measure:false}),b=await walk(ROUTES['side steps up'],{measure:false,mode:'clip'}),upper=a.r.list.map((x,i)=>/chest|head|arm|elbow/.test(x.name)?i:-1).filter(i=>i>=0)
  a.log.forEach((f,i)=>{for(const j of upper)assert.deepEqual(f.bones[j].toArray(),b.log[i].bones[j].toArray())})
  const source=readFileSync('src/traversal.ts','utf8')+readFileSync('src/elevations.ts','utf8')
  assert.doesNotMatch(source,/\b(rain|wet|puddle)/i)
})
