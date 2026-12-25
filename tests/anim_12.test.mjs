import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three/webgpu'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
const {airRifle}=await server.ssrLoadModule('/src/airRifle.ts')
await server.close()

const DT=1/60
/** The player in the plaza as M01 runs it: the walk poses the body, then the rifle braces it. */
function player({reduced=false,speed=0}={}){
  const actor=protagonist(),{root,joints}=actor,camera=new PerspectiveCamera(65,1.6,.18,600)
  root.position.set(0,.055,30)
  camera.position.set(.53,1.8,31.8)
  camera.rotation.set(-.1,0,0,'YXZ')
  camera.updateMatrixWorld()
  const h={actor,rifle:null,aim:false,hold:null,moving:false,
    hands:()=>{root.updateMatrixWorld(true);return joints.limbs.map(l=>root.worldToLocal(l.elbow.localToWorld(new Vector3(0,-.335,0))))},
    turns:()=>[joints.hips,joints.chest,joints.head,...joints.limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow])].flatMap(b=>b.quaternion.toArray()),
    step(dt=DT){
      h.moving=actor.pose(dt,speed,false,reduced,0)
      if(h.rifle)actor.brace(h.hold=h.rifle.update(camera,dt,h.aim,1,true,reduced))
      return h.hands()
    },
    give(){h.rifle=airRifle(root)},
    // Leaving the mission takes the rifle and resets the player.
    take(){h.rifle.dispose();h.rifle=null;actor.reset();root.position.set(0,.055,30);actor.pose(0,0,false,reduced)}}
  for(let i=0;i<60;i++)h.step()
  return h
}
/** Longest way of a hand in one frame over n frames, in millimetres. */
function jump(h,n){
  let old=h.last,worst=0
  for(let i=0;i<n;i++){const now=h.step();for(const k of [0,1])worst=Math.max(worst,1e3*now[k].distanceTo(old[k]));old=now}
  return worst
}

test('the arms take the rifle and let it go without a jump',()=>{
  const h=player()
  for(let i=0;i<3;i++){
    h.last=h.hands();h.give()
    const given=jump(h,30)
    h.last=h.hands();h.take()
    const taken=jump(h,30)
    assert.ok(given>10&&given<80,'given '+given)
    assert.ok(taken>10&&taken<80,'taken '+taken)
  }
  // Taken back before the arms are down.
  h.give();for(let i=0;i<30;i++)h.step()
  h.last=h.hands();h.take();for(let i=0;i<5;i++)h.last=h.step()
  h.give();const back=jump(h,30);assert.ok(back<80,'back '+back)
})

test('after a fifth of a second nothing is left of the easing',()=>{
  const h=player();h.give();for(let i=0;i<12;i++)h.step()
  assert.equal(h.hold.hold,1)
  // The other arm is straight in this stance and ends 9 mm short of the rifle, as before the easing.
  const [far,trigger]=h.hands().map((p,i)=>p.distanceTo(new Vector3(...h.hold.hands[i].at)))
  assert.ok(trigger<1e-6&&far<.02,trigger+' '+far)
  h.take();const plain=player();plain.actor.reset();plain.actor.pose(0,0,false,false)
  for(let i=0;i<20;i++){
    h.step();plain.step()
    // The picture is drawn as long as the arms still move.
    if(i<12)assert.ok(h.moving,'frame '+i)
  }
  const other=plain.turns();h.turns().forEach((v,i)=>assert.ok(Math.abs(v-other[i])<1e-9,'turn '+i))
})

test('reduced motion takes and leaves the rifle at once, and a reset without a rifle keeps nothing',()=>{
  const h=player({reduced:true});h.give();h.step()
  assert.equal(h.hold.hold,1)
  h.take()
  const now=h.turns(),plain=player({reduced:true});plain.actor.reset();plain.actor.pose(0,0,false,true)
  const other=plain.turns();now.forEach((v,i)=>assert.ok(Math.abs(v-other[i])<1e-9,'turn '+i))
})
