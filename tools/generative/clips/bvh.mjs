// Read a BVH file onto rig map v1. Supported: one root with positions, any
// rotation order, Y up, soles flat in the rest pose. The caller names the
// joints, the unit and the facing, because BVH states none of them.
import {Quaternion,Vector3} from 'three/webgpu'
import {ClipError,LIMITS,ROLES} from './clip.mjs'

export const BVH_LIMITS={bytes:4194304,joints:160}
const DOWN=new Vector3(0,-1,0),AXIS={X:new Vector3(1,0,0),Y:new Vector3(0,1,0),Z:new Vector3(0,0,1)}
const PARENT={chest:'hips',head:'chest',thighL:'hips',shinL:'thighL',footL:'shinL',thighR:'hips',shinR:'thighR',footR:'shinR',armL:'chest',elbowL:'armL',armR:'chest',elbowR:'armR'}
const list=q=>{const s=q.w<0?-1:1;return [q.x*s,q.y*s,q.z*s,q.w*s]}

export function parseBvh(text,source='clip.bvh'){
  const fail=(line,d)=>{throw new ClipError('bvh',source,'/line/'+line,d)}
  if(text.length>BVH_LIMITS.bytes)fail(1,'File too large')
  const lines=text.split(/\r?\n/),joints=[],stack=[];let i=0,channels=0,end=false
  if(lines[i++]?.trim()!=='HIERARCHY')fail(1,'Expected HIERARCHY')
  for(;i<lines.length;i++){
    const w=lines[i].trim().split(/\s+/),n=i+1
    if(w[0]==='MOTION')break
    if(w[0]==='')continue
    if(w[0]==='ROOT'||w[0]==='JOINT'){
      if(!w[1]||(w[0]==='ROOT')!==(joints.length===0)||(w[0]==='JOINT'&&!stack.length))fail(n,'Misplaced joint')
      if(joints.some(j=>j.name===w[1]))fail(n,'Repeated joint '+w[1])
      if(joints.length>=BVH_LIMITS.joints)fail(n,'Too many joints')
      joints.push({name:w[1],parent:stack.at(-1)??-1,offset:null,channels:[],first:0,tip:null})
    }else if(w[0]==='End')end=true
    else if(w[0]==='{'){if(end)stack.push(-2);else stack.push(joints.length-1)}
    else if(w[0]==='}'){if(!stack.length)fail(n,'Unbalanced braces');if(stack.pop()===-2)end=false}
    else if(w[0]==='OFFSET'){
      const v=w.slice(1).map(Number);if(v.length!==3||!v.every(Number.isFinite))fail(n,'Expected three numbers')
      if(end)joints[stack.at(-2)].tip=new Vector3(...v);else joints[stack.at(-1)].offset=new Vector3(...v)
    }else if(w[0]==='CHANNELS'){
      const names=w.slice(2),j=joints[stack.at(-1)]
      if(Number(w[1])!==names.length||!names.every(c=>/^[XYZ](position|rotation)$/.test(c)))fail(n,'Unknown channels')
      j.channels=names;j.first=channels;channels+=names.length
    }else fail(n,'Unexpected '+w[0])
  }
  if(stack.length||!joints.length)fail(i+1,'Unfinished hierarchy')
  const count=Number(/^Frames:\s*(\d+)$/.exec(lines[++i]?.trim())?.[1]),time=Number(/^Frame Time:\s*([\d.]+)$/.exec(lines[++i]?.trim())?.[1])
  if(!(count>=2&&count<=LIMITS.frames*8))fail(i,'Bad frame count')
  if(!(time>0&&time<1))fail(i+1,'Bad frame time')
  const frames=[]
  for(i++;i<lines.length;i++){
    if(!lines[i].trim())continue
    const v=lines[i].trim().split(/\s+/).map(Number)
    if(v.length!==channels||!v.every(Number.isFinite))fail(i+1,`Expected ${channels} numbers`)
    frames.push(v)
  }
  if(frames.length!==count)fail(lines.length,`Expected ${count} frames, found ${frames.length}`)
  return {joints,frames,rate:Math.round(1e4/time)/1e4}
}

/**
 * Turn frames into poses on a source rig of their own, ready for retarget().
 * joints maps each role to a BVH joint. facing is +Z or -Z.
 */
export function bvhPoses(bvh,{joints:names,metres,facing},target,source='clip.bvh'){
  const fail=(at,d)=>{throw new ClipError('bvh',source,at,d)}
  const index=Object.fromEntries(bvh.joints.map((j,i)=>[j.name,i])),flip=facing==='+Z'?new Quaternion(0,1,0,0):new Quaternion()
  if(facing!=='+Z'&&facing!=='-Z')fail('/facing','Expected +Z or -Z')
  if(!(metres>0&&metres<=1))fail('/metres','Expected metres per unit')
  for(const r of ROLES)if(!(names?.[r] in index))fail('/joints/'+r,'No joint named '+names?.[r])
  const place=v=>v.clone().applyQuaternion(flip).multiplyScalar(metres),next={thigh:'shin',shin:'foot',arm:'elbow'}
  const along=r=>{const child=next[r.slice(0,-1)],j=bvh.joints[index[names[child?child+r.at(-1):r]]]
    if(child)return j.offset
    return bvh.joints.find(k=>k.parent===index[names[r]])?.offset??j.tip}
  const rest={},size={}
  for(const r of ROLES)if(/^(thigh|shin|arm|elbow)/.test(r)){
    const v=along(r);if(!v||v.length()<1e-6)fail('/joints/'+r,'No bone length')
    size[r]=v.length()*metres;rest[r]=new Quaternion().setFromUnitVectors(DOWN,v.clone().normalize().applyQuaternion(flip))
  }
  // The file's own body: its leg and arm lengths, the resident's proportions elsewhere.
  const map=structuredClone(target.map),body=structuredClone(target.body),at=target.at,k=(size.thighL+size.shinL+size.thighR+size.shinR)/2/target.reach
  map.joints.forEach((j,i)=>{if(j.role!=='root')body.neutral[i].position=body.neutral[i].position.map(v=>v*k)})
  for(const s of ['L','R']){
    body.neutral[at['shin'+s]].position=[0,-size['thigh'+s],0];body.neutral[at['foot'+s]].position=[0,-size['shin'+s],0];body.neutral[at['elbow'+s]].position=[0,-size['arm'+s],0]
    for(const e of ['heel','toe'])body.soles['foot'+s][e]=body.soles['foot'+s][e].map(v=>v*k)
  }
  Object.assign(body,{id:'source',scale:[1,1,1]});Object.assign(map,{id:'bvh',bodies:[body]})
  const offset=new Vector3(...body.neutral[at.thighL].position).add(new Vector3(...body.neutral[at.thighR].position)).multiplyScalar(.5)
  const solved=bvh.frames.map(f=>{
    const turn=[],point=[]
    bvh.joints.forEach((j,i)=>{
      const q=new Quaternion(),p=j.offset.clone()
      j.channels.forEach((c,n)=>{const v=f[j.first+n];if(c[1]==='p')p[c[0].toLowerCase()]+=v;else q.multiply(new Quaternion().setFromAxisAngle(AXIS[c[0]],v*Math.PI/180))})
      if(j.parent<0){turn.push(q);point.push(p)}else{turn.push(turn[j.parent].clone().multiply(q));point.push(p.applyQuaternion(turn[j.parent]).add(point[j.parent]))}
    })
    const of=r=>index[names[r]]
    return {world:Object.fromEntries(ROLES.map(r=>[r,flip.clone().multiply(turn[of(r)]).multiply(flip.clone().invert()).multiply(rest[r]??new Quaternion())])),
      at:Object.fromEntries(['thighL','thighR','footL','footR'].map(r=>[r,place(point[of(r)])]))}
  })
  const first=solved[0].at,ankle=-body.soles.footL.heel[1],origin=first.footL.clone().add(first.footR).multiplyScalar(.5)
  origin.y=Math.min(first.footL.y,first.footR.y)-ankle
  return {map,poses:solved.map(({world,at:p})=>({
    hips:p.thighL.clone().add(p.thighR).multiplyScalar(.5).sub(origin).sub(offset.clone().applyQuaternion(world.hips)).toArray(),
    turns:Object.fromEntries(ROLES.map(r=>[r,list(PARENT[r]?world[PARENT[r]].clone().invert().multiply(world[r]):world[r])]))}))}
}
