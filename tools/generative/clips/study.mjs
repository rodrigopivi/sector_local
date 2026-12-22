// Measure compiled clips against their sources, on three statures, and draw them.
//   node tools/generative/clips/study.mjs OUT
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {crc32,deflateSync,gzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {Quaternion,Vector3} from 'three/webgpu'
import {STATURES,shipped} from '../rigs/export.mjs'
import {degreesBetween,limitBreaks,points,retarget,rigBody} from '../rigs/retarget.mjs'
import {draw,mesh,png} from '../rigs/study.mjs'
import {decode,sample} from './clip.mjs'
import {HOME,compile,openLibrary,readJson} from './compile.mjs'
import {build as keyWalk} from './walk.mjs'

const UP=new Vector3(0,1,0),ids=Object.keys(STATURES),pick=(a,p)=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)]
/** World sole points with navigation moving the root as the clip asks. */
function planted(rig,frames,clip,ratio){
  return frames.map(({pose,yaw},i)=>{
    const p=points(rig,pose),q=new Quaternion().setFromAxisAngle(UP,yaw),z=clip.root.policy==='distance'?-clip.root.metres*ratio*i/(frames.length-1):0,out={}
    for(const s of 'LR')for(const k of ['heel','toe']){out[k+s]=p[k+s].applyQuaternion(q).multiplyScalar(rig.scale);out[k+s].z+=z}
    return out
  })
}
/** Most any planted sole travels within one contact. The stiller of heel and toe counts. */
function slip(world,contacts,rate){
  let most=0
  for(const s of 'LR')for(const [a,b] of contacts[s]){
    const range=['heel','toe'].map(k=>{const v=world.slice(Math.round(a*rate),Math.round(b*rate)+1).map(w=>w[k+s]);let d=0;for(const p of v)d=Math.max(d,Math.hypot(p.x-v[0].x,p.z-v[0].z));return d})
    most=Math.max(most,Math.min(...range))
  }
  return most*1000
}
export function measure(built,id){
  const {rig,map}=built,clip=decode(built.manifest,built.pack,id),{frames}=built.raw[id],out={angularDegrees:0,endpointMillimetres:0,markerMilliseconds:0,limitBreaks:0,bodies:{}}
  const packed=frames.map((_,i)=>sample({...clip,loop:false},i/clip.rate))
  packed.forEach(({pose},i)=>{for(const r in frames[i].pose.turns)out.angularDegrees=Math.max(out.angularDegrees,degreesBetween(pose.turns[r],frames[i].pose.turns[r]))})
  for(const body of ids){
    const to=rigBody(map,body),move=list=>list.map(f=>({pose:retarget(rig,to,f.pose).pose,yaw:f.yaw})),a=move(frames),b=move(packed),ratio=to.reach/rig.reach*to.scale/rig.scale
    let end=0,sole=0
    a.forEach((f,i)=>{const p=points(to,f.pose),q=points(to,b[i].pose);for(const k of ['wristL','wristR','ankleL','ankleR','heelL','toeL','heelR','toeR'])end=Math.max(end,p[k].distanceTo(q[k])*to.scale*1000)
      out.limitBreaks+=limitBreaks(to,b[i].pose).length
      for(const s of 'LR')if(clip.contacts[s].some(([x,y])=>i/clip.rate>=x-1e-6&&i/clip.rate<=y+1e-6))sole=Math.max(sole,-Math.min(q['heel'+s].y,q['toe'+s].y)*to.scale*1000)})
    const raw=slip(planted(to,a,clip,ratio),clip.contacts,clip.rate),done=slip(planted(to,b,clip,ratio),clip.contacts,clip.rate)
    out.bodies[body]={rawSlipMillimetres:raw,slipMillimetres:done,contactDriftMillimetres:Math.abs(done-raw),sinkMillimetres:sole};out.endpointMillimetres=Math.max(out.endpointMillimetres,end)
  }
  const source=built.raw[id].markers??built.manifest.clips[id].markers
  clip.markers.forEach((m,i)=>{out.markerMilliseconds=Math.max(out.markerMilliseconds,Math.abs(m.at-source[i].at)*1000)})
  if(clip.loop){
    const a=sample({...clip,loop:false},0).pose,b=sample({...clip,loop:false},clip.seconds).pose,step=(x,y)=>Math.max(...Object.keys(x.turns).map(r=>degreesBetween(x.turns[r],y.turns[r])))
    out.loopDegrees=step(a,b);out.loopMillimetres=Math.hypot(...a.hips.map((v,i)=>v-b.hips[i]))*rig.scale*1000
    // Speed over the seam next to the fastest step inside the cycle.
    const at=i=>sample(clip,i/clip.rate).pose,change=i=>Math.max(...Object.keys(a.turns).map(r=>Math.abs(degreesBetween(at(i).turns[r],at(i+1).turns[r])-degreesBetween(at(i-1).turns[r],at(i).turns[r]))))
    out.seamSpeedChangeDegrees=change(clip.frames-1);out.largestSpeedChangeInsideDegrees=Math.max(...Array.from({length:clip.frames-3},(_,i)=>change(i+1)))
  }
  const rawBytes=frames.length*(3+4*Object.keys(frames[0].pose.turns).length+(clip.root.policy==='yaw'?1:0))*4
  return {...out,bytes:built.manifest.clips[id].bytes,rawBytes,bytesShareOfRaw:built.manifest.clips[id].bytes/rawBytes}
}
export function verdict(results,t){
  const fails=[]
  for(const [id,m] of Object.entries(results.clips))for(const [k,v] of Object.entries(t)){
    if(k==='note'||k==='decodeMilliseconds')continue
    const got=k==='contactDriftMillimetres'?Math.max(...Object.values(m.bodies).map(b=>b[k])):m[k]
    if(got!==undefined&&!(got<=v))fails.push(`${id} ${k} ${got} > ${v}`)
  }
  return fails
}
export function study(built){
  const clips=Object.fromEntries(Object.keys(built.manifest.clips).map(id=>[id,measure(built,id)]))
  return {schema:1,packBytes:built.pack.length,packGzipBytes:gzipSync(built.pack).length,manifestBytes:Buffer.byteLength(built.text),manifestGzipBytes:gzipSync(built.text).length,clips}
}
export function decodeTime(built){
  const all=()=>{const t=performance.now();for(const id in built.manifest.clips)decode(built.manifest,built.pack,id);return performance.now()-t}
  const first=all(),times=Array.from({length:200},all);return {first,median:pick(times,.5)}
}
/** Animated PNG: every browser plays it, and it needs no encoder. */
export function apng(pages,delay){
  const chunk=(type,data)=>{const b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length);b.write(type,4,'latin1');data.copy(b,8);b.writeUInt32BE(crc32(b.subarray(4,8+data.length)),8+data.length);return b}
  const {width,height}=pages[0],still=png(pages[0]),out=[still.subarray(0,33)],ctl=Buffer.alloc(8);let n=0
  ctl.writeUInt32BE(pages.length);out.push(chunk('acTL',ctl))
  pages.forEach((page,i)=>{
    const f=Buffer.alloc(26);[n++,width,height,0,0].forEach((v,k)=>f.writeUInt32BE(v,k*4));f.writeUInt16BE(delay,20);f.writeUInt16BE(1000,22);out.push(chunk('fcTL',f))
    // Filter 1 on rows: flat backgrounds then pack well.
    const raw=Buffer.alloc((width*3+1)*height)
    for(let y=0;y<height;y++){const o=y*(width*3+1);raw[o]=1;for(let x=0;x<width*3;x++)raw[o+1+x]=page.pixels[y*width*3+x]-(x>2?page.pixels[y*width*3+x-3]:0)}
    const data=deflateSync(raw,{level:9})
    if(i===0)out.push(chunk('IDAT',data));else{const d=Buffer.alloc(4+data.length);d.writeUInt32BE(n++);data.copy(d,4);out.push(chunk('fdAT',d))}
  })
  out.push(chunk('IEND',Buffer.alloc(0)));return Buffer.concat(out)
}
export async function run(out){
  const built=compile(readJson(join(HOME,'catalog.json'),'catalog.json')),{map,rig}=built,{manifest,pack}=openLibrary(HOME,map)
  const results=study(built),time=decodeTime(built),tolerances=readJson(join(HOME,'tolerances.json'),'tolerances.json')
  writeFileSync(join(out,'results.json'),JSON.stringify(results,(_,v)=>typeof v==='number'?+v.toFixed(4):v,1)+'\n')
  const rt=await shipped(),bodies=Object.fromEntries(ids.map(i=>[i,mesh(rt,map,i)])),clips=Object.fromEntries(Object.keys(manifest.clips).map(id=>[id,decode(manifest,pack,id)]))
  const today=(await keyWalk({ownArms:true})).clips.walk,W=210,H=360,SMALL=.7
  const at=(id,t)=>{const c=clips[id];return sample(c,c.loop?t:t%(c.seconds+.6))},angle={'greet.wave':20,'greet.bow':55,'move.turn.left':20,'move.walk':60,'rest.sit':65}
  // The seat is behind the sitting clip's start. Centre it for drawing only.
  const centre=(id,pose)=>id==='rest.sit'?{...pose,hips:[pose.hips[0],pose.hips[1],pose.hips[2]-.15]}:pose
  const page=(w,h)=>({width:w,height:h,pixels:new Uint8Array(w*h*3).fill(232)})
  const FPS=15,LENGTH=6,pages=[]
  for(let f=0;f<LENGTH*(today.length-1)/2;f++){
    const t=f/FPS,w=Math.round(W*SMALL),h=Math.round(H*SMALL),p=page(w*6,h),cell=(c,pose,a)=>draw(p,c,0,w,h,bodies.reference,pose,a)
    cell(0,today[(f*2)%(today.length-1)].pose,angle['move.walk'])
    ;['move.walk','greet.wave','greet.bow','move.turn.left','rest.sit'].forEach((id,i)=>{const s=at(id,t);cell(i+1,centre(id,s.pose),angle[id]-s.yaw*180/Math.PI)})
    // Fewer shades: the file is a third of the size and still shows the motion.
    for(let i=0;i<p.pixels.length;i++)p.pixels[i]&=0xf0
    pages.push(p)
  }
  writeFileSync(join(out,'motion.png'),apng(pages,Math.round(1000/FPS)))
  const sheet=page(W*8,H*4),show=(r,c,body,pose,a)=>draw(sheet,c,r,W,H,bodies[body],pose,a)
  for(let c=0;c<8;c++){
    show(0,c,'reference',today[Math.round(c*28/8)].pose,60)
    ids.forEach((body,r)=>{const s=sample(clips['move.walk'],c*clips['move.walk'].seconds/8);show(r+1,c,body,retarget(rig,rigBody(map,body),s.pose).pose,60)})
  }
  writeFileSync(join(out,'walk.png'),png(sheet))
  const others=['greet.wave','greet.bow','move.turn.left','rest.sit'],second=page(W*8,H*others.length)
  others.forEach((id,row)=>{for(let c=0;c<8;c++){const s=sample(clips[id],c*clips[id].seconds/7);draw(second,c,row,W,H,bodies.reference,centre(id,s.pose),angle[id]-s.yaw*180/Math.PI)}})
  writeFileSync(join(out,'clips.png'),png(second))
  return {results,time,fails:verdict(results,tolerances).concat(time.first>tolerances.decodeMilliseconds?[`first decode ${time.first}`]:[])}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2]){console.error('usage: study.mjs OUT');process.exit(2)}
  const {results,time,fails}=await run(process.argv[2])
  for(const [id,m] of Object.entries(results.clips))console.log(id,JSON.stringify(m,(_,v)=>typeof v==='number'?+v.toFixed(3):v))
  console.log(`decode all: first ${time.first.toFixed(2)} ms, median ${time.median.toFixed(3)} ms`,JSON.stringify({...results,clips:undefined}));console.log(fails.length?'FAILS\n'+fails.join('\n'):'within every tolerance')
}
