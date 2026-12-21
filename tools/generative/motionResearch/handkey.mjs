// Original hand-keyed wave, turn and sit for the shipped resident. Offline.
// Every number here was written for this project. No recording or generator
// was sampled. Poses follow rig map v1; navigation's yaw is kept apart.
//   node tools/generative/motionResearch/handkey.mjs [--check]
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {Matrix4,Quaternion,Vector3} from 'three/webgpu'
import {FIXTURES} from '../rigs/export.mjs'
import {readRigMap,serialize} from '../rigs/rigmap.mjs'
import {checkPose,euler,rigBody} from '../rigs/retarget.mjs'

export const FPS=30,FILE=fileURLToPath(new URL('handkeyed.json',import.meta.url))
const DEG=Math.PI/180,X=new Vector3(1,0,0),Y=new Vector3(0,1,0)
const list=q=>{const s=q.w<0?-1:1;return [q.x*s,q.y*s,q.z*s,q.w*s]}

/** Keys [time, value...] joined by monotone cubics: no overshoot, flat at holds. */
export function track(keys){
  const n=keys.length,width=keys[0].length-1
  const slope=(i,c)=>(keys[i+1][c]-keys[i][c])/(keys[i+1][0]-keys[i][0])
  const tangent=(i,c)=>{
    if(i===0||i===n-1)return 0
    const a=slope(i-1,c),b=slope(i,c)
    return a*b<=0?0:2*a*b/(a+b)
  }
  return t=>{
    let i=0;while(i<n-2&&t>keys[i+1][0])i++
    const h=keys[i+1][0]-keys[i][0],u=Math.min(1,Math.max(0,(t-keys[i][0])/h))
    return Array.from({length:width},(_,k)=>{
      const c=k+1,a=keys[i][c],b=keys[i+1][c],p=tangent(i,c)*h,q=tangent(i+1,c)*h
      return a+u*(p+u*(3*(b-a)-2*p-q+u*(2*(a-b)+p+q)))
    })
  }
}

/** Leg turns that put each ankle on its target, given in the root frame. */
function legs(rig,hips,pelvis,targets){
  const turns={}
  for(const [s,{at,yaw,pitch,knee=0}] of Object.entries(targets)){
    const {thigh:l1,shin:l2,hip}=rig.legs[s],from=hip.clone().applyQuaternion(pelvis).add(hips)
    const d=new Vector3(...at).sub(from),length=Math.min(d.length(),l1+l2-1e-5),y=d.normalize().negate()
    // The knee bends about the foot's own sideways axis, opened by knee degrees.
    const x=X.clone().applyAxisAngle(Y,(yaw+knee)*DEG);x.addScaledVector(y,-x.dot(y)).normalize()
    const cos=v=>Math.acos(Math.min(1,Math.max(-1,v)))
    const bend=cos((length**2-l1*l1-l2*l2)/(2*l1*l2)),lead=cos((l1*l1+length**2-l2*l2)/(2*l1*length))
    const thigh=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,new Vector3().crossVectors(x,y))).multiply(new Quaternion().setFromAxisAngle(X,lead))
    const shin=new Quaternion().setFromAxisAngle(X,-bend)
    const foot=new Quaternion().setFromAxisAngle(Y,yaw*DEG).multiply(new Quaternion().setFromAxisAngle(X,pitch*DEG))
    turns['thigh'+s]=list(pelvis.clone().invert().multiply(thigh));turns['shin'+s]=list(shin)
    turns['foot'+s]=list(thigh.clone().multiply(shin).invert().multiply(foot))
  }
  return turns
}
/** Heights in keys are shares of standing hips height, so the clip suits any body. */
function pose(rig,{hips,pelvis,chest,head,armL,elbowL,armR,elbowR,feet}){
  const p=new Vector3(...hips),q=new Quaternion(...euler(...pelvis))
  // Arms may come as degrees or as ready quaternions.
  const turn=v=>v.length===4?v:euler(...v)
  const out={hips:p.toArray(),turns:{hips:euler(...pelvis),chest:euler(...chest),head:euler(...head),armL:turn(armL),elbowL:turn(elbowL),armR:turn(armR),elbowR:turn(elbowR),...legs(rig,p,q,feet)}}
  checkPose(out,'handkeyed');return out
}

/** Arm turns from two directions in the chest frame: upper arm and forearm. */
function reach(upper,fore){
  const u=new Vector3(...upper).normalize(),f=new Vector3(...fore).normalize(),y=u.clone().negate()
  const z=f.clone().addScaledVector(u,-f.dot(u)).normalize().negate()
  return {arm:new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(y,z),y,z)),
    elbow:new Quaternion().setFromAxisAngle(X,Math.acos(Math.min(1,Math.max(-1,f.dot(u)))))}
}

// Standing at ease. The two arms differ a little so they never mirror.
const EASE={armL:[4,-14,-6],elbowL:[17,0,5],armR:[1,18,6.5],elbowR:[21,0,-6]}
const sideOf=(rig,s)=>rig.legs[s].hip.x+(s==='L'?-.012:.012)

function wave(rig){
  const stand=rig.reach+rig.ankle-rig.legs.L.hip.y-.012,SECONDS=3.2
  // Weight settles onto the left leg while the right hand rises.
  const hips=track([[0,0,0],[.6,-.022,-.004],[2.4,-.024,-.004],[3.2,0,0]])
  const pelvis=track([[0,0,0,0],[.6,0,-2,-1.6],[2.4,0,-2,-1.8],[3.2,0,0,0]])
  const chest=track([[0,-1,0,0],[.25,-2,-2,.6],[.8,1,5,3],[2.35,1,4,3],[3.2,-1,0,0]])
  const head=track([[0,1,0,0],[.35,2,-3,0],[.85,-2,-5,-5],[1.6,1,-4,-4],[2.35,-2,-4,-4],[3.2,1,0,0]])
  // How far each joint is raised. The elbow folds first and opens last.
  const lift=track([[0,0],[.12,0],[.78,1],[2.3,1],[3,0],[3.2,0]]),fold=track([[0,0],[.68,1],[2.36,1],[3.12,0],[3.2,0]])
  const left=track([[0,...EASE.armL,17],[.8,1,-14,-8,21],[2.4,2,-14,-8,20],[3.2,...EASE.armL,17]])
  // Three beats that swell and die away. The forearm sweeps, not the shoulder.
  const size=track([[0,0],[.62,0],[1,1],[1.75,.85],[2.3,0],[3.2,0]])
  return {seconds:SECONDS,at:t=>{
    const beat=Math.sin(2*Math.PI*(t-.68)/.52)*size(t)[0],l=left(t),h=hips(t)
    const up=reach([.8+beat*.03,-.52,-.32],[.16+beat*.36,.95,-.2]),ease=v=>new Quaternion(...euler(...v))
    return {root:{x:0,z:0,yaw:0},pose:pose(rig,{hips:[h[0],stand+h[1],-.004],pelvis:pelvis(t),chest:chest(t),head:head(t),
      armL:l.slice(0,3),elbowL:[l[3],0,5],armR:list(ease(EASE.armR).slerp(up.arm,lift(t)[0])),elbowR:list(ease(EASE.elbowR).slerp(up.elbow,fold(t)[0])),
      feet:Object.fromEntries(['L','R'].map(s=>[s,{at:[sideOf(rig,s),rig.ankle,0],yaw:s==='L'?5:-7,pitch:0}]))})}
  }}
}

function turn(rig){
  const stand=rig.reach+rig.ankle-rig.legs.L.hip.y-.014,SECONDS=2.2,END=90
  // Eyes lead, then the shoulders, the pelvis and at last the feet.
  const yaw=track([[0,0],[.2,0],[1,58],[1.6,END],[2.2,END]])
  const lead=track([[0,0,0],[.35,24,7],[.8,20,10],[1.3,7,5],[1.8,0,0],[2.2,0,0]])
  // The left foot opens first, then the right closes. World ankles and yaw.
  const step=(s,from,to,aim0,aim1)=>{
    const place=a=>{const r=new Vector3(sideOf(rig,s),0,0).applyAxisAngle(Y,a*DEG);return [r.x,r.z]}
    // Travel only while the sole is clear of the ground.
    const path=track([[0,...place(0),aim0],[from+.15,...place(0),aim0],[to-.15,...place(END),END+aim1],[SECONDS,...place(END),END+aim1]])
    return t=>{const u=Math.min(1,Math.max(0,(t-from)/(to-from))),[x,z,y]=path(t),arc=Math.sin(Math.PI*u)**2;return {x,z,yaw:y,lift:.055*arc,pitch:-9*arc*(1-2*u)}}
  }
  const left=step('L',.3,.92,5,5),right=step('R',.98,1.62,-7,-7)
  // The pelvis moves over whichever foot is planted.
  const shift=track([[0,0,0],[.3,.052,-.004],[.85,.03,-.01],[1.05,-.05,-.006],[1.55,-.03,-.008],[1.95,0,0],[2.2,0,0]])
  const swing=track([[0,0],[.5,7],[1.1,-5],[1.7,2],[2.2,0]])
  return {seconds:SECONDS,at:t=>{
    const y=yaw(t)[0],[h,c]=lead(t),[sx,sy]=shift(t),w=swing(t)[0],feet={}
    const bodyYaw=track([[0,0],[.3,0],[1.05,52],[1.7,END],[2.2,END]])(t)[0]
    // sx is along the pelvis's own side; feet and pelvis are seen from the root.
    for(const [s,f] of [['L',left(t)],['R',right(t)]]){
      const p=new Vector3(f.x,rig.ankle+f.lift,f.z).applyAxisAngle(Y,-y*DEG)
      feet[s]={at:p.toArray(),yaw:f.yaw-y,pitch:f.pitch,knee:(bodyYaw-f.yaw)*.35}
    }
    const side=new Vector3(sx,stand+sy,0).applyAxisAngle(Y,(bodyYaw-y)*DEG)
    return {root:{x:0,z:0,yaw:y*DEG},pose:pose(rig,{hips:side.toArray(),pelvis:[0,bodyYaw-y,sx*-22],chest:[-1.5,c,sx*18],head:[1,h,0],
      armL:[4+w,-14,-7],elbowL:[17+w*.4,0,5],armR:[1-w*.9,18,7.5],elbowR:[21-w*.3,0,-6],feet})}
  }}
}

function sit(rig){
  const stand=rig.reach+rig.ankle-rig.legs.L.hip.y-.012,SECONDS=3.4
  // The root stays at the seat. Feet are planted ahead of it for the whole clip.
  const FRONT=-.43,SEAT=.565
  const hips=track([[0,stand,FRONT+.012],[.3,stand-.006,FRONT+.02],[.85,stand-.16,-.25],[1.4,SEAT+.02,-.04],[1.62,SEAT-.004,-.005],[1.85,SEAT,0],[3.4,SEAT,0]])
  const trunk=track([[0,0,-1],[.3,-3,-4],[.85,-17,-15],[1.35,-20,-13],[1.9,-2,-5],[2.5,2,-6],[3.4,2,-5]])
  const head=track([[0,1,0,0],[.4,-9,3,0],[.9,12,4,0],[1.4,20,2,0],[2,5,0,0],[2.6,2,-5,1.5],[3.4,2,-3,1]])
  // Hands glide along the thighs and settle a beat after the pelvis.
  const armL=track([[0,...EASE.armL,17],[.85,24,-10,-7,30],[1.4,30,-6,-6,46],[2.05,5,2,-10,72],[3.4,4,2,-10,73]])
  const armR=track([[0,...EASE.armR,21],[.85,19,12,7,34],[1.45,27,6,6,52],[2.2,0,-2,11,78],[3.4,-1,-2,11,79]])
  const twist=track([[0,0],[.9,18],[2.1,57],[3.4,57]])
  return {seconds:SECONDS,at:t=>{
    const [y,z]=hips(t),[p,c]=trunk(t),h=head(t),l=armL(t),r=armR(t),w=twist(t)[0],breath=Math.sin(t*1.7)*.5*(t>2?1:0)*Math.min(1,t-2)
    return {root:{x:0,z:0,yaw:0},pose:pose(rig,{hips:[0,y,z],pelvis:[p,0,0],chest:[c+breath,0,0],head:h,
      armL:l.slice(0,3),elbowL:[l[3],-w,4],armR:r.slice(0,3),elbowR:[r[3],w,-4],
      feet:Object.fromEntries(['L','R'].map(s=>[s,{at:[sideOf(rig,s)*1.12,rig.ankle,FRONT+(s==='R'?.035:0)],yaw:s==='L'?6:-8,pitch:0}]))})}
  }}
}

export const ACTIONS={wave,turn,sit}
export function clip(rig,name){
  const {seconds,at}=ACTIONS[name](rig),n=Math.round(seconds*FPS)
  return Array.from({length:n+1},(_,i)=>at(i/FPS))
}
export function build(){
  const map=readRigMap(join(FIXTURES,'resident.rig.json')),rig=rigBody(map,'reference')
  return {schema:1,rig:map.id,rigMapVersion:map.rigMapVersion,body:'reference',fps:FPS,
    provenance:{method:'hand-keyed in code',author:'Iris, an AI agent, for this project',created:'2026-12-21',source:'tools/generative/motionResearch/handkey.mjs',recordings:'none',generators:'none',rights:'Original work of this project, under the project\'s own terms'},
    clips:Object.fromEntries(Object.keys(ACTIONS).map(n=>[n,clip(rig,n)]))}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const text=serialize(build())
  if(process.argv.includes('--check')){
    if(!existsSync(FILE)||readFileSync(FILE,'utf8')!==text){console.error('handkeyed.json is stale');process.exit(1)}
    console.log('handkeyed.json matches')
  }else{writeFileSync(FILE,text);console.log(text.length+' bytes')}
}
