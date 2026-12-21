// Move a pose between rigs described by rig map v1. Offline reference
// implementation for GEN_41; the browser does not load it.
//
// A pose is {hips:[x,y,z], turns:{role:[x,y,z,w]}}: the hips joint in the
// root frame before body scale, and each role's rotation in its parent.
// The root itself is never part of a pose. Navigation owns it.
import {Euler,Matrix4,Quaternion,Vector3} from 'three/webgpu'
import {OPTIONAL,REQUIRED,RigError} from './rigmap.mjs'

const Q=a=>new Quaternion(...a),V=a=>new Vector3(...a)
const list=q=>{const s=q.w<0?-1:1;return [q.x*s,q.y*s,q.z*s,q.w*s]}
const SIDES=['L','R']

/** One body of a rig map, ready to pose. */
export function rigBody(map,id=map.bodies[0].id){
  const body=map.bodies.find(b=>b.id===id)
  if(!body)throw new RigError('missing',map.id,'/bodies','Unknown body '+id)
  const at=Object.fromEntries(map.joints.map((j,i)=>[j.role??j.name,i]))
  const offset=role=>V(body.neutral[at[role]].position)
  const legs=Object.fromEntries(SIDES.map(s=>[s,{thigh:offset('shin'+s).length(),shin:offset('foot'+s).length(),hip:offset('thigh'+s),ankle:-body.soles['foot'+s].heel[1]}]))
  const reach=(legs.L.thigh+legs.L.shin+legs.R.thigh+legs.R.shin)/2,ankle=(legs.L.ankle+legs.R.ankle)/2
  return {map,body,at,legs,reach,ankle,scale:body.scale[0],has:role=>Object.hasOwn(at,role)}
}

/** World matrices of every joint in the root frame, before body scale. */
export function forward(rig,pose){
  const out=[],index=new Map(rig.map.joints.map((j,i)=>[j.name,i]))
  rig.map.joints.forEach((j,i)=>{
    const n=rig.body.neutral[i],p=j.role==='hips'?V(pose.hips):V(n.position)
    // Helpers and roles the pose leaves out stay neutral.
    const q=j.role&&pose.turns[j.role]?Q(pose.turns[j.role]):Q(n.rotation)
    const m=new Matrix4().compose(p,q,new Vector3(1,1,1))
    out.push(j.parent===null?m:m.premultiply(out[index.get(j.parent)]))
  })
  return out
}

export const jointAt=(rig,world,role)=>new Vector3().setFromMatrixPosition(world[rig.at[role]])
export const turnAt=(rig,world,role)=>new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(world[rig.at[role]]))
export function points(rig,pose){
  const world=forward(rig,pose),out={}
  for(const s of SIDES){
    out['ankle'+s]=jointAt(rig,world,'foot'+s)
    out['shoulder'+s]=jointAt(rig,world,'arm'+s)
    out['wrist'+s]=V(rig.body.tips['elbow'+s]).applyMatrix4(world[rig.at['elbow'+s]])
    for(const k of ['heel','toe'])out[k+s]=V(rig.body.soles['foot'+s][k]).applyMatrix4(world[rig.at['foot'+s]])
  }
  return out
}

/** Read a pose back from joint world matrices given in the root frame. */
export function capture(rig,world){
  const turns={}
  for(const j of rig.map.joints){
    if(j.role===null||j.role==='root')continue
    const parent=j.parent===null?new Quaternion():turnOf(world[rig.map.joints.findIndex(k=>k.name===j.parent)])
    turns[j.role]=list(parent.invert().multiply(turnOf(world[rig.at[j.role]])))
  }
  return {hips:jointAt(rig,world,'hips').toArray(),turns}
}
function turnOf(m){return new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(m))}

export function checkPose(pose,source='pose'){
  const fail=(at,detail)=>{throw new RigError('pose',source,at,detail)}
  if(!Array.isArray(pose?.hips)||pose.hips.length!==3||!pose.hips.every(Number.isFinite))fail('/hips','Expected three numbers')
  if('root' in (pose.turns??{}))fail('/turns/root','Navigation owns the root')
  for(const role of Object.keys(REQUIRED))if(role!=='root'&&!pose.turns?.[role])fail('/turns/'+role,'Required')
  for(const [role,q] of Object.entries(pose.turns)){
    if(!Object.hasOwn(REQUIRED,role)&&!Object.hasOwn(OPTIONAL,role))fail('/turns/'+role,'Unknown role')
    if(!Array.isArray(q)||q.length!==4||!q.every(Number.isFinite)||Math.abs(Math.hypot(...q)-1)>1e-5)fail('/turns/'+role,'Expected a unit quaternion')
  }
}

/**
 * Transfer a pose. Trunk, head and arm turns copy directly, because both rigs
 * share the neutral hang. Hips height and ankle paths scale by leg reach, then
 * each leg is solved so the ankle lands there. The knee keeps the source
 * knee's plane and the foot keeps its orientation.
 */
export function retarget(from,to,pose,{solveLegs=true}={}){
  checkPose(pose)
  const k=to.reach/from.reach,turns={},dropped=[],folded=[]
  for(const [role,q] of Object.entries(pose.turns)){
    if(to.has(role))turns[role]=list(Q(q))
    else if(OPTIONAL[role].fallback==='drop')dropped.push(role)
  }
  for(const [role,rule] of Object.entries(OPTIONAL))if(rule.fallback==='child'&&pose.turns[role]&&!to.has(role)){
    turns[rule.child]=list(Q(pose.turns[role]).multiply(Q(pose.turns[rule.child])))
    folded.push(role)
  }
  const hips=[pose.hips[0]*k,to.ankle+(pose.hips[1]-from.ankle)*k,pose.hips[2]*k]
  const result={hips,turns}
  let short=0
  if(solveLegs){
    const a=forward(from,pose),b=forward(to,result),pelvis=turnAt(to,b,'hips')
    for(const s of SIDES){
      const hipA=jointAt(from,a,'thigh'+s),hipB=jointAt(to,b,'thigh'+s),ankle=jointAt(from,a,'foot'+s)
      // Sideways, a foot keeps its distance from its own hip.
      const target=new Vector3(hipB.x+(ankle.x-hipA.x)*k,to.ankle+(ankle.y-from.ankle)*k,hipB.z+(ankle.z-hipA.z)*k)
      const {thigh:l1,shin:l2}=to.legs[s],d=target.clone().sub(hipB),full=d.length()
      const length=Math.min(l1+l2-1e-6,Math.max(Math.abs(l1-l2)+1e-4,full))
      short=Math.max(short,Math.abs(full-length))
      const y=d.normalize().negate()
      // The knee hinges about the source thigh's local X.
      const x=new Vector3(1,0,0).applyQuaternion(turnAt(from,a,'thigh'+s));x.addScaledVector(y,-x.dot(y)).normalize()
      const bend=Math.acos(Math.min(1,Math.max(-1,(length**2-l1*l1-l2*l2)/(2*l1*l2))))
      const lead=Math.acos(Math.min(1,Math.max(-1,(l1*l1+length**2-l2*l2)/(2*l1*length))))
      const line=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,new Vector3().crossVectors(x,y)))
      const thigh=line.multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),lead))
      const shin=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-bend)
      const foot=turnAt(from,a,'foot'+s)
      turns['thigh'+s]=list(pelvis.clone().invert().multiply(thigh))
      turns['shin'+s]=list(shin)
      turns['foot'+s]=list(thigh.clone().multiply(shin).invert().multiply(foot))
    }
  }
  return {pose:result,dropped,folded,short}
}

/** Joint turns outside the map's limits, in degrees, XYZ order. */
export function limitBreaks(rig,pose,slack=.01){
  const out=[]
  for(const j of rig.map.joints){
    const q=j.role&&pose.turns[j.role]
    if(!q)continue
    const e=new Euler().setFromQuaternion(Q(q),'XYZ')
    ;['x','y','z'].forEach((axis,i)=>{const v=e[axis]*180/Math.PI,[lo,hi]=j.limits[i];if(v<lo-slack||v>hi+slack)out.push({role:j.role,axis,degrees:v,limit:[lo,hi]})})
  }
  return out
}
export const degreesBetween=(a,b)=>{const p=Q(a),q=Q(b),d=p.invert().multiply(q);return 2*Math.atan2(Math.hypot(d.x,d.y,d.z),Math.abs(d.w))*180/Math.PI}
export const euler=(x,y=0,z=0)=>list(new Quaternion().setFromEuler(new Euler(x*Math.PI/180,y*Math.PI/180,z*Math.PI/180,'XYZ')))
