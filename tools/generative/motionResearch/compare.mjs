// Measure and draw every permitted source on the same resident. Offline.
//   node tools/generative/motionResearch/compare.mjs OUT [CMU_DIR]
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Quaternion,Vector3} from 'three/webgpu'
import {FIXTURES,shipped} from '../rigs/export.mjs'
import {readRigMap} from '../rigs/rigmap.mjs'
import {degreesBetween,limitBreaks,points,retarget,rigBody} from '../rigs/retarget.mjs'
import {draw,mesh,png} from '../rigs/study.mjs'
import {FILE,FPS} from './handkey.mjs'
import {load,toClip} from './amc.mjs'

/** Hand-picked windows, in 120 Hz frames. stand has both soles flat. */
export const TAKES={wave:{subject:'143',trial:'143_25',stand:20,first:40,last:600},
  turn:{subject:'69',trial:'69_16',stand:420,first:400,last:650,rootYaw:true},
  sit:{subject:'143',trial:'143_18',stand:48,first:36,last:268}}
const NEAR=.015,Y=new Vector3(0,1,0)
/** Sole points of each frame in world metres, under the navigation root. */
function soles(rig,frames){
  return frames.map(({pose,root})=>{
    const p=points(rig,pose),q=new Quaternion().setFromAxisAngle(Y,root.yaw),out={}
    for(const s of 'LR')for(const k of ['heel','toe']){const v=p[k+s].applyQuaternion(q).multiplyScalar(rig.scale);v.x+=root.x;v.z+=root.z;out[k+s]=v}
    return out
  })
}
export function measure(rig,frames){
  const w=soles(rig,frames),slip={L:0,R:0};let sink=0,breaks=0,peak=0
  w.forEach((f,i)=>{
    for(const s of 'LR'){
      sink=Math.max(sink,-f['heel'+s].y,-f['toe'+s].y)
      if(!i)continue
      const moved=['heel','toe'].filter(k=>f[k+s].y<NEAR&&w[i-1][k+s].y<NEAR).map(k=>Math.hypot(f[k+s].x-w[i-1][k+s].x,f[k+s].z-w[i-1][k+s].z))
      if(moved.length)slip[s]+=Math.min(...moved)
    }
    breaks+=limitBreaks(rig,frames[i].pose).length>0
    if(i)for(const r of Object.keys(frames[i].pose.turns))peak=Math.max(peak,degreesBetween(frames[i].pose.turns[r],frames[i-1].pose.turns[r]))
  })
  return {seconds:(frames.length-1)/FPS,slipMillimetres:Math.max(slip.L,slip.R)*1000,sinkMillimetres:sink*1000,limitBreaks:breaks,peakTurnDegrees:peak}
}
export function recorded(dir,name,rig){
  const t=TAKES[name],paths=[t.subject+'.asf',t.trial+'.amc'].map(f=>join(dir,f))
  if(!paths.every(existsSync))return null
  const began=performance.now(),{asf,frames}=load(...paths),last=t.last<0?frames.length-1:t.last
  const {map,frames:raw}=toClip(asf,frames,rig,{...t,last,step:120/FPS}),from=rigBody(map)
  const out=raw.map(({pose,root})=>({pose:retarget(from,rig,pose).pose,root}))
  return {frames:out,milliseconds:performance.now()-began}
}
export async function run(out,dir){
  const map=readRigMap(join(FIXTURES,'resident.rig.json')),rig=rigBody(map,'reference'),hand=JSON.parse(readFileSync(FILE,'utf8')).clips
  const rows=[],results={schema:1,sources:{handkeyed:{},cmu:{}}}
  for(const name of Object.keys(TAKES)){
    results.sources.handkeyed[name]=measure(rig,hand[name]);rows.push([name,hand[name]])
    const r=dir&&recorded(dir,name,rig)
    if(r){results.sources.cmu[name]={trial:TAKES[name].trial,...measure(rig,r.frames)};console.log('import',name,r.milliseconds.toFixed(0)+' ms');rows.push([name,r.frames])}
  }
  writeFileSync(join(out,'results.json'),JSON.stringify(results,(_,v)=>typeof v==='number'?+v.toFixed(2):v,1)+'\n')
  const rt=await shipped(),body=mesh(rt,map,'reference'),W=280,H=400,COLUMNS=8
  const page={width:W*COLUMNS,height:H*rows.length};page.pixels=new Uint8Array(page.width*page.height*3).fill(232)
  rows.forEach(([name,frames],r)=>{for(let c=0;c<COLUMNS;c++){
    const f=frames[Math.round(c*(frames.length-1)/(COLUMNS-1))]
    // The camera stays put, so the root's yaw turns the body instead.
    draw(page,c,r,W,H,body,f.pose,({wave:20,turn:20,sit:65})[name]-f.root.yaw*180/Math.PI)
  }})
  writeFileSync(join(out,'motions.png'),png(page))
  return results
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2]){console.error('usage: compare.mjs OUT [CMU_DIR]');process.exit(2)}
  const r=await run(process.argv[2],process.argv[3])
  for(const [s,c] of Object.entries(r.sources))for(const [n,m] of Object.entries(c))console.log(s,n,JSON.stringify(m,(_,v)=>typeof v==='number'?+v.toFixed(2):v))
}
