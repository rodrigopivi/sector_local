import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
const {createTraversal,cathedral,spawn}=await server.ssrLoadModule('/src/traversal.ts')
const {groundSampler,footSupport}=await server.ssrLoadModule('/src/footPlant.ts')
const {estimates}=await server.ssrLoadModule('/src/plaza.ts')
const {district,districtFloor}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
const {cathedralLift}=await server.ssrLoadModule('/src/elevations.ts')
await server.close()
const ground=groundSampler()
const {bays,floor}=estimates

function rig(){
  const actor=protagonist(),shoes=[],shins=[]
  actor.root.traverse(m=>{
    if(m.isSkinnedMesh){
      shins.push(m.skeleton.bones[2])
      shoes.push(m.skeleton.bones[2].children.find(b=>b.isBone))
    }
  })
  const hips=actor.root.children.find(b=>b.isBone)
  // Lowest point of each sole above the ground under it: heel, ball and toe.
  const gaps=()=>{
    actor.root.updateMatrixWorld(true)
    return shoes.map(s=>Math.min(...[.07,-.05,-.17].map(a=>{
      const p=s.localToWorld(new Vector3(0,-.099,a)),g=ground(p)
      return g===undefined?Infinity:p.y-g
    })))
  }
  return {actor,shoes,shins,hips,gaps}
}
// Drive the real traversal and pose the protagonist from it, as walk.ts does.
function drive(start,{toward,hz=60,seconds=6,sprint=false,jumpAt=-1,input,amount=1}={}){
  const player=createTraversal(bays,floor,start),r=rig()
  const log=[]
  for(let i=0;i<hz*seconds;i++){
    const old={...player.feet}
    let [ux,uz]=input?input(i):[0,0]
    if(toward){
      const d=Math.hypot(toward.x-player.feet.x,toward.z-player.feet.z)
      ;[ux,uz]=d>.3?[amount*(toward.x-player.feet.x)/d,amount*(toward.z-player.feet.z)/d]:[0,0]
    }
    player.step(1/hz,ux,uz,typeof sprint==='function'?sprint(i):sprint,i===jumpAt)
    const {x,y,z}=player.feet
    const yaw=toward?Math.atan2(-(toward.x-start.x),-(toward.z-start.z)):undefined
    r.actor.root.position.set(x,y,z)
    r.actor.pose(1/hz,Math.hypot(x-old.x,z-old.z)*hz,player.airborne,false,yaw??(ux||uz?Math.atan2(-ux,-uz):undefined))
    const gaps=r.gaps()
    log.push({i,y,air:player.airborne,gaps,hips:r.hips.getWorldPosition(new Vector3()).y,bends:r.shins.map(s=>-s.rotation.x)})
  }
  return {player,log,...r}
}

test('the foot sampler matches traversal heights at street level',()=>{
  let n=0
  const check=p=>{
    const a=ground(p)
    if(a===undefined)return
    assert.equal(a,createTraversal(bays,floor,p).feet.y,`${p.x},${p.z}`)
    n++
  }
  for(let x=-80;x<=80;x+=2.3)for(let z=-130;z<=70;z+=2.3)check({x,z})
  // Dense lines across every Cathedral door step, both sides of each riser.
  for(const lx of [0,-38,38])for(let lz=-1;lz<4;lz+=.035)check(cathedral.world(lx+.3,lz))
  assert.ok(n>6000)
})

test('shoes and movement agree from the former rail to the church and park',()=>{
  const check=(x,z,apron=0)=>{
    const p={x,z},expected=districtFloor(x,z)+apron
    assert.ok(Number.isFinite(expected))
    assert.equal(ground(p),expected)
    assert.equal(createTraversal(bays,floor,p).feet.y,expected)
  }
  check(71.8,-130)
  assert.ok(Math.abs(ground({x:71.8,z:-130})-.094)<1e-8)
  for(const z of [-128,-150,-170,-245,-390,...district.crossings.map(c=>c.z)]){
    const [west,left,right,east]=district.section(z).edges
    for(const x of [west+1,left-.06,(left+right)/2,right+.06,east-1])check(x,z)
  }
  check(69,-450,.24) // second visible tread above the shared terrace
  check(24,-462)
})

for(const [name,lx] of [['central',0],['lateral left',-38],['lateral right',38]])
for(const dir of ['ascending','descending'])
test(`both feet ${dir} the ${name} Cathedral steps stay on the treads`,()=>{
  const [a,b]=dir==='ascending'?[6,-3]:[-3,6]
  // A partly pushed stick keeps walking instead of breaking into the auto-run.
  const {log}=drive(cathedral.world(lx,a),{toward:cathedral.world(lx,b),seconds:7,amount:.85})
  const ys=new Set(log.map(l=>l.y.toFixed(3)))
  // The deck and three door treads, on the platform cathedralLift above the plaza.
  for(const y of [.11,.198,.313,.428].map(h=>(h+cathedralLift).toFixed(3)))assert.ok(ys.has(y),'never stood at '+y)
  let worst=0,sink=0,pelvis=0,hover=0
  for(const [k,l] of log.entries()){
    if(k<20)continue
    sink=Math.min(sink,...l.gaps)
    // Walking keeps one shoe on its step, apart from a brief settle when a
    // shoe touches down past a nosing onto the lower tread.
    worst=Math.max(worst,Math.min(...l.gaps))
    if(Math.min(...l.gaps)>.002)hover++
    pelvis=Math.max(pelvis,Math.abs(l.hips-log[k-1].hips))
    // Walking up a riser folds the swing knee to about 100°.
    for(const bend of l.bends)assert.ok(bend>=0 && bend<1.9,'knee '+bend)
  }
  assert.ok(sink>-.002,'a sole sank '+sink)
  assert.ok(worst<.07,'support shoe floated '+worst)
  assert.ok(hover<=.06*(log.length-20),'support shoe floated on '+hover+' frames')
  // The root rises a whole riser in one frame. The pelvis does not.
  assert.ok(pelvis<.03,'pelvis jumped '+pelvis)
})

test('running up and down the central steps never sinks a shoe and keeps the knee within 135°',()=>{
  // Full input breaks into the run after two seconds, as on the plaza.
  const flat=drive({x:-30,z:38},{toward:{x:10,z:38},seconds:5})
  const limit=2.35
  assert.ok(Math.max(...flat.log.flatMap(l=>l.bends))<limit,'flat run already folds past the limit')
  for(const [a,b] of [[9,-3],[-3,9]]){
    const {log}=drive(cathedral.world(0,a),{toward:cathedral.world(0,b),seconds:5})
    for(const l of log.slice(20)){
      assert.ok(Math.min(...l.gaps)>-.002,'sank at '+l.i)
      for(const bend of l.bends)assert.ok(bend<=limit+1e-9,`knee ${bend}`)
    }
  }
})

test('a jump lands both feet on the steps',()=>{
  const start=cathedral.world(0,5),end=cathedral.world(0,-3)
  const {log}=drive(start,{toward:end,seconds:3,jumpAt:40})
  const landed=log.findIndex((l,i)=>i>40 && !l.air)
  assert.ok(landed>40 && log.slice(41,landed).every(l=>l.air))
  assert.ok(log[landed].y>.15,'landed on a step at '+log[landed].y)
  // After landing one shoe rests on its tread within a fifth of a second.
  const after=log.slice(landed,landed+40)
  assert.ok(after.slice(4,12).some(l=>Math.min(...l.gaps)<.002))
  assert.ok(after.filter(l=>Math.min(...l.gaps)>.002).length<=8)
  for(const l of log.slice(20))assert.ok(Math.min(...l.gaps)>-.003,'sank on '+l.i)
})

test('flat paving keeps the previous pose exactly',()=>{
  // The same walk on mapped flat paving and at an unmapped height must give
  // identical bone transforms relative to the root.
  const flat=rig(),free=rig()
  // Z 38 is paving at 0.055 m for 0.7 m either side from X −30 to 10.
  for(let x=-30;x<=10;x+=.1)for(let dz=-.7;dz<=.7;dz+=.1)assert.equal(ground({x,z:38+dz}),.055)
  const player=createTraversal(bays,floor,{x:-30,z:38})
  const pose=(r,y)=>{
    const {x,z}=player.feet
    r.actor.root.position.set(x,y,z)
  }
  for(let i=0;i<240;i++){
    const old={...player.feet}
    player.step(1/60,i<180?1:0,0,i>90)
    const v=Math.hypot(player.feet.x-old.x,player.feet.z-old.z)*60
    assert.equal(player.feet.y,.055)
    pose(flat,player.feet.y);pose(free,player.feet.y+3)
    flat.actor.pose(1/60,v,false,false,i<180?-Math.PI/2:undefined)
    free.actor.pose(1/60,v,false,false,i<180?-Math.PI/2:undefined)
    const a=[],b=[]
    flat.actor.root.traverse(o=>{if(o.isBone)a.push(...o.position.toArray(),...o.quaternion.toArray())})
    free.actor.root.traverse(o=>{if(o.isBone)b.push(...o.position.toArray(),...o.quaternion.toArray())})
    assert.deepEqual(a,b,'frame '+i)
  }
})

test('the ANIM_02 side run with D held for 40 frames keeps both shoes out of the garden curb',()=>{
  // Spawn, D (+X) from the first frame, Shift from frame 21, release at 40.
  // Each frame of the original capture is three 60 Hz animation frames.
  const {log}=drive({...spawn},{seconds:54*3/60,input:i=>i<40*3?[1,0]:[0,0],sprint:i=>i>=21*3 && i<40*3})
  for(const l of log.slice(20))assert.ok(Math.min(...l.gaps)>-.002,`sole in the curb at ${l.i}: ${l.gaps}`)
})

test('the support helper follows slopes and steps and ignores other floors',()=>{
  const flat=footSupport(()=>1,0,0,0,-1,1)
  assert.deepEqual(flat,{offset:0,pitch:0})
  // A uniform 10% slope rising toward the toe.
  const slope=footSupport(p=>1-.1*p.z,0,0,0,-1,1)
  assert.ok(Math.abs(slope.pitch-Math.atan(.1))<1e-9 && Math.abs(slope.offset)<1e-9)
  // A riser under the toe: rest on the higher tread, level.
  const step=footSupport(p=>p.z<-.12?1.115:1,0,0,0,-1,1)
  assert.deepEqual(step,{offset:.11499999999999999,pitch:0})
  // Ground a whole floor away is ignored.
  assert.deepEqual(footSupport(()=>7.9,0,0,0,-1,1),{offset:0,pitch:0})
  assert.deepEqual(footSupport(()=>undefined,0,0,0,-1,1),{offset:0,pitch:0})
})
