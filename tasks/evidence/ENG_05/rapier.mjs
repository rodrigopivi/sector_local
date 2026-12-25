// The scene in Rapier.
import R from '@dimforge/rapier3d-compat'
import {steps,walls,ramps,tiles,SPEED,GRAVITY,JUMP,BIKE,drive} from './scene.mjs'
export const start=()=>R.init()
const about=(x,y,z,a)=>({x:x*Math.sin(a/2),y:y*Math.sin(a/2),z:z*Math.sin(a/2),w:Math.cos(a/2)})
export function rapier({dt=1/60}={}){
  const w=new R.World({x:0,y:-9.81,z:0});w.timestep=dt
  const box=(x,y,z,a,b,c,q)=>w.createCollider(R.ColliderDesc.cuboid(a,b,c).setTranslation(x,y,z).setRotation(q??{x:0,y:0,z:0,w:1}).setFriction(.6))
  for(const [x,z] of tiles)box(x,-.5,z,5,.5,25)
  for(const s of steps)box(s.x,s.top/2-.25,s.z,s.w,s.top/2+.25,s.d,about(0,1,0,s.yaw))
  for(const s of walls)box(s.x,s.top/2,s.z,s.w,s.top/2,s.d,about(0,1,0,s.yaw))
  for(const r of ramps){const l=(r.z1-r.z0)/Math.cos(r.angle)/2;box(r.x,Math.tan(r.angle)*(r.z1-r.z0)/2-.5*Math.cos(r.angle),(r.z0+r.z1)/2+.5*Math.sin(r.angle),r.w,.5,l,about(1,0,0,-r.angle))}
  w.step()
  // One body moved by the library's character controller. low: from the middle of the shape to the feet.
  function mover(desc,x,z,low,climb,mass){
    const skin=.01,body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x,low+skin,z)),shape=w.createCollider(desc,body),c=w.createCharacterController(skin)
    c.enableAutostep(climb,.1,false);c.enableSnapToGround(climb);c.setMaxSlopeClimbAngle(50*Math.PI/180);c.setApplyImpulsesToDynamicBodies(true);c.setCharacterMass(mass)
    const v={x:0,y:0,z:0};let grounded=true,real=0
    return {v,get real(){return real},get grounded(){return grounded},place(){const p=body.translation();return {x:p.x,y:p.y-low-skin,z:p.z}},go(h){
      v.y=(grounded&&v.y<=0?0:v.y)-GRAVITY*h
      c.computeColliderMovement(shape,{x:v.x*h,y:v.y*h,z:v.z*h});const m=c.computedMovement(),p=body.translation();grounded=c.computedGrounded()
      real=Math.hypot(m.x,m.z)/h;const q={x:p.x+m.x,y:p.y+m.y,z:p.z+m.z};body.setNextKinematicTranslation(q);return m}}
  }
  const props=[]
  return {name:'Rapier',world:w,
    walker(x,z){const m=mover(R.ColliderDesc.capsule(.55,.32),x,z,.87,.25,75);let held=0;return {place:m.place,move(h,ix,iz,mode,jump){drive(m.v,ix,iz,SPEED[mode==='walk'&&(held+=h)>2?'run':mode],h);if(jump&&m.grounded)m.v.y=JUMP;m.go(h)}}},
    bike(x,z,fast){const m=mover(R.ColliderDesc.capsule(BIKE.reach,BIKE.radius).setRotation(about(1,0,0,Math.PI/2)),x,z,BIKE.radius,BIKE.kerb,85);return {place:()=>({...m.place(),speed:m.real}),move(h){m.v.z=Math.min(fast?8:2,m.v.z+BIKE.gain*h);m.go(h)}}},
    prop(shape,p,v={x:0,y:0,z:0},{mass=1,fast=false}={}){const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setLinvel(v.x,v.y,v.z).setCcdEnabled(fast));w.createCollider((shape.r?R.ColliderDesc.ball(shape.r):R.ColliderDesc.cuboid(shape.w,shape.h,shape.d)).setMass(mass).setFriction(.6).setRestitution(shape.r?.4:.1),b);return props.push(b)-1},
    at(i){const p=props[i].translation(),q=props[i].rotation();return {x:p.x,y:p.y,z:p.z,q,still:props[i].isSleeping()}},
    step(){w.step()},free(){w.free()}}
}
