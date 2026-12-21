// Pose the GEN_38 bodies with the shipped resident code. Offline only.
//   node tools/generative/bodies/control.mjs OUT
// Reads the rest bodies of extract.py, adds the shipped body, and lets the real
// crowd (pedestrians.ts) pose each rig: the same walker frames and the same
// bench for every arm. Nothing here copies the runtime's gait or seat formulas.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createServer} from 'vite'

export const STUDY=JSON.parse(readFileSync(new URL('study.json',import.meta.url),'utf8'))
export const FRAMES=8

export async function runtime(){
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_38/vite',logLevel:'error'})
  try{
    const [M,P,T]=await Promise.all(['/src/residents/model.ts','/src/pedestrians.ts','three/webgpu'].map(p=>server.ssrLoadModule(p)))
    const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
    return {M,P,T,data}
  }finally{await server.close()}
}

/** Shipped body parameters for one case, with the generator's own stature rule. */
export function shape(stature,build){
  const r=STUDY.resident
  return {gender:r.gender,age:r.age,muscle:build.muscle,weight:build.weight,proportions:r.proportions,asian:r.asian,african:r.african,
    height:Math.min(.7,Math.max(.3,.5+(stature-1.65)*.8))}
}

export function crowdPoser({P,data},frames=FRAMES){
  const crowd=P.pedestrians({data,district:false})
  const plain=p=>!p.dining&&!p.pushchair&&!p.district&&p.look.age>=13
  const walker=crowd.people.findIndex(p=>p.role==='walk'&&plain(p)&&!p.rest)
  const sitter=crowd.people.findIndex(p=>p.role==='sit'&&plain(p))
  const away={x:1e4,y:0,z:1e4}
  // Let the walker reach a steady stride, then sample one full cycle.
  let guard=0
  while((crowd.people[walker].travel??0)<.8&&guard++<1200)crowd.update(1/60,away)
  for(let i=0;i<60;i++)crowd.update(1/60,away)
  // The crowd ignores a zero step and would leave every rig at rest, so redraw
  // with a nanosecond: the gait moves by less than a nanometre per arm.
  const redraw=()=>{if(!crowd.update(1e-9,away))throw new Error('the crowd did not redraw')}
  /** Pose substitute rigs on the current frame, then put the crowd's own back. */
  function put(i,items){
    const p=crowd.people[i],look=p.look,rig=crowd.rigs[i]
    const out=items.map(({rig:r,stature,weight})=>{
      p.look={...look,height:stature,shape:{...look.shape,weight}}
      crowd.rigs[i]=r
      redraw()
      r.root.updateMatrixWorld(true)
      // Bone transforms in the resident's own frame, unscaled (1.75 m body).
      const inverse=r.root.matrixWorld.clone().invert()
      return r.bones.map(b=>inverse.clone().multiply(b.matrixWorld).toArray())
    })
    p.look=look;crowd.rigs[i]=rig
    return out
  }
  const step=(n=1)=>{for(let i=0;i<n;i++)crowd.update(1/60,away)}
  /** Frames in one gait cycle: rising mid-swings of the left thigh. */
  function cycle(){
    const thigh=crowd.rigs[walker].limbs[0].thigh,rises=[]
    let last=thigh.rotation.x
    for(let f=0;f<400&&rises.length<3;f++){
      step()
      if(!(crowd.people[walker].travel>.8))throw new Error('the walker stopped')
      if(last<0&&thigh.rotation.x>=0)rises.push(f)
      last=thigh.rotation.x
    }
    if(rises.length<3)throw new Error('no gait cycle')
    return (rises[2]-rises[0])/2
  }
  return {crowd,walker,sitter,put,step,cycle,frames}
}

export async function run(out){
  const began=performance.now()
  const rt=await runtime(),{M,P,data}=rt
  const items=[]
  for(const [s,stature] of Object.entries(STUDY.statures))for(const [b,build] of Object.entries(STUDY.builds))
    for(const arm of ['control','makehuman','anny']){
      const name=s+'-'+b+'-'+arm
      const body=arm==='control'?M.bodyPositions(data,shape(stature,build)):
        new Float32Array(new Uint8Array(readFileSync(join(out,name+'.f32'))).buffer)
      // The runtime's own face sculpt with neutral features, as residentMesh applies it.
      M.sculptFace(body,[],build.weight)
      const rig=P.rigFor(body)
      rig.root.updateMatrixWorld(true)
      const rest=rig.bones.map(x=>x.matrixWorld.toArray())
      const r=STUDY.resident
      const g=M.residentGeometry(data,body,{style:'plain',outfit:r.outfit,shoes:r.shoes,hat:null,hair:r.hair},
        {top:[1,1,1],bottom:[1,1,1],hair:[1,1,1],skin:[1,1,1]},M.faceTile(0))
      const joints=Object.fromEntries(Object.keys(STUDY_JOINTS).map(j=>[j,M.joint(body,j).toArray()]))
      items.push({name,arm,stature,weight:build.weight,rig,rest,joints,body,g})
    }
  const poser=crowdPoser(rt)
  const poses=[]
  const rigs=()=>items.map(({rig,stature,weight})=>({rig,stature,weight}))
  const person=poser.crowd.people[poser.walker]
  const cycle=poser.cycle()
  let at=0
  for(let f=0;f<poser.frames;f++){
    poses.push({name:'walk'+f,bones:poser.put(poser.walker,rigs())})
    const next=Math.round((f+1)*cycle/poser.frames)
    poser.step(next-at);at=next
  }
  poses.push({name:'sit',bones:poser.put(poser.sitter,rigs())})
  const seat=poser.crowd.people[poser.sitter]
  // A pose equal to rest means the crowd was not driving these rigs.
  const swing=(name,bone)=>{const b=M.BONES.indexOf(bone),m=poses.find(p=>p.name===name).bones[0][b],r=items[0].rest[b]
    return Math.acos(Math.max(-1,Math.min(1,m[4]*r[4]+m[5]*r[5]+m[6]*r[6])))}
  if(swing('sit','thighL')<1.2)throw new Error('the seated thigh is not raised')
  if(Math.max(...Array.from({length:poser.frames},(_,f)=>swing('walk'+f,'shinL')))<.4)throw new Error('the walk does not bend the knee')
  const report={schema:1,walk:{speed:person.travel,cycleFrames:cycle},seat:seat.seat-seat.y,
    items:items.map(({name,arm,stature,weight,rest,joints},i)=>({name,arm,stature,weight,rest,joints,poses:Object.fromEntries(poses.map(p=>[p.name,p.bones[i]]))}))}
  for(const {name,body,g} of items){
    writeFileSync(join(out,name+'.body'),new Uint8Array(body.buffer,body.byteOffset,body.byteLength))
    const position=g.getAttribute('position').array
    writeFileSync(join(out,name+'.pos'),new Uint8Array(position.buffer,position.byteOffset,position.byteLength))
  }
  const g=items[0].g,raw=(n,a)=>writeFileSync(join(out,n),new Uint8Array(a.buffer,a.byteOffset,a.byteLength))
  // Topology, skin and hidden faces are the same for every arm.
  raw('render.index',Uint32Array.from(g.getIndex().array))
  raw('render.skinIndex',Uint8Array.from(g.getAttribute('skinIndex').array))
  raw('render.skinWeight',Float32Array.from(g.getAttribute('skinWeight').array))
  writeFileSync(join(out,'control.json'),JSON.stringify(report))
  poser.crowd.dispose()
  console.log(JSON.stringify({items:items.length,poses:poses.length,walk:report.walk,seat:report.seat,seconds:+((performance.now()-began)/1000).toFixed(1)}))
}
const STUDY_JOINTS=JSON.parse(readFileSync('src/residents/residents.json','utf8')).joints

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2]){console.error('usage: control.mjs OUT');process.exit(2)}
  await run(process.argv[2])
}
