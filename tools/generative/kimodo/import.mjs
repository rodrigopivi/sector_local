// Read Kimodo BVH takes onto the resident, and measure and draw every one.
//   node tools/generative/kimodo/import.mjs TAKES OUT
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {Quaternion,Vector3} from 'three/webgpu'
import {FIXTURES,shipped} from '../rigs/export.mjs'
import {readRigMap} from '../rigs/rigmap.mjs'
import {limitBreaks,points,retarget,rigBody} from '../rigs/retarget.mjs'
import {draw,mesh,png} from '../rigs/study.mjs'
import {bvhPoses,parseBvh} from '../clips/bvh.mjs'
import {measure} from '../motionResearch/compare.mjs'

export const PLAN=JSON.parse(readFileSync(fileURLToPath(new URL('prompts.json',import.meta.url)),'utf8'))
export const ENTRY={metres:.01,facing:'+Z',joints:{hips:'Hips',chest:'Chest',head:'Head',thighL:'LeftLeg',shinL:'LeftShin',footL:'LeftFoot',thighR:'RightLeg',shinR:'RightShin',footR:'RightFoot',armL:'LeftArm',elbowL:'LeftForeArm',armR:'RightArm',elbowR:'RightForeArm'}}
export const ANGLE={wave:20,turn:20,sit:65,walk:60}
const Y=new Vector3(0,1,0),median=a=>[...a].sort((x,y)=>x-y)[a.length>>1]

/** A take as poses under a navigation root that owns heading and travel. */
export function readTake(path,rig){
  const {map,poses}=bvhPoses(parseBvh(readFileSync(path,'utf8'),path),ENTRY,rig,path),from=rigBody(map),frames=poses.map(p=>retarget(from,rig,p).pose)
  // Heading is the pelvis twist about Y, unwrapped, then smoothed so that sway stays in the body.
  const heading=[];frames.forEach((p,i)=>{const [,y,,w]=p.turns.hips;let a=2*Math.atan2(y,w);if(i)a+=2*Math.PI*Math.round((heading[i-1]-a)/(2*Math.PI));heading.push(a)})
  const smooth=(v,r)=>v.map((_,i)=>{let s=0,n=0;for(let k=-r;k<=r;k++){const w=1+Math.cos(Math.PI*k/(r+1));s+=w*v[Math.min(v.length-1,Math.max(0,i+k))];n+=w}return s/n})
  const yaw=smooth(heading,7)
  // The floor is where the lower sole usually is, not where it starts.
  const floor=median(frames.map(p=>{const s=points(rig,p);return Math.min(s.heelL.y,s.toeL.y,s.heelR.y,s.toeR.y)}))
  const q=new Quaternion()
  return frames.map((p,i)=>{
    q.setFromAxisAngle(Y,-yaw[i]);const h=new Vector3(p.hips[0],p.hips[1]-floor,p.hips[2]),t=new Quaternion(...p.turns.hips).premultiply(q)
    const flat=new Vector3(h.x,0,h.z)
    return {root:{x:flat.x*rig.scale,z:flat.z*rig.scale,yaw:yaw[i]},pose:{hips:[0,h.y,0],turns:{...p.turns,hips:t.toArray()}}}
  })
}
/** What a take did, to compare with what was asked. */
export function describe(rig,frames){
  const out={turnedDegrees:(frames.at(-1).root.yaw-frames[0].root.yaw)*180/Math.PI,travelMetres:Math.hypot(frames.at(-1).root.x-frames[0].root.x,frames.at(-1).root.z-frames[0].root.z),hipsDropMetres:(frames[0].pose.hips[1]-Math.min(...frames.map(f=>f.pose.hips[1])))*rig.scale}
  for(const s of 'LR'){const y=frames.map(f=>{const p=points(rig,f.pose);return p['wrist'+s].y-p['shoulder'+s].y});out['highestWristAboveShoulder'+s]=Math.max(...y)*rig.scale}
  const broken={};for(const f of frames)for(const b of limitBreaks(rig,f.pose))broken[b.role+' '+b.axis]=(broken[b.role+' '+b.axis]??0)+1
  return {...out,broken}
}
export async function run(dir,out){
  const map=readRigMap(join(FIXTURES,'resident.rig.json')),rig=rigBody(map,'reference'),body=mesh(await shipped(),map,'reference'),results={schema:1,takes:{}},W=170,H=290,COLUMNS=8
  for(const suffix of ['','-clean'])for(const name of Object.keys(PLAN.actions)){
    const seeds=PLAN.seeds.filter(s=>existsSync(join(dir,`${name}-${s}${suffix}.bvh`)));if(!seeds.length)continue
    const page={width:W*COLUMNS,height:H*seeds.length};page.pixels=new Uint8Array(page.width*page.height*3).fill(232)
    seeds.forEach((seed,r)=>{
      const id=`${name}-${seed}${suffix}`,frames=readTake(join(dir,id+'.bvh'),rig);results.takes[id]={...measure(rig,frames),...describe(rig,frames)}
      for(let c=0;c<COLUMNS;c++){const f=frames[Math.round(c*(frames.length-1)/(COLUMNS-1))];draw(page,c,r,W,H,body,f.pose,ANGLE[name]-(f.root.yaw-frames[0].root.yaw)*180/Math.PI)}
    })
    writeFileSync(join(out,name+suffix+'.png'),png(page))
  }
  writeFileSync(join(out,'takes.json'),JSON.stringify(results,(_,v)=>typeof v==='number'?+v.toFixed(3):v,1)+'\n');return results
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[3]){console.error('usage: import.mjs TAKES OUT');process.exit(2)}
  for(const [id,m] of Object.entries((await run(process.argv[2],process.argv[3])).takes))console.log(id,JSON.stringify(m,(_,v)=>typeof v==='number'?+v.toFixed(2):v))
}
