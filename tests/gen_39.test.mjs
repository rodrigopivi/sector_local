import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Quaternion,Vector3} from 'three/webgpu'
import {FIXTURES,SHAPE,STATURES,build,residentShape} from '../tools/generative/rigs/export.mjs'
import {OPTIONAL,RigError,parseRigMap,readRigMap,validateRigMap} from '../tools/generative/rigs/rigmap.mjs'
import {degreesBetween,euler,forward,limitBreaks,points,retarget,rigBody,turnAt} from '../tools/generative/rigs/retarget.mjs'
import {difference,load,measure,passes,shippedPoses} from '../tools/generative/rigs/study.mjs'

const d=load(),ids=Object.keys(STATURES),player=rigBody(d.player),body=Object.fromEntries(ids.map(i=>[i,rigBody(d.resident,i)]))
const clips={asymmetric:[body.reference,[d.asymmetric.pose]],stride:[player,d.stride.frames],relaxed:[player,d.relaxed.frames]}
const shipped=build()

test('two exports of the shipped skeletons equal the committed fixtures',async()=>{
  const network=globalThis.fetch;globalThis.fetch=()=>{throw Error('the export must stay offline')}
  try{
    const a=(await shipped).files,b=(await build()).files
    assert.deepEqual(a,b)
    for(const [name,text] of Object.entries(a))assert.equal(readFileSync(join(FIXTURES,name),'utf8'),text,name)
  }finally{globalThis.fetch=network}
})

test('both poses reach three statures within the declared tolerances',()=>{
  for(const [name,[from,frames]] of Object.entries(clips))for(const id of ids){
    const m=measure(from,body[id],frames)
    assert.ok(passes(m,d.tolerances),name+' '+id+' '+JSON.stringify(m))
  }
  assert.ok(d.stride.frames.length>=16)
})

test('the shipped resident bones land where the contract says, under navigation\'s root',async()=>{
  const {rt}=await shipped
  for(const id of ids){
    const rig=rt.P.rigFor(rt.M.bodyPositions(rt.data,residentShape(STATURES[id]))),named=Object.fromEntries(rig.bones.map(b=>[b.name,b]))
    rig.root.position.set(12,.3,-7);rig.root.rotation.set(0,.8,0);rig.root.scale.setScalar(body[id].scale)
    for(const [from,frames] of Object.values(clips))for(const pose of frames){
      const {pose:moved}=retarget(from,body[id],pose),want=points(body[id],moved)
      named.hips.position.fromArray(moved.hips)
      for(const [role,q] of Object.entries(moved.turns))named[role].quaternion.fromArray(q)
      rig.root.updateMatrixWorld(true)
      for(const s of 'LR'){
        const near=(object,offset,name)=>{
          const p=rig.root.worldToLocal(object.localToWorld(new Vector3(...offset)))
          assert.ok(p.distanceTo(want[name+s])<2e-5,id+' '+name+s+' '+p.distanceTo(want[name+s]))
        }
        near(named['foot'+s],[0,0,0],'ankle')
        near(named['foot'+s],body[id].body.soles['foot'+s].toe,'toe')
        near(named['elbow'+s],body[id].body.tips['elbow'+s],'wrist')
      }
    }
    assert.deepEqual(rig.root.position.toArray(),[12,.3,-7])
    assert.ok(Math.abs(rig.root.rotation.y-.8)<1e-12)
  }
})

test('left stays left: the authored pose reaches forward with the -X hand',()=>{
  for(const id of ids){
    const p=points(body[id],retarget(body.reference,body[id],d.asymmetric.pose).pose)
    assert.ok(p.ankleL.x<p.ankleR.x&&p.shoulderL.x<p.shoulderR.x)
    assert.ok(p.wristL.z<p.shoulderL.z-.35,'left hand is forward, toward -Z')
    assert.ok(p.wristL.y>p.wristR.y+.25)
    assert.ok(p.ankleL.z<p.ankleR.z-.3,'left foot leads')
  }
  const turns=Object.fromEntries(Object.entries(d.asymmetric.pose.turns).map(([r,q])=>[/[LR]$/.test(r)?r.slice(0,-1)+(r.endsWith('L')?'R':'L'):r,q]))
  assert.ok(difference(body.reference,d.asymmetric.pose,{...d.asymmetric.pose,turns}).degrees>30,'swapped sides are detectable')
})

test('the checks catch broken legs, pelvis and plain copying',()=>{
  const [frame]=d.stride.frames,id='short'
  // Without the leg solve, different thigh and shin shares miss the ankle.
  assert.ok(!passes(measure(player,body[id],d.stride.frames,{solveLegs:false}),d.tolerances))
  const {pose}=retarget(player,body[id],frame),before=points(body[id],pose)
  const bent={...pose,turns:{...pose.turns,footL:euler(20)}}
  assert.ok(Math.abs(points(body[id],bent).toeL.y-before.toeL.y)*body[id].scale*1000>d.tolerances.soleMillimetres)
  const sunk={...pose,hips:[pose.hips[0],pose.hips[1]-.03,pose.hips[2]]}
  assert.ok(Math.abs(points(body[id],sunk).heelL.y)*body[id].scale*1000>d.tolerances.soleMillimetres)
  assert.equal(limitBreaks(body[id],{...pose,turns:{...pose.turns,shinL:euler(25)}})[0].role,'shinL','a knee cannot bend forward')
  assert.throws(()=>retarget(player,body[id],{...frame,turns:{...frame.turns,root:[0,0,0,1]}}),e=>e.at==='/turns/root')
  assert.throws(()=>retarget(player,body[id],{...frame,turns:{...frame.turns,constructor:[0,0,0,1]}}),e=>e.at==='/turns/constructor')
  assert.throws(()=>retarget(player,body[id],{...frame,turns:{...frame.turns,head:undefined}}),e=>e.at==='/turns/head')
})

test('the crowd\'s own walk and bench poses fit the contract',async()=>{
  const own=shippedPoses((await shipped).rt,d.resident)
  for(const from of ids)for(const pose of [...own[from].walk,own[from].sit]){
    assert.deepEqual(limitBreaks(body[from],pose),[])
    for(const to of ids){
      const back=retarget(body[to],body[from],retarget(body[from],body[to],pose).pose).pose,e=difference(body[from],pose,back)
      assert.ok(e.degrees<=d.tolerances.roundTripDegrees&&e.millimetres<=d.tolerances.roundTripMillimetres,from+'→'+to+JSON.stringify(e))
    }
  }
  assert.ok(new Set(own.reference.walk.map(p=>p.turns.thighL[0].toFixed(3))).size>5,'the walk moves')
})

const file='authored/resident.rig.json'
const change=edit=>{const map=structuredClone(d.resident);edit(map);return map}
const at=name=>d.resident.joints.findIndex(j=>j.name===name)
test('damaged rig maps are refused with their file and path',()=>{
  const cases=[
    ['version','/rigMapVersion',m=>{m.rigMapVersion=2}],
    ['version','/rigMapVersion',m=>{delete m.rigMapVersion}],
    ['missing','/joints',m=>{m.joints.pop();m.bodies.forEach(b=>{b.neutral.pop();b.bind.pop()})}],
    ['missing',`/joints/${at('shinL')}/parent`,m=>{m.joints[at('shinL')].parent='knee'}],
    ['cycle',`/joints/${at('hips')}/parent`,m=>{m.joints[at('hips')].parent='chest'}],
    ['cycle',`/joints/${at('head')}/parent`,m=>{m.joints[at('head')].parent='head'}],
    ['hierarchy',`/joints/${at('shinL')}/parent`,m=>{m.joints[at('shinL')].parent='hips'}],
    ['order',`/joints/1/parent`,m=>{[m.joints[0],m.joints[1]]=[m.joints[1],m.joints[0]];m.joints[1].parent=null},`/joints/0/parent`],
    ['duplicate','/joints/3/name',m=>{m.joints[3].name='chest'}],
    ['duplicate','/joints/3/role',m=>{m.joints[3].role='chest'}],
    ['scale','/bodies/0/scale/0',m=>{m.bodies[0].scale=[0,0,0]}],
    ['scale','/bodies/1/scale/1',m=>{m.bodies[1].scale[1]=-1}],
    ['scale','/bodies/1/scale/2',m=>{m.bodies[1].scale[2]=NaN}],
    ['scale','/bodies/2/scale',m=>{m.bodies[2].scale[2]=1.2}],
    ['scale','/bodies/0/bind/2/scale',m=>{m.bodies[0].bind[2].scale=[1,1.1,1]}],
    ['quaternion','/bodies/0/bind/4/rotation',m=>{m.bodies[0].bind[4].rotation=[0,0,0,2]}],
    ['length',`/bodies/0/neutral/${at('shinR')}/position`,m=>{for(const set of ['neutral','bind'])m.bodies[0][set][at('shinR')].position=[0,-.01,0]}],
    ['limits','/joints/5/limits/0',m=>{m.joints[5].limits[0]=[10,-10]}],
    ['convention','/convention/forward',m=>{m.convention.forward='+Z'}],
    ['convention','/convention/quaternion',m=>{m.convention.quaternion='wxyz'}],
    ['ownership','/ownership/rootYaw',m=>{m.ownership.rootYaw='clip'}],
    ['neutral',`/bodies/0/neutral/${at('armL')}/rotation`,m=>{m.bodies[0].neutral[at('armL')].rotation=[1,0,0,0]}],
    ['neutral',`/bodies/0/neutral/${at('shinL')}/position`,m=>{for(const set of ['neutral','bind'])m.bodies[0][set][at('shinL')].position=[.4,0,0]}],
    ['neutral','/bodies/0/tips/elbowL',m=>{m.bodies[0].tips.elbowL=[0,.25,0]}],
    ['side',`/bodies/0/neutral/${at('thighL')}/position/0`,m=>{for(const set of ['neutral','bind'])m.bodies[0][set][at('thighL')].position[0]*=-1}],
    ['length',`/bodies/0/bind/${at('shinL')}/position`,m=>{m.bodies[0].bind[at('shinL')].position=[0,-.2,0]}],
    ['sole','/bodies/0/soles/footL/heel/1',m=>{m.bodies[0].soles.footL.heel[1]=.07}],
    ['schema','/joints/2/colour',m=>{m.joints[2].colour='red'}],
    ['schema','/bodies/0/tips',m=>{delete m.bodies[0].tips}],
  ]
  for(const [code,path,edit,other] of cases)assert.throws(()=>validateRigMap(change(edit),file),e=>{
    assert.ok(e instanceof RigError,e.stack)
    assert.equal(e.code,code,e.message);assert.ok([path,other].includes(e.at),e.message)
    assert.ok(e.message.startsWith(file+'#'+e.at+': '));return true
  })
  assert.throws(()=>parseRigMap('{"rigMapVersion":1',file),e=>e.code==='json'&&e.source===file)
  const dir=mkdtempSync(join(tmpdir(),'gen39-'))
  try{
    const path=join(dir,'old.rig.json');writeFileSync(path,JSON.stringify(change(m=>{m.rigMapVersion=0})))
    assert.throws(()=>readRigMap(path),e=>e.source===path&&e.code==='version')
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('optional joints transfer when mapped and fall back when absent',()=>{
  const optional={neck:euler(12,20,0),handL:euler(0,0,15),fingersL:euler(30)}
  const pose={...d.asymmetric.pose,turns:{...d.asymmetric.pose.turns,...optional}}
  const wide=change(m=>{
    m.id='resident.neck'
    const add=(name,parent,position,before)=>{
      const i=before?m.joints.findIndex(j=>j.name===before):m.joints.length
      m.joints.splice(i,0,{name,role:name,parent,limits:[[-60,60],[-60,60],[-60,60]]})
      for(const b of m.bodies)for(const set of ['neutral','bind'])b[set].splice(i,0,{position,rotation:[0,0,0,1],scale:[1,1,1]})
    }
    add('neck','chest',[0,.4,-.03],'head');m.joints.find(j=>j.name==='head').parent='neck'
    add('handL','elbowL',[0,-.25,0]);add('fingersL','handL',[0,-.08,0])
  })
  const rich=rigBody(validateRigMap(wide),'reference'),kept=retarget(rich,rich,pose)
  assert.deepEqual([kept.dropped,kept.folded],[[],[]])
  for(const role of Object.keys(optional))assert.ok(degreesBetween(kept.pose.turns[role],optional[role])<1e-4)
  for(const id of ids){
    const lost=retarget(rich,body[id],pose)
    assert.deepEqual(lost.dropped.sort(),['fingersL','handL']);assert.deepEqual(lost.folded,['neck'])
    const a=turnAt(rich,forward(rich,kept.pose),'head').toArray(),b=turnAt(body[id],forward(body[id],lost.pose),'head').toArray()
    assert.ok(degreesBetween(a,b)<d.tolerances.orientationDegrees,'the head still faces the same way')
  }
  // A plain pose leaves a richer rig's extra joints neutral.
  assert.deepEqual(retarget(body.reference,rich,d.asymmetric.pose).dropped,[])
  assert.ok(turnAt(rich,forward(rich,d.asymmetric.pose),'neck').angleTo(turnAt(rich,forward(rich,d.asymmetric.pose),'chest'))<1e-6)
  assert.deepEqual(Object.values(OPTIONAL).map(o=>o.fallback).filter(f=>!['child','drop'].includes(f)),[])
})

test('relaxed arms change only the arms and do not mirror each other',()=>{
  d.relaxed.frames.forEach((f,i)=>{
    for(const [role,q] of Object.entries(d.stride.frames[i].turns))if(!/^(arm|elbow)/.test(role))assert.deepEqual(f.turns[role],q)
    const half=d.relaxed.frames[(i+8)%16].turns,mirror=([x,y,z,w])=>[x,-y,-z,w]
    assert.ok(degreesBetween(f.turns.armL,mirror(half.armR))>1)
  })
  assert.ok(new Quaternion(...d.relaxed.frames[0].turns.armL).x<0,'the left arm is back when the left foot leads')
  assert.equal(SHAPE.weight,.5)
})
