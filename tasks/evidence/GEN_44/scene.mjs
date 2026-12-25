// One resident, a small host navigation and the installed city's ground.
// Used by study.mjs and tests/gen_44.test.mjs. No browser or GPU.
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {createHost,facts,points,problems,routeFrom} from './host.mjs'
export {facts,points,problems}

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_44/cache-'+process.pid,logLevel:'error'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
export const T=await server.ssrLoadModule('three/webgpu')
const {validatePack}=await load('generative/validate'),{resolvePack}=await load('generative/resolve'),{marketFloor}=await load('mercaderes/route'),{bindResident}=await load('generative/adapters/resident'),{createResident}=await load('residents/pilot'),{SceneSession}=await server.ssrLoadModule('gen-core'),M=await load('residents/model')
const {clipRegistry,libraryKey}=await load('generative/motion/actions/library'),{prepareMotion}=await load('generative/motion/actions/resident'),{createContact}=await load('generative/motion/contact/resident')
export const S=await load('generative/motion/seating/seat'),R=await load('generative/motion/seating/resident')
const {groundSampler}=await load('footPlant'),{cathedral,collisionLayout}=await load('traversal'),{clearance}=await load('pedestrians')
await server.close()
export {cathedral}
const read=p=>JSON.parse(readFileSync(p,'utf8')),motion=readFileSync('content/fixtures/gen42/motion.json','utf8'),families=read('content/fixtures/gen04/families.json')
const pack=validatePack(readFileSync('content/fixtures/gen31/mercaderes.json','utf8'),read('content/fixtures/gen03/cities.json')[0])
const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
const registry=clipRegistry(()=>async f=>new Uint8Array(readFileSync('content/fixtures/gen41/'+f)))
export const city=groundSampler(),SEATS=read('content/fixtures/gen44/seats.json').seats,STATURES={short:1.5,reference:1.65,tall:1.85}
const {blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
/** Obstacles, less the block a named seat stands in, plus any extra people as [x,z]. */
export const clearOf=(people=[])=>(x,z,id)=>{
  const s=SEATS.find(s=>s.id===id)
  const rest=s?blocks.filter(b=>{const dx=s.x-b.x,dz=s.z-b.z;return Math.abs(b.c*dx-b.s*dz)>b.w||Math.abs(b.s*dx+b.c*dz)>b.d}):blocks
  return Math.min(clearance(x,z,rest),...people.map(([a,b])=>Math.hypot(x-a,z-b)-.25))
}

export async function stage({stature=1.65,at,yaw=0,ground=city,seats=SEATS,people=[],style='warm',alter}={}){
  const scene=resolvePack(pack,{families,ground:marketFloor,scenario:{id:'height',packId:pack.id,contentVersion:pack.contentVersion,records:{'keeper.pilot':{heightM:stature}}}})
  const spec={...bindResident(pack,scene,'keeper.pilot',read('content/pilot/keeper.json'),{gaze:true}),transform:{x:0,y:0,z:0,yaw:0},gesture:'wave'}
  const actor=createResident(spec,{data,materials:[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]}),box={},d=JSON.parse(motion);for(const r of d.requests)r.style=style
  const session=new SceneSession();(await session.prepare(box,[async(b,s)=>{b.performer=(await prepareMotion(JSON.stringify(d),scene,registry,s)).bind(actor);b.clip=(await s.use(registry,libraryKey(d.library))).clip('rest.sit')}])).activate()
  const {performer}=box,clip=alter?alter(box.clip):box.clip,contact=createContact(actor,{ground}),sitting=R.createSitting(actor,clip),ledger=S.createSeats(seats),clear=clearOf(people)
  const bones=actor.mesh.skeleton.bones,by=Object.fromEntries(bones.map(b=>[b.name,b])),leg=(by.shinL.position.length()+by.footL.position.length())*by.root.scale.y
  const g=actor.mesh.geometry.attributes,on=(names,most=Infinity)=>{const w=new Set(names.map(n=>bones.findIndex(b=>b.name===n))),l=[];for(let i=0;i<g.position.count;i++)if(g.position.getY(i)<most)for(let c=0;c<4;c++)if(w.has(g.skinIndex.getComponent(i,c))&&g.skinWeight.getComponent(i,c)>.5){l.push(i);break}return l}
  return Object.assign(createHost({actor,performer,contact,sitting,ledger,ground,clear,seats,by,bones,build:{leg,stature},parts:{shoes:[on(['footL'],.03),on(['footR'],.03)],seat:on(['hips','thighL','thighR'])},Vector3:T.Vector3,resolveSeat:S.resolveSeat},at,yaw),{log:[]})
}
/** Walk in, sit for a while, rise and leave. each(h,frame facts) may interrupt. */
export async function sitDown(id,{rest=1.5,away,step=()=>1/60,each,measure=true,seconds=40,way=0,...options}={}){
  const seat=(options.seats??SEATS).find(s=>s.id===id),probe=await stage({...options,at:{x:seat.x,z:seat.z}}),r=probe.plan(id)
  if(!r.plan)return {reason:r.reason,log:[]}
  const {plan}=r,w=plan.ways[way]??plan.ways[0],h=await stage({...options,at:w.from,yaw:w.yaw});h.plan0=plan
  h.reservation=h.ledger.reserve(id,'keeper.pilot');h.begun=h.sitting.begin(h.reservation,plan);h.go([plan.stand])
  let sat=0,left=false
  for(let i=0;h.time<seconds;i++){
    h.step(step(i));const s=h.sitting.state,f=measure?facts(h,seat):{time:h.time,phase:s.phase};h.log.push(f)
    if(each?.(h,f,i)===false)break
    if(s.phase==='seated'){sat+=step(i);if(sat>rest)h.sitting.rise()}
    if(s.phase==='leave'&&!left){left=true;h.go([away??w.from])}
    if(left&&!h.path.length&&s.phase==='idle'){for(let k=0;k<30;k++){h.step();if(measure)h.log.push(facts(h,seat))}break}
  }
  return h
}
export const ROUTE=routeFrom(cathedral)
/** Run a generator of labels at a frame rate, collecting facts. */
export function play(h,labels,{seat,step=()=>1/60,after,measure=true}={}){
  for(const label of labels){h.step(step(h.frame));const f={label,...measure?facts(h,seat):{phase:h.sitting.state.phase}};h.log.push(f);after?.(h,f)}
  return h
}
/** Smallest gap between each hand and the thigh under it, in metres, square to the cloth. Below 0 is inside it. */
export function hands(h){
  const {mesh}=h.actor,g=mesh.geometry,tri=g.index.array,own=n=>{const b=h.bones.findIndex(x=>x.name===n),l=new Set();for(let i=0;i<g.attributes.position.count;i++)for(let c=0;c<4;c++)if(g.attributes.skinIndex.getComponent(i,c)===b&&g.attributes.skinWeight.getComponent(i,c)>.5)l.add(i);return l}
  const all=points(h,Array.from({length:g.attributes.position.count},(_,i)=>i))
  return ['L','R'].map(s=>{
    const fore=[...own('elbow'+s)],y=i=>g.attributes.position.getY(i),wrist=h.by['elbow'+s].getWorldPosition(new T.Vector3()),far=Math.max(...fore.map(i=>all[i].distanceTo(wrist))),hand=fore.filter(i=>all[i].distanceTo(wrist)>far-.17),leg=own('thigh'+s);let gap=Infinity
    for(let f=0;f<tri.length;f+=3){const [a,b,c]=[tri[f],tri[f+1],tri[f+2]];if(!leg.has(a)||!leg.has(b)||!leg.has(c))continue
      const A=all[a],B=all[b],C=all[c],area=(B.x-A.x)*(C.z-A.z)-(B.z-A.z)*(C.x-A.x);if(area>=-1e-9)continue // upward faces only
      const n=new T.Vector3().crossVectors(B.clone().sub(A),C.clone().sub(A)).normalize()
      for(const i of hand){const p=all[i],u=((p.x-A.x)*(C.z-A.z)-(p.z-A.z)*(C.x-A.x))/area,v=((B.x-A.x)*(p.z-A.z)-(B.z-A.z)*(p.x-A.x))/area;if(u<0||v<0||u+v>1)continue;gap=Math.min(gap,(p.y-(A.y+(B.y-A.y)*u+(C.y-A.y)*v))*Math.abs(n.y))}}
    return gap
  })
}
