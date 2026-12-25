// Getting on and off every bicycle, from every place a player can stand, frame by frame.
// node tasks/evidence/ANIM_11/measure.mjs ROOT OUT.json    ROOT is the checkout to try, for instance one of the state before
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createServer} from 'vite'
export async function loadGame(root='.'){
  root=resolve(root)
  const server=await createServer({root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:resolve('qa-output/ANIM_11/cache-'+process.pid),logLevel:'error'})
  const load=p=>server.ssrLoadModule('/src/'+p+'.ts'),T=await server.ssrLoadModule('three/webgpu')
  const game={T,...await load('protagonist'),...await load('rideControl'),...await load('vehicles/parking'),...await load('traversal'),...await load('plaza')}
  await server.close()
  return game
}
const DT=1/60,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),NONE={drive:0,brake:0,steer:0}
function share(game){
  const scene=new game.T.Scene(),actor=game.protagonist();scene.add(actor.root)
  return {scene,actor,ride:game.createRideControl(scene),blocks:[...game.createTraversal(game.estimates.bays,game.estimates.floor).blocks],sample:game.groundSampler()}
}
/** A player on foot beside bicycles, run as walk.ts runs them. */
export function stage(game,feet,yaw,{reduced=false,speed=0}={}){
  const {T}=game,{scene,actor,ride,blocks,sample}=game.shared??=share(game),{hips,chest,head,limbs}=actor.joints
  const ground=p=>sample(p)??feet.y??0
  ride.reset();ride.attach([...blocks])
  const s={actor,ride,scene,feet:{x:feet.x,y:ground(feet),z:feet.z},time:0,off:null}
  const list=[actor.root,hips,chest,head,...limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow])],hand=new T.Vector3(0,-.335,0)
  const pose=v=>{actor.root.position.set(s.feet.x,s.feet.y,s.feet.z);actor.pose(DT,v,false,reduced,s.off?undefined:yaw)}
  actor.root.position.set(s.feet.x,s.feet.y,s.feet.z);actor.reset(yaw)
  // Arrive at the place standing, or in full stride.
  const d=speed*DT;s.feet.x+=Math.sin(yaw)*d*90;s.feet.z+=Math.cos(yaw)*d*90
  for(let i=0;i<90;i++){s.feet.x-=Math.sin(yaw)*d;s.feet.z-=Math.cos(yaw)*d;pose(speed)}
  s.facts=()=>{
    actor.root.updateMatrixWorld(true)
    const at=(b,p)=>b.localToWorld(p?p.clone():new T.Vector3())
    return {points:[at(hips),at(head),...limbs.flatMap(l=>[at(l.elbow,hand),at(l.foot)])],turns:list.map(b=>b.getWorldQuaternion(new T.Quaternion())),
      own:list.map(b=>b.quaternion.clone()),yaw:actor.root.rotation.y,low:Math.min(...limbs.flatMap(l=>[.07,-.1].map(z=>at(l.foot,new T.Vector3(0,-.099,z))).map(p=>p.y-(sample(p)??p.y))))}
  }
  s.step=(controls=NONE)=>{
    if(!ride.riding)pose(0)
    else{const out=ride.step(DT,controls,actor,reduced);if(out?.off){Object.assign(s.feet,{x:out.off.x,y:out.off.y,z:out.off.z});s.off=out.off;pose(0)}}
    s.time+=DT
  }
  return s
}
/** Step between two frames: metres of the part that moved most, and degrees of the joint that turned most. */
export function step(a,b){
  return {move:1e3*Math.max(...b.points.map((p,i)=>p.distanceTo(a.points[i]))),turn:180/Math.PI*Math.max(...b.own.map((q,i)=>q.angleTo(a.own[i])))}
}
/** Places round a bicycle from which the game lets a player get on. */
export function places(game,bike){
  const {ride,blocks,sample}=game.shared??=share(game),out=[]
  ride.reset()
  for(let a=0;a<360;a+=30)for(const r of [.65,1,1.5]){
    const t=a*Math.PI/180,p={x:bike.x+Math.sin(t)*r,z:bike.z+Math.cos(t)*r};p.y=sample(p);if(p.y===undefined)continue
    if(blocks.some(b=>{const dx=p.x-b.x,dz=p.z-b.z;return p.y<b.top&&Math.abs(b.c*dx-b.s*dz)<b.w+game.radius&&Math.abs(b.s*dx+b.c*dz)<b.d+game.radius}))continue
    if(ride.nearest(p)?.spec.id===bike.id)out.push({...p,a,r})
  }
  return out
}
export function trial(game,at,yaw,options={}){
  const s=stage(game,at,yaw,options),log=[s.facts()]
  if(!s.ride.mount(s.feet,s.actor))return null
  const steps=n=>{for(let i=0;i<n;i++){s.step();log.push(s.facts())}}
  steps(options.cut??75)
  const state={...s.ride.state,phase:s.ride.phase}
  if(options.cut){Object.assign(s.feet,s.ride.forceOff());return {s,log,state}}
  s.ride.dismount();const from=log.length-1;steps(75)
  return {s,log,state,from}
}
if(process.argv[1]?.endsWith('measure.mjs')){
  const game=await loadGame(process.argv[2]),out=[],ends=[]
  const kinds=[['standing',{}],['reduced motion',{reduced:true}],['running past',{speed:6.4}]]
  for(const [kind,options] of kinds){
    const worst={first:{move:0,turn:0},on:{move:0,turn:0},last:{move:0,turn:0},off:{move:0,turn:0}},low=[0,0];let n=0,sideways=0
    const more=(k,s)=>{for(const j in s)worst[k][j]=Math.max(worst[k][j],s[j])}
    for(const bike of game.parkedBicycles)for(const at of places(game,bike))for(let f=0;f<360;f+=kind==='standing'?45:120){
      const t=trial(game,at,bike.yaw+f*Math.PI/180,options);if(!t)continue;n++
      const {log,from}=t,end=from+48
      // The first frame, the rest of getting on, the frame in which the walker takes over again, the rest of getting off.
      log.slice(1).forEach((b,i)=>more(i===0?'first':i<from?'on':Math.abs(i-end)<=1?'last':'off',step(log[i],b)))
      low[0]=Math.min(low[0],...log.slice(0,from).map(l=>l.low));low[1]=Math.min(low[1],...log.slice(from).map(l=>l.low))
      ends.push([bike.id,at.a,at.r,f,kind,...[t.state.x,t.state.z,t.state.yaw,t.s.off?.x,t.s.off?.z,t.s.off?.yaw,...log[from].points[0].toArray(),...log.at(-1).points[0].toArray(),t.s.time].map(v=>+v?.toFixed(5))])
    }
    const round=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,+v.toFixed(1)]))
    out.push({kind,trials:n,...Object.fromEntries(Object.entries(worst).map(([k,v])=>[k,round(v)])),lowest:low.map(v=>+(v*1e3).toFixed(1))})
    console.log(JSON.stringify(out.at(-1)))
  }
  writeFileSync(process.argv[3],JSON.stringify(out,null,1)+'\n');writeFileSync(process.argv[3].replace('.json','-ends.txt'),ends.map(e=>e.join(' ')).join('\n')+'\n')
}
