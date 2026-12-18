import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'

// ANIM_07: hair and drawcords follow body acceleration.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {createSway,LIMITS}=await server.ssrLoadModule('/src/secondaryMotion.ts')
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
await server.close()

// Drive a sway along a speed profile (m/s along −Z, yaw 0) at a frame rate.
function drive(sway,profile,fps,{yaw=()=>0,y=()=>0,reduced=false}={}){
  const dt=1/fps,out=[]
  let z=0,t=0
  for(const [seconds,speed] of profile){
    for(let i=0;i<Math.round(seconds*fps);i++){
      z-=speed(t)*dt;t+=dt
      out.push({t,...sway.update(dt,{x:0,y:y(t),z},yaw(t),reduced,false)})
    }
  }
  return out
}
const ramp=(a,b,d)=>t=>a+(b-a)*Math.min(1,t/d)

test('hair trails a start, swings forward on braking and settles at a steady pace',()=>{
  const sway=createSway()
  const start=drive(sway,[[.6,ramp(0,5,.4)]],60)
  // The rigid locks trail back only to their limit before the hood.
  assert.ok(Math.max(...start.map(f=>f.hair.pitch))>=LIMITS.hair.pitch[1]-1e-6,'hair left behind on the start')
  const steady=drive(sway,[[2,()=>5]],60)
  const last=steady.at(-1)
  assert.ok(Math.abs(last.hair.pitch)<.005 && Math.abs(last.cord.pitch)<.005,'still swinging at a steady pace')
  assert.equal(sway.active,false)
  // Braking: the hair swings forward, the cords swing away from the chest.
  let t0=0
  const stop=drive(sway,[[.5,t=>{t0||=t;return Math.max(0,5-(t-t0)*14)}]],60)
  assert.ok(Math.min(...stop.map(f=>f.hair.pitch))<-.05,'hair stays put when braking')
  assert.ok(Math.max(...stop.map(f=>f.cord.pitch))>.1,'cords stay put when braking')
  // Within 1.5 s of stopping it is still again: no persistent oscillation.
  const rest=drive(sway,[[1.5,()=>0]],60)
  assert.ok(rest.at(-1).hair.pitch**2+rest.at(-1).cord.pitch**2<1e-5)
})

test('turns swing hair and cords outward; landings drop the hair and lift the cords',()=>{
  const sway=createSway()
  const turn=drive(sway,[[.6,()=>3]],60,{yaw:t=>Math.min(t,.4)*4})
  assert.ok(Math.min(...turn.map(f=>f.hair.roll))<=LIMITS.hair.roll[0]+1e-6,'hair ignores the turn')
  assert.ok(Math.min(...turn.map(f=>f.cord.roll))<-.05,'cords ignore the turn')
  sway.reset()
  // A fall decelerated to rest in one tenth of a second: a landing.
  const land=drive(sway,[[.6,()=>0]],60,{y:t=>t<.3?-4.9*t*t:-4.9*.09+(t<.4?-2.94*(t-.3)+14.7*(t-.3)**2:-.441-.147)})
  assert.ok(Math.min(...land.map(f=>f.hair.pitch))<-.01)
  assert.ok(Math.max(...land.map(f=>f.cord.pitch))>.02)
})

test('angles stay inside their limits at every frame rate and agree across rates',()=>{
  const finals=[]
  for(const fps of [15,30,60,144]){
    const sway=createSway()
    let t0=0
    const frames=drive(sway,[[.5,ramp(0,8,.15)],[.4,t=>{t0||=t;return Math.max(0,8-(t-t0)*40)}],[.3,()=>0]],fps,
      {yaw:t=>Math.sin(t*9)*.8})
    for(const f of frames){
      for(const [k,r] of [['hair','pitch'],['hair','roll'],['cord','pitch'],['cord','roll']]){
        const [a,b]=LIMITS[k][r]
        assert.ok(f[k][r]>=a-1e-12 && f[k][r]<=b+1e-12,`${k} ${r} ${f[k][r]} at ${fps} fps`)
      }
    }
    finals.push(frames.at(-1))
  }
  // The same motion lands within a few hundredths of a radian at any rate.
  for(const f of finals.slice(1))for(const k of ['hair','cord'])for(const r of ['pitch','roll'])
    assert.ok(Math.abs(f[k][r]-finals[2][k][r])<.03,`${k} ${r} drifts with frame rate`)
})

test('reduced motion calms the sway; a teleport or reset never kicks it',()=>{
  const full=createSway(),calm=createSway()
  // Gentle braking keeps the full forward swing inside its limit, so the
  // ratio is fair.
  const profile=[[2,ramp(0,2,1.6)],[1.2,t=>Math.max(0,2-(t-2)*2)]]
  const braking=frames=>Math.max(...frames.filter(f=>f.t>2).map(f=>Math.abs(f.hair.pitch)))
  const a=braking(drive(full,profile,60))
  const b=braking(drive(calm,profile,60,{reduced:true}))
  assert.ok(a<-LIMITS.hair.pitch[0]-.01,'full sway clipped: '+a)
  assert.ok(b<=a*.3+1e-9 && b>0)
  // Even a hard sprint start stays within half of each range (a third plus overshoot).
  const hard=createSway()
  let t0=0
  for(const f of drive(hard,[[.5,ramp(0,8,.1)],[.5,t=>{t0||=t;return Math.max(0,8-(t-t0)*40)}]],60,{reduced:true,yaw:t=>Math.sin(t*9)*.8}))
    for(const [k,r] of [['hair','pitch'],['hair','roll'],['cord','pitch'],['cord','roll']]){
      const [lo,hi]=LIMITS[k][r]
      assert.ok(f[k][r]>=lo*.5-1e-9 && f[k][r]<=hi*.5+1e-9,`${k} ${r} ${f[k][r]} under reduced motion`)
    }
  const sway=createSway()
  drive(sway,[[1,()=>0]],60)
  // A respawn 40 m away in one frame.
  const f=sway.update(1/60,{x:40,y:3,z:-40},0,false,false)
  assert.ok(Math.abs(f.hair.pitch)<1e-9 && Math.abs(f.cord.pitch)<1e-9)
  drive(sway,[[.3,ramp(0,6,.2)]],60)
  sway.reset()
  assert.equal(sway.active,false)
  const g=sway.update(1/60,{x:0,y:0,z:0},0,false,false)
  assert.deepEqual(g,{hair:{pitch:0,roll:0},cord:{pitch:0,roll:0}})
})

test('the protagonist carries long hair and drawcords on their own pivots and keeps animating while they settle',()=>{
  const actor=protagonist()
  const {crown,cords}=actor.sway
  assert.ok(crown.children.length===1 && cords.every(c=>c.children.length===1))
  // Hair hangs below the crown; cords below their eyelets.
  crown.children[0].geometry.computeBoundingBox()
  assert.ok(crown.children[0].geometry.boundingBox.min.y<-.3)
  for(const c of cords){c.children[0].geometry.computeBoundingBox();assert.ok(c.children[0].geometry.boundingBox.max.y<.01)}
  const dt=1/60
  let moved=0
  for(let i=0;i<40;i++){
    actor.root.position.z-=Math.min(i*.15,5)*dt
    actor.pose(dt,Math.min(i*.15,5),false,false,0)
    moved=Math.max(moved,crown.rotation.x)
  }
  assert.ok(moved>=LIMITS.hair.pitch[1]-1e-6,'hair did not trail: '+moved)
  // Stop dead: the hair swings forward and the pose keeps reporting motion
  // until it settles.
  let frames=0,forward=0
  while(actor.pose(dt,0,false,false,0) && frames<600){frames++;forward=Math.min(forward,crown.rotation.x)}
  assert.ok(forward<-.03,'hair did not swing forward: '+forward)
  assert.ok(frames>10 && frames<240,'settled after '+frames+' frames')
  actor.reset()
  assert.ok(crown.rotation.x===0 && cords.every(c=>c.rotation.x===0))
})

test('at every limit the hair adds no clipping into the hood and the cords stay in front of the chest',()=>{
  const actor=protagonist()
  const {crown,cords}=actor.sway
  const chest=cords[0].parent
  const hood=chest.children.find(c=>c.isMesh)
  actor.root.updateMatrixWorld(true)
  const points=mesh=>{
    const p=mesh.geometry.getAttribute('position'),out=[]
    for(let i=0;i<p.count;i++)out.push(new Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld))
    return out
  }
  // Hair vertices more than 4 mm below the hood and torso surface, by the
  // nearest surface vertex and its normal. The locks already overlap the
  // hood at rest, so each limit may add at most 7 % to that.
  const surface=points(hood),normal=hood.geometry.getAttribute('normal'),cell=.01,grid=new Map()
  const turn=new hood.matrixWorld.constructor().extractRotation(hood.matrixWorld)
  surface.forEach((v,i)=>{v.n=new Vector3().fromBufferAttribute(normal,i).applyMatrix4(turn).normalize()})
  const key=(x,y,z)=>[x,y,z].map(c=>Math.floor(c/cell)).join()
  for(const v of surface){const k=key(v.x,v.y,v.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(v)}
  const inside=v=>{
    let best=Infinity,near
    const [i,j,k]=[v.x,v.y,v.z].map(c=>Math.floor(c/cell))
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++)
      for(const u of grid.get(`${i+a},${j+b},${k+c}`)??[]){const d=u.distanceTo(v);if(d<best){best=d;near=u}}
    return near!==undefined && v.clone().sub(near).dot(near.n)<-.004
  }
  const depth=()=>{actor.root.updateMatrixWorld(true);return points(crown.children[0]).filter(inside).length}
  const rest=depth()
  for(const pitch of LIMITS.hair.pitch)for(const roll of [...LIMITS.hair.roll,0]){
    crown.rotation.set(pitch,0,roll)
    const n=depth()
    assert.ok(n<=rest*1.07,`hair inside the hood at ${pitch},${roll}: ${n} vs ${rest} at rest`)
  }
  // A swing past the limits would be caught.
  crown.rotation.set(.14,0,-.12)
  assert.ok(depth()>rest*1.3)
  crown.rotation.set(0,0,0)
  // Cord tips never pass behind their eyelet toward the chest.
  for(const c of cords)for(const pitch of LIMITS.cord.pitch)for(const roll of LIMITS.cord.roll){
    c.rotation.set(pitch,0,roll)
    actor.root.updateMatrixWorld(true)
    const eyelet=new Vector3().setFromMatrixPosition(c.matrixWorld)
    for(const v of points(c.children[0]))assert.ok(v.z<=eyelet.z+.03,'cord behind its eyelet')
  }
})
