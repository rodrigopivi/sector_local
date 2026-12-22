// The demonstration's host: a small navigation that owns the root, and the
// route itself. Browser-safe, so study.mjs, the tests and capture.mjs run the
// same frames.
const wrap=a=>a-Math.PI*2*Math.round(a/(Math.PI*2))
/** parts: actor, performer, contact, sitting, ledger, ground, clear, build, seats, Vector3, resolveSeat. */
export function createHost(parts,at,yaw=0){
  const {actor,performer,contact,sitting,ground,clear,build,seats,Vector3,resolveSeat}=parts
  const h={...parts,time:0,frame:0,heading:yaw,pace:0,path:[],walk:null,speed:1.25},root=actor.root
  root.position.set(at.x,ground(at),at.z);root.rotation.y=yaw
  /** Walk through points. The host never moves the root while a sitting holds it. */
  h.go=points=>{h.path=points.map(p=>({x:p.x,z:p.z}))}
  h.halt=()=>{h.path=[]}
  h.plan=id=>resolveSeat(seats.find(s=>s.id===id),build,{ground,clear})
  h.step=(dt=1/60)=>{
    let d=0;const p=root.position,next=h.path[0]
    if(next&&sitting.state.free){
      const dx=next.x-p.x,dz=next.z-p.z,far=Math.hypot(dx,dz),want=Math.atan2(-dx,-dz),facing=root.rotation.y+actor.state.yaw
      if(!h.walk&&Math.abs(wrap(want-facing))>.35&&far>.05){
        // Turn on the spot before setting off.
        actor.attend(root.worldToLocal(new Vector3(p.x+dx/far*8,p.y+1.5,p.z+dz/far*8)));h.heading=facing
      }else{
        if(!h.walk){actor.attend(null);h.heading=facing;h.walk=performer.play('keeper.walk')}
        const left=far+h.path.slice(1).reduce((s,q,i)=>s+Math.hypot(q.x-h.path[i].x,q.z-h.path[i].z),0),most=Math.min(h.speed,Math.sqrt(2*1.6*left)+.02)
        h.pace+=Math.max(-4*dt,Math.min(3*dt,most-h.pace));d=Math.min(far,h.pace*dt)
        if(far>1e-6){p.x+=dx/far*d;p.z+=dz/far*d}
        if(far>.02)h.heading+=Math.max(-3*dt,Math.min(3*dt,wrap(want-h.heading)))
        if(far-d<.004)h.path.shift()
      }
    }else if(h.pace)h.pace=0
    if(!h.path.length&&h.walk){h.walk.stop();h.walk=null;h.pace=0}
    p.y=ground(p)??p.y
    const steering=h.walk||d
    performer.update(dt,d)
    if(steering)root.rotation.y=h.heading-actor.state.yaw
    contact.update(dt,h.walk?.contact??null)
    sitting.update(dt)
    h.time+=dt;h.frame++
  }
  return h
}
/**
 * Walk from the plaza, climb and descend the Cathedral's side steps, greet a
 * resident, sit on a bench, rise and walk on. Yields a label per frame.
 */
export function* demonstration(h,{steps,friend,bench,rest=2.5,onward}){
  const walk=function*(label,points){h.go(points);while(h.path.length||h.walk)yield label;for(let i=0;i<15;i++)yield label}
  yield* walk('climb',[steps.foot,steps.top])
  yield* walk('descend',[steps.foot,friend.beside])
  h.actor.attend(h.actor.root.worldToLocal(new h.Vector3(friend.x,h.actor.root.position.y+1.5,friend.z)))
  for(let i=0;i<150;i++)yield 'greet'
  h.heading=h.actor.root.rotation.y+h.actor.state.yaw
  const hello=h.performer.play('keeper.greet');for(let i=0;i<30||hello?.active;i++)yield 'greet'
  for(let i=0;i<20;i++)yield 'greet'
  yield* sit(h,bench,{rest,onward,via:friend.via})
}
/** One whole sitting, with a single reservation. */
export function* sit(h,id,{rest=2.5,onward,via=[]}={}){
  const {plan,reason}=h.plan(id);if(!plan)throw Error(reason)
  const held=h.ledger.reserve(id,'keeper.pilot');if(!h.sitting.begin(held,plan))throw Error('Refused')
  h.go([...via,plan.ways[0].from,plan.stand]);while(h.sitting.state.phase==='approach')yield 'approach'
  while(h.sitting.state.phase!=='seated')yield h.sitting.state.phase
  for(let t=h.time;h.time-t<rest;)yield 'seated'
  h.sitting.rise();while(h.sitting.state.phase==='up')yield 'up'
  h.go([plan.ways[0].from,...onward??[]]);while(h.path.length||h.walk)yield 'leave'
  for(let i=0;i<30;i++)yield 'leave'
}
/** Skinned world positions of vertices. */
export function points(h,list){
  const {mesh}=h.actor,g=mesh.geometry.attributes,v=new h.Vector3();h.actor.root.updateMatrixWorld(true)
  const m=h.bones.map((b,i)=>b.matrixWorld.clone().multiply(mesh.skeleton.boneInverses[i]))
  return list.map(i=>{const out=new h.Vector3();let total=0;for(let c=0;c<4;c++){const n=g.skinWeight.getComponent(i,c);if(!n)continue;total+=n;out.addScaledVector(v.fromBufferAttribute(g.position,i).applyMatrix4(m[g.skinIndex.getComponent(i,c)]),n)}return out.divideScalar(total)})
}
/** One frame's facts: pelvis, soles against the ground, and the body against the seat's solid. */
export function facts(h,seat){
  const hips=h.by.hips.getWorldPosition(new h.Vector3()),shoes=h.parts.shoes.map(l=>points(h,l)),f={time:h.time,phase:h.sitting.state.phase,seated:h.sitting.state.seated,hips,root:h.actor.root.position.clone(),yaw:h.actor.root.rotation.y+h.actor.state.yaw,
    low:shoes.map(l=>Math.min(...l.map(p=>p.y-(h.ground(p)??0)))),soles:shoes.map(l=>l.reduce((a,p)=>a.add(p),new h.Vector3()).divideScalar(l.length)),holder:h.ledger.holder(seat?.id),visible:h.actor.mesh.visible&&h.actor.root.visible}
  if(seat){
    const fx=-Math.sin(seat.yaw),fz=-Math.cos(seat.yaw);let gap=Infinity
    for(const p of points(h,h.parts.seat)){const a=(p.x-seat.x)*fx+(p.z-seat.z)*fz;if(a<seat.front&&a>-.3)gap=Math.min(gap,p.y-seat.y)}
    f.gap=gap
  }
  return f
}
/** Limits for one sitting, in metres. problems() returns every broken one, so a damaged run is caught. */
export const BOUNDS={slip:.005,sole:.012,press:.012,hover:.012,pelvis:.06,still:.015,root:.001}
export function problems(log){
  const out=new Set(),on=log.filter(f=>['down','seated','up'].includes(f.phase));if(!on.length)return ['never sat']
  const held=f=>['down','seated','up'].includes(f.phase)
  for(let i=1;i<log.length;i++){if(log[i].hips.distanceTo(log[i-1].hips)>(held(log[i])&&held(log[i-1])?BOUNDS.still:BOUNDS.pelvis))out.add('pelvis jumped');if(!log[i].visible)out.add('vanished')}
  for(const f of on){
    if(f.root.distanceTo(on[0].root)>BOUNDS.root)out.add('root moved')
    if(f.soles.some((s,j)=>s.distanceTo(on[0].soles[j])>BOUNDS.slip))out.add('foot slipped')
    if(f.low.some(v=>Math.abs(v)>BOUNDS.sole))out.add('foot off the ground')
    if(f.gap< -BOUNDS.press)out.add('sank into the seat')
    if(f.phase==='seated'&&f.gap>BOUNDS.hover)out.add('hovered over the seat')
    if(f.holder!=='keeper.pilot')out.add('lost the reservation')
  }
  return [...out]
}
/** The continuous route. The friend is an obstacle standing on the terrace. */
export function routeFrom(cathedral){
  const steps={foot:cathedral.world(38,4.5),top:cathedral.world(38,-1.5)}
  return {at:{x:43.8,z:-63.5},yaw:0,steps,friend:{x:44.7,z:-60,beside:{x:43.6,z:-60},via:[{x:42.4,z:-57.6},{x:42.4,z:-52},{x:42,z:-33}]},bench:'plaza.bench',onward:[{x:41.6,z:-24}]}
}
