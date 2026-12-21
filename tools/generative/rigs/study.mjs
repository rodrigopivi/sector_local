// Measure and draw the GEN_39 retargets. Offline only.
//   node tools/generative/rigs/study.mjs OUT
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {deflateSync,crc32} from 'node:zlib'
import {Matrix4,Vector3} from 'three/webgpu'
import {FIXTURES,SHAPE,STATURES,residentShape,shipped} from './export.mjs'
import {readRigMap} from './rigmap.mjs'
import {capture,degreesBetween,forward,jointAt,limitBreaks,points,retarget,rigBody,turnAt} from './retarget.mjs'
import {crowdPoser} from '../bodies/control.mjs'

const json=n=>JSON.parse(readFileSync(join(FIXTURES,n),'utf8'))
const max=a=>a.reduce((m,v)=>Math.max(m,v),0)
export function load(){
  const resident=readRigMap(join(FIXTURES,'resident.rig.json')),player=readRigMap(join(FIXTURES,'player.rig.json'))
  return {resident,player,tolerances:json('tolerances.json'),asymmetric:json('asymmetric.pose.json'),stride:json('stride.pose.json'),relaxed:json('stride-relaxed.pose.json')}
}
/** Largest turn and hips difference between two poses of one rig. */
export function difference(rig,a,b){
  return {degrees:max(Object.keys(a.turns).map(r=>degreesBetween(a.turns[r],b.turns[r]))),
    millimetres:Math.hypot(...a.hips.map((v,i)=>v-b.hips[i]))*rig.scale*1000}
}

/** Errors of one clip moved from one rig to another, in world units of the target. */
export function measure(from,to,frames,options){
  const out={roundTripDegrees:0,roundTripMillimetres:0,orientationDegrees:0,soleMillimetres:0,ankleMillimetres:0,stridePercent:0,armReachPercent:0,shortMillimetres:0,limitBreaks:0}
  const k=to.reach/from.reach,world=to.scale*1000,worst=(n,v)=>{out[n]=Math.max(out[n],v)}
  let strideA=0,strideB=0
  for(const pose of frames){
    const moved=retarget(from,to,pose,options),back=retarget(to,from,moved.pose,options).pose
    const d=difference(from,pose,back);worst('roundTripDegrees',d.degrees);worst('roundTripMillimetres',d.millimetres)
    const wa=forward(from,pose),wb=forward(to,moved.pose),a=points(from,pose),b=points(to,moved.pose)
    for(const role of ['hips','chest','head','armL','armR','elbowL','elbowR','footL','footR'])
      worst('orientationDegrees',degreesBetween(turnAt(from,wa,role).toArray(),turnAt(to,wb,role).toArray()))
    for(const s of 'LR'){
      const lift=a['ankle'+s].y-from.ankle,level=Math.abs(a['heel'+s].y-a['toe'+s].y)<.002
      if(lift<.0005&&level)worst('soleMillimetres',Math.max(Math.abs(b['heel'+s].y),Math.abs(b['toe'+s].y))*world)
      const ha=jointAt(from,wa,'thigh'+s),hb=jointAt(to,wb,'thigh'+s)
      const want=new Vector3(hb.x+(a['ankle'+s].x-ha.x)*k,to.ankle+lift*k,hb.z+(a['ankle'+s].z-ha.z)*k)
      worst('ankleMillimetres',want.distanceTo(b['ankle'+s])*world)
      // Shoulder to wrist as a share of a straight arm.
      const share=(rig,p)=>p['wrist'+s].distanceTo(p['shoulder'+s])/(new Vector3(...rig.body.neutral[rig.at['elbow'+s]].position).length()+Math.abs(rig.body.tips['elbow'+s][1]))
      worst('armReachPercent',Math.abs(share(to,b)/share(from,a)-1)*100)
    }
    strideA=Math.max(strideA,Math.abs(a.ankleL.z-a.ankleR.z));strideB=Math.max(strideB,Math.abs(b.ankleL.z-b.ankleR.z))
    worst('shortMillimetres',moved.short*world);out.limitBreaks+=limitBreaks(to,moved.pose).length
  }
  out.stridePercent=Math.abs(strideB/to.reach/(strideA/from.reach)-1)*100
  out.stepMetres=strideB*to.scale;out.rootSpeedRatio=k*to.scale/from.scale
  return out
}
export const passes=(m,t)=>Object.entries(t).filter(([n])=>n in m).every(([n,v])=>m[n]<=v)&&m.limitBreaks===0

/** The shipped crowd's own walk and bench poses, read back through the contract. */
export function shippedPoses(rt,resident){
  const poser=crowdPoser(rt),out={}
  for(const [id,stature] of Object.entries(STATURES)){
    const body=rt.M.bodyPositions(rt.data,residentShape(stature));rt.M.sculptFace(body,[],SHAPE.weight)
    out[id]={rig:rt.P.rigFor(body),stature,weight:SHAPE.weight}
  }
  const ids=Object.keys(out),items=ids.map(i=>out[i]),result=Object.fromEntries(ids.map(i=>[i,{walk:[],sit:null}]))
  const read=(id,flat)=>capture(rigBody(resident,id),flat.map(m=>new Matrix4().fromArray(m)))
  for(let f=0;f<8;f++){poser.put(poser.walker,items).forEach((m,i)=>result[ids[i]].walk.push(read(ids[i],m)));poser.step(6)}
  poser.put(poser.sitter,items).forEach((m,i)=>{result[ids[i]].sit=read(ids[i],m)})
  poser.crowd.dispose()
  return result
}

// ── Drawing ──
const COLOUR={skin:[196,148,118],outfit:[74,116,160],shoes:[60,52,48],hair:[44,34,28]}
export function mesh(rt,resident,id){
  const {M,data}=rt,body=M.bodyPositions(data,residentShape(STATURES[id]));M.sculptFace(body,[],SHAPE.weight)
  const g=M.residentGeometry(data,body,{style:'plain',outfit:'male_casualsuit02',shoes:'shoes01',hat:null,hair:'short02'},
    {top:[1,1,1],bottom:[1,1,1],hair:[1,1,1],skin:[1,1,1]},M.faceTile(0))
  const rig=rigBody(resident,id),counts=['head','body','eyes','male_casualsuit02','shoes01','short02'].map(n=>data.view(n+'.pos').length)
  const tint=[COLOUR.skin,COLOUR.skin,[240,240,240],COLOUR.outfit,COLOUR.shoes,COLOUR.hair],part=[]
  counts.forEach((n,i)=>{for(let k=0;k<n;k++)part.push(tint[i])})
  if(part.length!==g.getAttribute('position').count)throw Error('Unexpected resident geometry order')
  const bind={hips:rig.body.bind[rig.at.hips].position,turns:Object.fromEntries(rig.map.joints.filter(j=>j.role!=='root').map(j=>[j.role,rig.body.bind[rig.at[j.role]].rotation]))}
  return {g,part,rig,inverse:forward(rig,bind).map(m=>m.invert())}
}
export function skinned({g,rig,inverse},pose){
  const moved=forward(rig,pose).map((m,i)=>m.multiply(inverse[i]).elements)
  const p=g.getAttribute('position').array,si=g.getAttribute('skinIndex').array,sw=g.getAttribute('skinWeight'),out=new Float32Array(p.length)
  for(let v=0;v<p.length/3;v++){
    const x=p[v*3],y=p[v*3+1],z=p[v*3+2];let total=0
    for(let k=0;k<4;k++){
      const w=sw.getComponent(v,k);if(!w)continue
      const m=moved[si[v*4+k]];total+=w
      for(let a=0;a<3;a++)out[v*3+a]+=w*(m[a]*x+m[4+a]*y+m[8+a]*z+m[12+a])
    }
    for(let a=0;a<3;a++)out[v*3+a]*=rig.scale/total
  }
  return out
}
/** Orthographic z-buffer. angle 0 looks at the face, 90 at the body's right side. */
export function draw(page,column,row,w,h,m,pose,angle){
  const v=skinned(m,pose),index=m.g.getIndex().array,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t),scale=h/2.05,n=v.length/3
  const X=new Float32Array(n),Y=new Float32Array(n),D=new Float32Array(n)
  for(let i=0;i<n;i++){const x=v[i*3],z=v[i*3+2];X[i]=w/2+(-x*c-z*s)*scale;Y[i]=h-12-v[i*3+1]*scale;D[i]=z*c-x*s}
  const depth=new Float32Array(w*h).fill(Infinity)
  for(let f=0;f<index.length;f+=3){
    const a=index[f],b=index[f+1],d=index[f+2],area=(X[b]-X[a])*(Y[d]-Y[a])-(Y[b]-Y[a])*(X[d]-X[a])
    if(Math.abs(area)<1e-9)continue
    const e=[0,1,2].map(k=>v[b*3+k]-v[a*3+k]),q=[0,1,2].map(k=>v[d*3+k]-v[a*3+k])
    const nx=e[1]*q[2]-e[2]*q[1],ny=e[2]*q[0]-e[0]*q[2],nz=e[0]*q[1]-e[1]*q[0],length=Math.hypot(nx,ny,nz)||1
    // Light from above the camera's left shoulder.
    const lx=-c*.75-s*.45,lz=s*-.45-c*.75,light=.38+.62*Math.abs((nx*lx+ny*.5+nz*lz)/length/Math.hypot(lx,.5,lz)),tint=m.part[a]
    for(let y=Math.max(0,Math.ceil(Math.min(Y[a],Y[b],Y[d])-.5));y<=Math.min(h-1,Math.max(Y[a],Y[b],Y[d])-.5);y++)
      for(let x=Math.max(0,Math.ceil(Math.min(X[a],X[b],X[d])-.5));x<=Math.min(w-1,Math.max(X[a],X[b],X[d])-.5);x++){
        const px=x+.5,py=y+.5,wb=((px-X[a])*(Y[d]-Y[a])-(py-Y[a])*(X[d]-X[a]))/area,wd=((X[b]-X[a])*(py-Y[a])-(Y[b]-Y[a])*(px-X[a]))/area
        if(wb<0||wd<0||wb+wd>1)continue
        const z=D[a]*(1-wb-wd)+D[b]*wb+D[d]*wd
        if(z>=depth[y*w+x])continue
        depth[y*w+x]=z
        const o=((row*h+y)*page.width+column*w+x)*3
        for(let k=0;k<3;k++)page.pixels[o+k]=tint[k]*light
      }
  }
}
export function png({width,height,pixels}){
  const raw=Buffer.alloc((width*3+1)*height)
  for(let y=0;y<height;y++)Buffer.from(pixels.buffer,y*width*3,width*3).copy(raw,y*(width*3+1)+1)
  const chunk=(type,data)=>{const b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length);b.write(type,4,'latin1');data.copy(b,8);b.writeUInt32BE(crc32(b.subarray(4,8+data.length)),8+data.length);return b}
  const head=Buffer.alloc(13);head.writeUInt32BE(width);head.writeUInt32BE(height,4);head[8]=8;head[9]=2
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
function sheet(path,rows,w,h){
  const page={width:w*rows[0].length,height:h*rows.length};page.pixels=new Uint8Array(page.width*page.height*3).fill(232)
  rows.forEach((cells,r)=>cells.forEach(([m,pose,angle],c)=>draw(page,c,r,w,h,m,pose,angle)))
  writeFileSync(path,png(page))
}

export async function run(out){
  const began=performance.now(),d=load(),rt=await shipped(),ids=Object.keys(STATURES)
  const player=rigBody(d.player),body=Object.fromEntries(ids.map(i=>[i,rigBody(d.resident,i)])),own=shippedPoses(rt,d.resident)
  const clips={asymmetric:[body.reference,[d.asymmetric.pose]],stride:[player,d.stride.frames],relaxed:[player,d.relaxed.frames]}
  const results={schema:1,tolerances:d.tolerances,clips:{},copyOnly:{},shipped:{}}
  for(const [n,[from,frames]] of Object.entries(clips)){
    results.clips[n]=Object.fromEntries(ids.map(i=>{const m=measure(from,body[i],frames);return [i,{pass:passes(m,d.tolerances),...m}]}))
    results.copyOnly[n]=Object.fromEntries(ids.map(i=>{const m=measure(from,body[i],frames,{solveLegs:false});return [i,{pass:passes(m,d.tolerances),...m}]}))
  }
  for(const i of ids){
    const frames=[...own[i].walk,own[i].sit]
    results.shipped[i]={limitBreaks:frames.flatMap(p=>limitBreaks(body[i],p)),...Object.fromEntries(ids.filter(j=>j!==i).map(j=>['to-'+j,measure(body[i],body[j],frames)]))}
  }
  writeFileSync(join(out,'results.json'),JSON.stringify(results,(_,v)=>typeof v==='number'?+v.toFixed(5):v,1)+'\n')
  const meshes=Object.fromEntries(ids.map(i=>[i,mesh(rt,d.resident,i)])),to=(n,i,f=0)=>retarget(clips[n][0],body[i],clips[n][1][f]).pose
  sheet(join(out,'asymmetric.png'),[ids.flatMap(i=>[[meshes[i],to('asymmetric',i),0],[meshes[i],to('asymmetric',i),90]])],340,440)
  // Rows: the crowd's own walk, the player's stride, the same stride with relaxed arms.
  const phase=(n,f)=>[meshes.reference,to(n,'reference',f),70]
  const start=own.reference.walk.reduce((b,p,i)=>{const z=points(body.reference,p).ankleL.z;return z<b[0]?[z,i]:b},[9,0])[1]
  sheet(join(out,'stride-arms.png'),[[0,1,2,3].map(q=>[meshes.reference,own.reference.walk[(start+q*2)%8],70]),[0,4,8,12].map(f=>phase('stride',f)),[0,4,8,12].map(f=>phase('relaxed',f))],270,440)
  sheet(join(out,'stride-statures.png'),ids.map(i=>[0,4,8,12].map(f=>[meshes[i],to('relaxed',i,f),f%8?0:90])),270,440)
  return {results,seconds:(performance.now()-began)/1000}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2]){console.error('usage: study.mjs OUT');process.exit(2)}
  const {results,seconds}=await run(process.argv[2])
  const brief=o=>Object.entries(o).forEach(([n,v])=>Object.entries(v).forEach(([i,m])=>console.log(n,i,JSON.stringify(m,(_,x)=>typeof x==='number'?+x.toFixed(4):x))))
  brief(results.clips);console.log('copy only');brief(results.copyOnly);console.log('shipped');brief(results.shipped);console.log(seconds.toFixed(1)+' s')
}
