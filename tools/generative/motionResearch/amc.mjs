// Read a CMU ASF/AMC recording onto rig map v1. Offline research only.
//
// ASF rest axes are upright, face +Z and put the left side at +X. Rig map v1
// faces -Z with the left at -X, so everything turns half way about Y.
import {readFileSync} from 'node:fs'
import {Matrix4,Quaternion,Vector3} from 'three/webgpu'

const DEG=Math.PI/180,HALF=new Quaternion(0,1,0,0),DOWN=new Vector3(0,-1,0)
/** ASF Euler lists apply X first, then Y, then Z, about fixed axes. */
const euler=(x,y,z)=>{const q=(a,v)=>new Quaternion().setFromAxisAngle(new Vector3(...a),v*DEG);return q([0,0,1],z).multiply(q([0,1,0],y)).multiply(q([1,0,0],x))}

const damaged=(kind,where,detail)=>{throw Error(`Damaged ${kind} at ${where}: ${detail}`)}
const ROOT_ORDER='TX TY TZ RX RY RZ',DOFS=['rx','ry','rz']
export function parseAsf(text){
  const fail=(where,detail)=>damaged('ASF',where,detail),units=text.slice(text.indexOf(':units'),text.indexOf(':root')),unit=Number(/^\s*length\s+([\d.]+)\s*$/m.exec(units)?.[1]),bones=Object.create(null)
  if(!(unit>0))fail(':units','no length unit')
  if(!/^\s*angle\s+deg\s*$/m.test(units))fail(':units','angles must be in degrees')
  // The solver knows one root layout. Anything else would be read wrongly.
  const root=text.slice(text.indexOf(':root'),text.indexOf(':bonedata')),field=k=>new RegExp('^\\s*'+k+'\\s+(.*)$','m').exec(root)?.[1].trim().split(/\s+/).join(' ')
  if(field('order')!==ROOT_ORDER)fail(':root','order must be '+ROOT_ORDER)
  if(field('axis')!=='XYZ')fail(':root','axis must be XYZ')
  for(const k of ['position','orientation'])if(field(k)!=='0 0 0')fail(':root',k+' must be zero')
  for(const [,body] of text.slice(text.indexOf(':bonedata')).matchAll(/^\s*begin\s*$([\s\S]*?)^\s*end\s*$/gm)){
    const get=k=>new RegExp('^\\s*'+k+'\\s+(.*)$','m').exec(body)?.[1].trim().split(/\s+/)
    const name=get('name')?.[0]
    if(!name)continue // the hierarchy block
    const numbers=(k,n)=>{const v=get(k)?.slice(0,n).map(Number);if(v?.length!==n||!v.every(Number.isFinite))fail(name,'bad '+k);return v}
    if(name==='root'||name in bones)fail(name,'repeated bone')
    const direction=new Vector3(...numbers('direction',3)),[length]=numbers('length',1),dof=get('dof')??[]
    if(!(direction.length()>1e-6)||!(length>=0))fail(name,'no direction or length')
    if(get('axis')?.[3]!=='XYZ')fail(name,'axis must be XYZ')
    // Values are read by name, but turns always apply in X, Y, Z order.
    if(!dof.every((d,i)=>DOFS.includes(d)&&(!i||DOFS.indexOf(d)>DOFS.indexOf(dof[i-1]))))fail(name,'unsupported dof '+dof.join(' '))
    bones[name]={direction:direction.normalize(),length,axis:euler(...numbers('axis',3)),dof}
  }
  const parent=Object.create(null),tree=text.indexOf(':hierarchy')
  if(tree<0||!Object.keys(bones).length)fail(':hierarchy','no skeleton')
  for(const line of text.slice(tree).split('\n').slice(1)){
    const [a,...children]=line.trim().split(/\s+/)
    if(!a||a==='begin'||a==='end')continue
    if(a!=='root'&&!(a in bones))fail(':hierarchy','unknown bone '+a)
    for(const c of children){
      if(!(c in bones))fail(':hierarchy','unknown bone '+c)
      if(c in parent)fail(':hierarchy',c+' has two parents')
      parent[c]=a
    }
  }
  for(const name in bones){let at=name,steps=0;while(at!=='root'){at=parent[at];if(!at||++steps>1000)fail(name,'does not reach the root')}}
  // The file is in inches divided by the unit length.
  return {bones,parent,metres:.0254/unit}
}
export function parseAmc(text,asf){
  const frames=[],moving=Object.keys(asf.bones).filter(n=>asf.bones[n].dof.length)
  let frame,number=0
  const fail=(name,detail)=>damaged('AMC frame',`${number}, ${name}`,detail)
  // Every frame must state the root and each moving bone exactly once.
  const close=()=>{if(frame)for(const n of ['root',...moving])if(!(n in frame))fail(n,'missing')}
  for(const raw of text.split('\n')){
    const line=raw.trim()
    if(!line||line[0]==='#'||line[0]===':')continue
    if(/^\d+$/.test(line)){
      close();const next=Number(line)
      if(frame&&next!==number+1)fail('numbering',`${next} follows`)
      number=next;frame=Object.create(null);frames.push(frame);continue
    }
    const [name,...values]=line.split(/\s+/),n=values.map(Number),want=name==='root'?6:asf.bones[name]?.dof.length
    if(!frame)fail(name,'values before the first frame')
    if(!want)fail(name,'not a moving bone')
    if(name in frame)fail(name,'repeated')
    if(n.length!==want)fail(name,`expected ${want} numbers, found ${n.length}`)
    if(!n.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e5))fail(name,'not a usable number')
    frame[name]=n
  }
  close()
  if(!frames.length)fail('file','no frames')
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
