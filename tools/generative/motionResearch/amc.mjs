// Read a CMU ASF/AMC recording onto rig map v1. Offline research only.
//
// ASF rest axes are upright, face +Z and put the left side at +X. Rig map v1
// faces -Z with the left at -X, so everything turns half way about Y.
import {readFileSync} from 'node:fs'
import {Matrix4,Quaternion,Vector3} from 'three/webgpu'

const DEG=Math.PI/180,HALF=new Quaternion(0,1,0,0),DOWN=new Vector3(0,-1,0)
/** ASF Euler lists apply X first, then Y, then Z, about fixed axes. */
const euler=(x,y,z)=>{const q=(a,v)=>new Quaternion().setFromAxisAngle(new Vector3(...a),v*DEG);return q([0,0,1],z).multiply(q([0,1,0],y)).multiply(q([1,0,0],x))}

export function parseAsf(text){
  const unit=Number(/length\s+([\d.]+)/.exec(text)?.[1]),bones={}
  if(!(unit>0))throw Error('ASF without a length unit')
  for(const [,body] of text.slice(text.indexOf(':bonedata')).matchAll(/begin([\s\S]*?)end/g)){
    const get=k=>new RegExp('^\\s*'+k+'\\s+(.*)$','m').exec(body)?.[1].trim().split(/\s+/)
    const name=get('name')?.[0]
    if(!name)continue
    const axis=euler(...get('axis').slice(0,3).map(Number))
    bones[name]={direction:new Vector3(...get('direction').map(Number)).normalize(),length:Number(get('length')[0]),axis,dof:get('dof')??[]}
  }
  const parent={}
  for(const line of text.slice(text.indexOf(':hierarchy')).split('\n')){
    const [a,...children]=line.trim().split(/\s+/)
    if(a==='root'||bones[a])for(const c of children){if(!bones[c])throw Error('ASF hierarchy names unknown bone '+c);parent[c]=a}
  }
  // The file is in inches divided by the unit length.
  return {bones,parent,metres:.0254/unit}
}
export function parseAmc(text,asf){
  const frames=[];let frame
  for(const raw of text.split('\n')){
    const line=raw.trim()
    if(!line||line[0]==='#'||line[0]===':')continue
    if(/^\d+$/.test(line)){frame={};frames.push(frame);continue}
    const [name,...values]=line.split(/\s+/),n=values.map(Number)
    if(!frame||n.some(v=>!Number.isFinite(v))||(name!=='root'&&n.length!==asf.bones[name]?.dof.length))throw Error('Damaged AMC frame '+frames.length+' at '+name)
    frame[name]=n
  }
  return frames
}
/** World orientation of every bone, and joint positions, in rig map axes and metres. */
export function solve(asf,frame){
  const turn={root:euler(...frame.root.slice(3))},end={root:new Vector3(...frame.root.slice(0,3))},start={}
  const visit=name=>{
    if(turn[name])return
    const p=asf.parent[name];visit(p)
    const b=asf.bones[name],v={rx:0,ry:0,rz:0};b.dof.forEach((d,i)=>{v[d]=frame[name]?.[i]??0})
    turn[name]=turn[p].clone().multiply(b.axis).multiply(euler(v.rx,v.ry,v.rz)).multiply(b.axis.clone().invert())
    start[name]=end[p]
    end[name]=end[p].clone().add(b.direction.clone().multiplyScalar(b.length).applyQuaternion(turn[name]))
  }
  Object.keys(asf.bones).forEach(visit)
  const place=v=>v.clone().applyQuaternion(HALF).multiplyScalar(asf.metres)
  return {turn:Object.fromEntries(Object.entries(turn).map(([n,q])=>[n,HALF.clone().multiply(q).multiply(HALF.clone().invert())])),
    start:Object.fromEntries(Object.entries(start).map(([n,v])=>[n,place(v)])),end:Object.fromEntries(Object.entries(end).map(([n,v])=>[n,place(v)]))}
}

const list=q=>{const s=q.w<0?-1:1;return [q.x*s,q.y*s,q.z*s,q.w*s]}
export const heading=q=>{const f=new Vector3(0,0,-1).applyQuaternion(q);return Math.atan2(-f.x,-f.z)}
/** Bones whose world orientation drives each role, and the bone it lies along. */
const FROM={hips:'root',chest:'thorax',head:'head',thighL:'lfemur',shinL:'ltibia',footL:'lfoot',thighR:'rfemur',shinR:'rtibia',footR:'rfoot',armL:'lhumerus',elbowL:'lwrist',armR:'rhumerus',elbowR:'rwrist'}
const PARENT={chest:'hips',head:'chest',thighL:'hips',shinL:'thighL',footL:'shinL',thighR:'hips',shinR:'thighR',footR:'shinR',armL:'chest',elbowL:'armL',armR:'chest',elbowR:'armR'}

/**
 * Convert frames to poses under a navigation root. stand is a frame index with
 * both soles flat: it fixes the foot axes, the floor and the start of the root.
 * target supplies the resident body whose hip joint offset is used.
 */
export function toClip(asf,frames,target,{stand,first,last,step,rootYaw=false}){
  const at=solve(asf,frames[stand]),map=structuredClone(target.map),body=structuredClone(target.body),index=target.at
  const rest=Object.fromEntries(Object.entries(FROM).filter(([r])=>/^(thigh|shin|arm|elbow)/.test(r)).map(([r,b])=>
    [r,new Quaternion().setFromUnitVectors(DOWN,asf.bones[b].direction.clone().applyQuaternion(HALF))]))
  for(const s of ['L','R']){const q=at.turn[FROM['foot'+s]];rest['foot'+s]=q.clone().invert().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),heading(q)))}
  // The recorded body as a rig: its own leg lengths, the resident's hip offset by scale.
  const size=b=>asf.bones[b].length*asf.metres,reach=size('lfemur')+size('ltibia'),k=reach/target.reach
  for(const [i,j] of map.joints.entries())if(j.role!=='root')body.neutral[i].position=body.neutral[i].position.map(v=>v*k)
  for(const [s,c] of [['L','l'],['R','r']]){
    body.neutral[index['shin'+s]].position=[0,-size(c+'femur'),0];body.neutral[index['foot'+s]].position=[0,-size(c+'tibia'),0]
    body.neutral[index['elbow'+s]].position=[0,-size(c+'humerus'),0]
    for(const e of ['heel','toe'])body.soles['foot'+s][e]=body.soles['foot'+s][e].map(v=>v*k)
  }
  body.id='recorded';body.scale=[1,1,1];map.id='cmu';map.bodies=[body]
  const hipLine=f=>f.start.lfemur.clone().add(f.start.rfemur).multiplyScalar(.5)
  const offset=new Vector3(...body.neutral[index.thighL].position).add(new Vector3(...body.neutral[index.thighR].position)).multiplyScalar(.5)
  const ankle=-body.soles.footL.heel[1],floor=(at.end.ltibia.y+at.end.rtibia.y)/2-ankle
  const origin=at.end.ltibia.clone().add(at.end.rtibia).multiplyScalar(.5).setY(floor)
  const picked=[];for(let i=first;i<=last;i+=step)picked.push(solve(asf,frames[i]))
  // Navigation's yaw: the smoothed pelvis heading for a turn, otherwise constant.
  let previous=heading(at.turn.root);const start=previous
  const raw=picked.map(f=>{let y=heading(f.turn.root);while(y-previous>Math.PI)y-=2*Math.PI;while(y-previous<-Math.PI)y+=2*Math.PI;return previous=y})
  const yaw=raw.map((_,i)=>{if(!rootYaw)return start;let t=0,w=0;for(let d=-6;d<=6;d++){const c=1+Math.cos(Math.PI*d/7);t+=raw[Math.min(raw.length-1,Math.max(0,i+d))]*c;w+=c}return t/w})
  const out=picked.map((f,i)=>{
    const root=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),yaw[i]),inverse=root.clone().invert(),world={}
    for(const [role,b] of Object.entries(FROM))world[role]=inverse.clone().multiply(f.turn[b]).multiply(rest[role]??new Quaternion())
    const hips=hipLine(f).sub(origin).applyQuaternion(inverse).sub(offset.clone().applyQuaternion(world.hips))
    const turns=Object.fromEntries(Object.entries(world).map(([r,q])=>[r,list(PARENT[r]?world[PARENT[r]].clone().invert().multiply(q):q)]))
    return {pose:{hips:hips.toArray(),turns},root:{x:0,z:0,yaw:yaw[i]-start}}
  })
  return {map,frames:out}
}
export function load(asfPath,amcPath){
  const asf=parseAsf(readFileSync(asfPath,'utf8'))
  return {asf,frames:parseAmc(readFileSync(amcPath,'utf8'),asf)}
}
export {Matrix4}
