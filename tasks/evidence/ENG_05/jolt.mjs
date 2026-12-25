// The scene in Jolt.
import {steps,walls,ramps,tiles,SPEED,GRAVITY,JUMP,BIKE,drive} from './scene.mjs'
export let J
export async function start(init,options){J=await (init??(await import('jolt-physics')).default)(options)}
export function jolt({most=2048,dt=1/60}={}){
  const S=new J.JoltSettings();S.mMaxBodies=most;S.mMaxBodyPairs=most*4;S.mMaxContactConstraints=most*4
  const pair=new J.ObjectLayerPairFilterTable(2);pair.EnableCollision(0,1);pair.EnableCollision(1,1);const phase=new J.BroadPhaseLayerInterfaceTable(2,2),B=[new J.BroadPhaseLayer(0),new J.BroadPhaseLayer(1)];phase.MapObjectToBroadPhaseLayer(0,B[0]);phase.MapObjectToBroadPhaseLayer(1,B[1])
  S.mObjectLayerPairFilter=pair;S.mBroadPhaseLayerInterface=phase;S.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(phase,2,pair,2)
  const I=new J.JoltInterface(S);J.destroy(S);const sys=I.GetPhysicsSystem(),bodies=sys.GetBodyInterface(),V=(x,y,z)=>new J.Vec3(x,y,z),P=(x,y,z)=>new J.RVec3(x,y,z),Q=(x,y,z,a)=>new J.Quat(x*Math.sin(a/2),y*Math.sin(a/2),z*Math.sin(a/2),Math.cos(a/2))
  const g=V(0,-9.81,0);sys.SetGravity(g)
  function box(x,y,z,a,b,c,q=Q(0,1,0,0)){const h=V(a,b,c),s=new J.BoxShape(h,Math.min(.01,a/2,b/2,c/2)),p=P(x,y,z),k=new J.BodyCreationSettings(s,p,q,J.EMotionType_Static,0);k.mFriction=.6;bodies.CreateAndAddBody(k,J.EActivation_DontActivate);for(const o of [h,p,q,k])J.destroy(o)}
  for(const [x,z] of tiles)box(x,-.5,z,5,.5,25)
  for(const s of steps)box(s.x,s.top/2-.25,s.z,s.w,s.top/2+.25,s.d,Q(0,1,0,s.yaw))
  for(const s of walls)box(s.x,s.top/2,s.z,s.w,s.top/2,s.d,Q(0,1,0,s.yaw))
  for(const r of ramps){const l=(r.z1-r.z0)/Math.cos(r.angle)/2;box(r.x,Math.tan(r.angle)*(r.z1-r.z0)/2-.5*Math.cos(r.angle),(r.z0+r.z1)/2+.5*Math.sin(r.angle),r.w,.5,l,Q(1,0,0,-r.angle))}
  sys.OptimizeBroadPhase()
  const f=[new J.DefaultBroadPhaseLayerFilter(I.GetObjectVsBroadPhaseLayerFilter(),1),new J.DefaultObjectLayerFilter(I.GetObjectLayerPairFilter(),1),new J.BodyFilter(),new J.ShapeFilter()],temp=I.GetTempAllocator(),tmp=V(0,0,0),down=V(0,-GRAVITY,0),none=V(0,0,0)
  function mover(shape,x,z,low,climb,mass){
    const k=new J.CharacterVirtualSettings();k.mShape=shape;k.mMass=mass;k.mMaxSlopeAngle=50*Math.PI/180;k.mCharacterPadding=.01;k.mPenetrationRecoverySpeed=1
    const c=new J.CharacterVirtual(k,P(x,low,z),Q(0,1,0,0),sys),u=new J.ExtendedUpdateSettings();u.mWalkStairsStepUp=V(0,climb,0);u.mStickToFloorStepDown=V(0,-climb,0)
    const v={x:0,y:0,z:0};let grounded=true,real=0
    return {v,get real(){return real},get grounded(){return grounded},place(){const p=c.GetPosition();return {x:p.GetX(),y:p.GetY()-low,z:p.GetZ()}},go(h){
      v.y=grounded&&v.y<=0?0:v.y-GRAVITY*h;tmp.Set(v.x,v.y,v.z);c.SetLinearVelocity(tmp)
      const a=c.GetPosition(),ax=a.GetX(),az=a.GetZ();c.ExtendedUpdate(h,down,u,f[0],f[1],f[2],f[3],temp)
      const b=c.GetPosition();real=Math.hypot(b.GetX()-ax,b.GetZ()-az)/h;grounded=c.GetGroundState()===J.EGroundState_OnGround}}
  }
  const props=[]
  return {name:'Jolt',I,
    walker(x,z){const m=mover(new J.CapsuleShape(.55,.32),x,z,.87,.25,75);let held=0;return {place:m.place,move(h,ix,iz,mode,jump){drive(m.v,ix,iz,SPEED[mode==='walk'&&(held+=h)>2?'run':mode],h);if(jump&&m.grounded)m.v.y=JUMP;m.go(h)}}},
    bike(x,z,fast){const t=new J.RotatedTranslatedShapeSettings(none,Q(1,0,0,Math.PI/2),new J.CapsuleShapeSettings(BIKE.reach,BIKE.radius)),m=mover(t.Create().Get(),x,z,BIKE.radius,BIKE.kerb,85);return {place:()=>({...m.place(),speed:m.real}),move(h){m.v.z=Math.min(fast?8:2,m.v.z+BIKE.gain*h);m.go(h)}}},
    prop(shape,p,v={x:0,y:0,z:0},{mass=1,fast=false}={}){
      const h=shape.r?null:V(shape.w,shape.h,shape.d),s=shape.r?new J.SphereShape(shape.r):new J.BoxShape(h,.01),k=new J.BodyCreationSettings(s,P(p.x,p.y,p.z),Q(0,1,0,0),J.EMotionType_Dynamic,1);k.mFriction=.6;k.mRestitution=shape.r?.4:.1;k.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia;k.mMassPropertiesOverride.mMass=mass;k.mLinearDamping=0;k.mAngularDamping=0;if(fast)k.mMotionQuality=J.EMotionQuality_LinearCast
      const l=V(v.x,v.y,v.z);k.mLinearVelocity=l;const b=bodies.CreateBody(k);bodies.AddBody(b.GetID(),J.EActivation_Activate);J.destroy(k);J.destroy(l);return props.push(b)-1},
    at(i){const b=props[i],p=b.GetPosition(),q=b.GetRotation();return {x:p.GetX(),y:p.GetY(),z:p.GetZ(),q:{x:q.GetX(),y:q.GetY(),z:q.GetZ(),w:q.GetW()},still:!b.IsActive()}},
    step(h=dt){I.Step(h,1)},free(){J.destroy(I)}}
}
