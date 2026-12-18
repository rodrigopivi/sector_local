import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {createIdle}=await server.ssrLoadModule('/src/idle.ts')
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
await server.close()

function rig(){
  const actor=protagonist(),feet=[],bones=[]
  actor.root.traverse(o=>{
    if(o.isSkinnedMesh)feet.push(o.skeleton.bones[2].children.find(b=>b.isBone))
    if(o.isBone)bones.push(o)
  })
  const [hips]=bones
  const chest=hips.children.find(b=>b.isBone && b.position.x===0)
  const head=chest.children.find(b=>b.isBone && b.position.x===0)
  // Heel and toe of each sole.
  const soles=()=>{
    actor.root.updateMatrixWorld(true)
    return feet.flatMap(f=>[f.localToWorld(new Vector3(0,-.099,-.08)),f.localToWorld(new Vector3(0,-.099,.05))])
  }
  const transforms=()=>{
    actor.root.updateMatrixWorld(true)
    const list=[]
    actor.root.traverse(o=>{if(o.isMesh)list.push(...o.matrixWorld.elements)})
    return list
  }
  return {actor,hips,chest,head,soles,transforms}
}

for(const hz of [30,60,120])test('two minutes of idle keep the root, both soles and the head bounded at '+hz+' Hz',()=>{
  const {actor,hips,head,soles}=rig()
  actor.root.position.set(3,1.2,-4)
  actor.root.rotation.y=0
  let first,slip=0,yaw=0,tilt=0,shift=0,refresh=0
  for(let i=0;i<hz*120;i++){
    if(actor.pose(1/hz,0,false,false))refresh++
    if(i===hz)first=soles()
    if(i>hz){
      for(const [k,p] of soles().entries())slip=Math.max(slip,p.distanceTo(first[k]))
      yaw=Math.max(yaw,Math.abs(head.rotation.y))
      tilt=Math.max(tilt,Math.abs(head.rotation.z))
      shift=Math.max(shift,Math.abs(hips.position.x))
    }
  }
  assert.deepEqual(actor.root.position.toArray(),[3,1.2,-4])
  assert.equal(actor.root.rotation.y,0)
  assert.ok(slip<.002,'soles slid '+slip)
  assert.ok(yaw>.15 && yaw<.5,'head yaw '+yaw)
  assert.ok(tilt<.08,'head roll '+tilt)
  assert.ok(shift>.012 && shift<.02,'pelvis shift '+shift)
  // Shadows refresh only when the silhouette moves, not on every breath.
  assert.ok(refresh>0 && refresh<hz*120*.25,'refreshes '+refresh)
})

test('the same frames always give the same pose and zero time freezes it',()=>{
  const a=rig(),b=rig()
  for(let i=0;i<600;i++){
    a.actor.pose(1/60,0,false,false)
    b.actor.pose(1/60,0,false,false)
  }
  assert.deepEqual(a.transforms(),b.transforms())
  const held=a.transforms()
  for(let i=0;i<10;i++)a.actor.pose(0,0,false,false)
  assert.deepEqual(a.transforms(),held)
  a.actor.reset()
  b.actor.reset()
  assert.deepEqual(a.transforms(),b.transforms())
  // Frame rate changes timing by at most one frame, not the sequence.
  const idle30=createIdle(),idle60=createIdle()
  for(let i=0;i<30*40;i++)idle30.update(1/30,0,false,false)
  for(let i=0;i<60*40;i++)idle60.update(1/60,0,false,false)
  const p=idle30.update(1/30,0,false,false),q=idle60.update(1/30,0,false,false)
  assert.ok(Math.abs(p.shift-q.shift)<.002 && Math.abs(p.head[1]-q.head[1])<.03)
})

test('reduced motion stands perfectly still and fades out an idle already under way',()=>{
  const {actor,transforms}=rig()
  const start=transforms()
  for(let i=0;i<600;i++)assert.equal(actor.pose(1/60,0,false,true),false)
  assert.deepEqual(transforms(),start)
  for(let i=0;i<600;i++)actor.pose(1/60,0,false,false)
  assert.notDeepEqual(transforms(),start)
  for(let i=0;i<120;i++)actor.pose(1/60,0,false,true)
  assert.deepEqual(transforms(),start)
})

test('the first step leaves idle at once and walking matches a body that never idled',()=>{
  const moved=rig(),plain=rig()
  for(let i=0;i<600;i++){
    moved.actor.pose(1/60,0,false,false)
    plain.actor.pose(1/60,0,false,true)
  }
  const idle=createIdle()
  for(let i=0;i<600;i++)idle.update(1/60,0,false,false)
  let pose
  for(let i=0;i<15;i++)pose=idle.update(1/60,1.2,false,false)
  assert.ok(pose.amount<.03,'idle still at '+pose.amount+' after 250 ms of walking')
  for(let i=0;i<60;i++){
    moved.actor.pose(1/60,1.4,false,false)
    plain.actor.pose(1/60,1.4,false,false)
  }
  assert.deepEqual(moved.transforms(),plain.transforms())
  // Stopping hands back to idle gradually, after the feet have settled.
  for(const actor of [moved,plain])for(let i=0;i<20;i++)actor.actor.pose(1/60,0,false,false)
  assert.deepEqual(moved.transforms(),plain.transforms())
  const again=createIdle(),amounts=[]
  for(let i=0;i<180;i++)amounts.push(again.update(1/60,0,false,false).amount)
  assert.equal(amounts[20],0)
  for(let i=1;i<amounts.length;i++)assert.ok(amounts[i]-amounts[i-1]<.03)
  assert.ok(amounts.at(-1)>.8)
})

test('breathing, gaze and weight shifts vary instead of looping',()=>{
  const idle=createIdle()
  const breaths=[],gaze=new Set(),stances=new Set(),yaws=[]
  let last=0,rising=false,peak=0
  for(let i=0;i<60*300;i++){
    const p=idle.update(1/60,0,false,false)
    if(p.breath<last && rising){breaths.push(i/60-peak);peak=i/60}
    rising=p.breath>last
    last=p.breath
    gaze.add(Math.round(p.head[1]*100))
    stances.add(Math.round(p.shift*1000))
    if(i%30===0)yaws.push(p.head[1]+p.chest[1])
  }
  const periods=breaths.slice(2)
  const mean=periods.reduce((a,b)=>a+b)/periods.length
  const spread=Math.sqrt(periods.reduce((a,b)=>a+(b-mean)**2,0)/periods.length)
  assert.ok(mean>3.6 && mean<5.2,'breath period '+mean)
  assert.ok(spread>.15,'breath period spread '+spread)
  assert.ok(gaze.size>20 && stances.size>20)
  // No lag between 5 s and 2 minutes reproduces the gaze track.
  for(let lag=10;lag<=240;lag++){
    let error=0
    for(let i=0;i+lag<yaws.length;i++)error+=Math.abs(yaws[i]-yaws[i+lag])
    assert.ok(error/(yaws.length-lag)>.01,'gaze repeats after '+lag/2+' s')
  }
})

test('breathing quickens after a sprint and recovers at rest',()=>{
  const count=(idle,seconds)=>{
    let n=0,last=0,rising=false
    for(let i=0;i<60*seconds;i++){
      const b=idle.update(1/60,0,false,false).breath
      if(b<last && rising)n++
      rising=b>last
      last=b
    }
    return n
  }
  const rested=createIdle(),tired=createIdle()
  for(let i=0;i<60*20;i++)tired.update(1/60,6.4,false,false)
  const fresh=count(rested,30),winded=count(tired,30)
  assert.ok(winded>=fresh+2,'breaths '+winded+' vs '+fresh)
  count(tired,90)
  assert.ok(count(tired,30)<=fresh+1)
})
