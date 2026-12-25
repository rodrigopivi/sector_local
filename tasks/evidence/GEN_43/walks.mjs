// Walk a resident over the installed city's ground and measure the real shoes.
// Used by study.mjs and tests/gen_43.test.mjs. No browser or GPU.
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_43/cache-'+process.pid,logLevel:'error'})
export const T=await server.ssrLoadModule('three/webgpu')
const [{validatePack},{resolvePack},{marketFloor},{bindResident},{createResident},{SceneSession},M,{clipRegistry},{prepareMotion},F,{cathedral},{createGait},contactModule]=await Promise.all(
  ['generative/validate','generative/resolve','mercaderes/route','generative/adapters/resident','residents/pilot','gen-core','residents/model','generative/motion/actions/library','generative/motion/actions/resident','footPlant','traversal','gait','generative/motion/contact/resident'].map(p=>server.ssrLoadModule(p==='gen-core'?p:'/src/'+p+'.ts')))
await server.close()
export const {createContact,HOLD}=contactModule
const read=p=>JSON.parse(readFileSync(p,'utf8')),motion=readFileSync('content/fixtures/gen42/motion.json','utf8'),families=read('content/fixtures/gen04/families.json')
const pack=validatePack(readFileSync('content/fixtures/gen31/mercaderes.json','utf8'),read('content/fixtures/gen03/cities.json')[0])
const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
const registry=clipRegistry(()=>async f=>new Uint8Array(readFileSync('content/fixtures/gen41/'+f)))
export const city=F.groundSampler()
export const STATURES={short:1.5,reference:1.65,tall:1.85}
const line=(a,b)=>({from:a,to:b}),side=lx=>line(cathedral.world(lx,4.5),cathedral.world(lx,-1.5))
const back=r=>line(r.to,r.from)
export const ROUTES={
  level:line({x:-6,z:38},{x:0,z:38}),
  'slope up':line({x:86,z:-430.5},{x:86,z:-435.5}),'slope down':line({x:86,z:-435.5},{x:86,z:-430.5}),
  'ramp and steps up':line({x:58,z:-65},{x:51,z:-65}),'ramp and steps down':line({x:51,z:-65},{x:58,z:-65}),
  'curb up':line({x:62,z:-40},{x:67,z:-40}),'curb down':line({x:67,z:-40},{x:62,z:-40}),
  'side steps up':side(38),'side steps down':back(side(38)),'far side steps up':side(-38),'far side steps down':back(side(-38)),
  'flight up':line({x:-20,z:-54},{x:-20,z:-60}),'flight down':line({x:-20,z:-60},{x:-20,z:-54}),
}

/** A resident standing at the origin of its own group, which the host moves. shoes lists the lowest 3 cm of each shoe. */
export async function resident(stature=1.65,style='warm',reduced=()=>false){
  const scene=resolvePack(pack,{families,ground:marketFloor,scenario:{id:'height',packId:pack.id,contentVersion:pack.contentVersion,records:{'keeper.pilot':{heightM:stature}}}})
  const spec={...bindResident(pack,scene,'keeper.pilot',read('content/pilot/keeper.json'),{gaze:true}),transform:{x:0,y:0,z:0,yaw:0},gesture:'wave'}
  const actor=createResident(spec,{data,materials:[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]}),box={},d=JSON.parse(motion);for(const r of d.requests)r.style=style
  const session=new SceneSession();(await session.prepare(box,[async(b,s)=>{b.performer=(await prepareMotion(JSON.stringify(d),scene,registry,s)).bind(actor,{reduced})}])).activate()
  const g=actor.mesh.geometry.attributes,bones=actor.mesh.skeleton.bones,shoes=['footL','footR'].map(n=>{const b=bones.findIndex(x=>x.name===n),l=[];for(let i=0;i<g.position.count;i++)if(g.position.getY(i)<.03)for(let c=0;c<4;c++)if(g.skinIndex.getComponent(i,c)===b&&g.skinWeight.getComponent(i,c)>.5)l.push(i);return l})
  return {actor,performer:box.performer,session,bones:Object.fromEntries(bones.map(b=>[b.name,b])),shoes,k:stature/M.STATURE,list:bones}
}
const v=new T.Vector3()
export function shoeVertices({actor,list,shoes}){
  const {mesh}=actor,g=mesh.geometry.attributes;actor.root.updateMatrixWorld(true)
  const m=list.map((b,i)=>b.matrixWorld.clone().multiply(mesh.skeleton.boneInverses[i]))
  return shoes.map(l=>l.map(i=>{const out=new T.Vector3();let total=0;for(let c=0;c<4;c++){const n=g.skinWeight.getComponent(i,c);if(!n)continue;total+=n;out.addScaledVector(v.fromBufferAttribute(g.position,i).applyMatrix4(m[g.skinIndex.getComponent(i,c)]),n)}return out.divideScalar(total)}))
}
/** The crowd's walk (src/pedestrians.ts pose(), district branch) on this resident's joints: the procedural control. */
export function crowdWalk(r,ground){
  const gait=createGait(),b=r.bones,k=r.k,leg={thigh:-b.shinL.position.y,shin:-b.footL.position.y},ankle=.0726,reachMax=leg.thigh+leg.shin
  return (dt,speed,at,yaw)=>{
    r.actor.update(dt);r.actor.root.updateMatrixWorld(true)
    const body=gait.update(dt,speed/k,false,false,0),cy=Math.cos(yaw),sy=Math.sin(yaw),lifts=[],pitches=[]
    ;[-1,1].forEach((s,j)=>{const z=body.feet[j].z*k,h=F.footSupport(ground,at.x+s*.081*k*cy+z*sy,at.z-s*.081*k*sy+z*cy,-sy,-cy,at.y);lifts[j]=h.offset/k;pitches[j]=h.pitch})
    let standY=body.height*reachMax/.87+.033*Math.min(1,speed);body.feet.forEach((f,j)=>{standY=Math.min(standY,ankle+f.lift+lifts[j]+Math.sqrt(Math.max(0,(reachMax*.999)**2-f.z**2)))})
    b.hips.position.set(0,standY,0);b.hips.rotation.set(0,0,0)
    ;['L','R'].forEach((n,j)=>{const f=body.feet[j],down=standY-ankle-f.lift-lifts[j],z=f.z,bend=Math.acos(Math.max(-1,Math.min(1,(down*down+z*z-leg.thigh**2-leg.shin**2)/(2*leg.thigh*leg.shin)))),hip=Math.atan2(-z,down)+Math.atan2(leg.shin*Math.sin(bend),leg.thigh+leg.shin*Math.cos(bend))
      b['thigh'+n].rotation.set(hip,0,0);b['shin'+n].rotation.set(-bend,0,0);b['foot'+n].rotation.set(-hip+bend+f.pitch+pitches[j],0,0)})
    return {L:body.feet[0].contact,R:body.feet[1].contact,weight:1}
  }
}
/**
 * mode: 'clip' without correction, 'contact' with it, 'crowd' for today's gait.
 * step(i) gives each frame's seconds. each(state) may act as the host.
 */
export async function walk(route,{stature=1.65,mode='contact',speed=1.25,ground=city,step=()=>1/60,each,after,measure=true,seconds,enabled,reduced}={}){
  const r=await resident(stature,'warm',reduced),{from,to}=route,length=Math.hypot(to.x-from.x,to.z-from.z),dx=(to.x-from.x)/length,dz=(to.z-from.z)/length,yaw=Math.atan2(-dx,-dz)
  const at={x:from.x,z:from.z,y:ground(from)??0},contact=mode==='contact'?createContact(r.actor,{ground,enabled}):null,crowd=mode==='crowd'?crowdWalk(r,ground):null
  const place=()=>{r.actor.root.position.set(at.x,at.y,at.z);r.actor.root.rotation.set(0,yaw,0)};place()
  const h={r,at,contact,playback:null,speed,pace:0,walked:0,time:0,log:[]};if(mode!=='crowd')h.playback=r.performer.play('keeper.walk')
  let last=null,run=[0,0]
  for(let i=0;seconds?h.time<seconds:h.walked<length;i++){
    const dt=step(i);each?.(h,i)
    h.pace+=Math.max(-4*dt,Math.min(4*dt,h.speed-h.pace));const d=h.pace*dt;h.walked+=d;h.time+=dt;at.x=from.x+dx*h.walked;at.z=from.z+dz*h.walked;at.y=ground(at)??at.y;place()
    let feet
    if(crowd)feet=crowd(dt,h.pace,at,yaw)
    else{r.performer.update(dt,d);feet=h.playback?.contact??null;contact?.update(dt,feet)}
    const f={dt,time:h.time,y:at.y,feet,root:r.actor.root.position.toArray(),bones:r.list.map(b=>b.quaternion.clone()),knees:['shinL','shinR'].map(n=>2*Math.atan2(-r.bones[n].quaternion.x,r.bones[n].quaternion.w))}
    if(measure){
      const shoes=shoeVertices(r),points=shoes.map(l=>l.map(p=>({x:p.x,z:p.z,h:p.y-(ground(p)??at.y)})))
      // Depth is the shortest way out: up, or back out of a riser it only grazes.
      const deep=p=>{let d=-p.h;if(d>.002)for(const r of [.005,.01,.02,.03])if(r<d)for(let a=0;a<8;a++){const g=ground({x:p.x+r*Math.cos(a*Math.PI/4),z:p.z+r*Math.sin(a*Math.PI/4)});if(g!==undefined)d=Math.min(d,Math.max(r,g-p.y))}return d}
      f.sink=shoes.map(l=>Math.max(...l.map(p=>deep({x:p.x,y:p.y,z:p.z,h:p.y-(ground(p)??at.y)}))))
      f.low=points.map(l=>Math.min(...l.map(p=>p.h)));f.hips=v.setFromMatrixPosition(r.bones.hips.matrixWorld).y;f.slip=[0,0]
      if(last)points.forEach((l,j)=>{const down=feet&&feet[j?'R':'L']&&feet.weight>=1,floor=f.low[j]
        // The standing vertices: those within 6 mm of the shoe's lowest in both frames.
        const both=down?l.map((p,n)=>p.h<floor+.006&&last.points[j][n].h<last.low[j]+.006?Math.hypot(p.x-last.points[j][n].x,p.z-last.points[j][n].z):Infinity):[];const m=Math.min(...both,Infinity)
        run[j]=down&&m<Infinity?run[j]+m:0;f.slip[j]=run[j]})
      last={points,low:f.low}
    }
    h.log.push(f);after?.(h,i)
  }
  return h
}
/** Worst figures after the walk has blended in. */
export function figures({log},skip=.5){
  const out={slipMm:0,sinkMm:0,gapMm:0,gapShare:0,kneeDegrees:0,kneeSpeed:0,pelvisMmPerFrame:0};let n=0,open=0
  log.forEach((f,i)=>{if(f.time<skip||!i)return;const p=log[i-1]
    out.sinkMm=Math.max(out.sinkMm,...f.sink.map(v=>v*1000));out.slipMm=Math.max(out.slipMm,...f.slip.map(v=>v*1000))
    ;[0,1].forEach(j=>{out.kneeDegrees=Math.max(out.kneeDegrees,f.knees[j]*57.2958);out.kneeSpeed=Math.max(out.kneeSpeed,Math.abs(f.knees[j]-p.knees[j])/f.dt*57.2958)
      if(f.feet?.[j?'R':'L']&&f.feet.weight>=1){n++;out.gapMm=Math.max(out.gapMm,f.low[j]*1000);if(f.low[j]>.003)open++}})
    out.pelvisMmPerFrame=Math.max(out.pelvisMmPerFrame,Math.abs(f.hips-p.hips)*1000/(f.dt*60))})
  out.gapShare=n?open/n:0;return out
}
