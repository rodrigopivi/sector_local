// Everyone GEN_53 brings, the crowd and a player, without a browser or GPU. Used by tests/gen_53.test.mjs.
//   node tasks/evidence/GEN_53/life.mjs MINUTES SEED [far|walks]
import {readFileSync} from 'node:fs';import {createServer} from 'vite';import {pathToFileURL} from 'node:url'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_53/cache-'+process.pid,logLevel:'error'}),load=f=>server.ssrLoadModule(f)
export const T=await load('three/webgpu'),P=await load('/src/pedestrians.ts'),V=await load('/src/cities/arequipa/visitor.ts'),L=await load('/src/residents/places.ts'),M=await load('/src/residents/model.ts'),N=await load('/src/residents/navigation.ts')
await server.close()
const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>new Uint8Array(readFileSync('content/fixtures/gen41/'+String(url).split('?')[0].split('/').pop())).buffer})
export async function town({seed=11,cast,west=true,market=true,ready}={}){
  const sim=P.crowdSimulation({seed,west,market}),materials=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()],crowd={...sim,root:new T.Group(),meshes:[{material:materials}]}
  const world=new T.Scene(),camera=new T.PerspectiveCamera(60,1.6,.1,400),blocks=[];camera.position.set(0,60,0);camera.rotation.x=Math.PI/2;camera.updateMatrixWorld()
  const visit=await V.mountVisitors({scene:world,camera,crowd,data,reduced:()=>false,compile:async()=>{},obstacles:()=>blocks,...ready?{ready}:{}},cast)
  const h={sim,visit,camera,world,blocks,materials,time:0,step(dt=1/60,at=null){h.sim.update(dt,at);h.visit.update(dt,at);h.time+=dt}};return h
}
export function look(h,p,yaw=0){h.camera.position.set(p.x+4*Math.sin(yaw),1.8,p.z+4*Math.cos(yaw));h.camera.rotation.set(0,yaw,0);h.camera.updateMatrixWorld()}
/** Lives for some minutes and reports the worst of everything. */
export async function live({minutes,seed,mode='far',west,market}){
  const h=await town({seed,west,market});await h.visit.complete
  const {ground}=V.plaza(),v=new T.Vector3(),p={x:60,y:.055,z:60},all=h.visit.list,cost=[]
  const out={mode,seed,minutes,people:all.length,crowdMin:9,eachOther:9,greetGap:999,offGround:0,jump:0,climb:0,stuck:0,still:0,sharedSeats:0,each:Object.fromEntries(all.map(o=>[o.actor.id,{sat:0,greeted:0,walked:0}]))}
  const was=all.map(()=>({doing:'',stuck:0}));let lastWave=-999
  const up=a=>{a.root.updateMatrixWorld(true);return Math.max(...a.mesh.skeleton.bones.filter(b=>/elbow/.test(b.name)).map(b=>b.localToWorld(v.set(0,-.25,0)).y))-a.root.position.y>1.25}
  for(let i=0;i<minutes*3600;i++){
    const t=i/60;if(mode==='walks'){const a=t/16;p.x=24*Math.sin(a);p.z=27*Math.cos(a);look(h,p,a+Math.PI/2)}
    h.sim.update(1/60,p);const c=performance.now();h.visit.update(1/60,p);cost.push(performance.now()-c);h.time+=1/60
    const held=new Map()
    for(const [k,o] of all.entries()){
      if(!o.shown)continue
      const r=o.actor.root.position,s=o.visitor.state,w=was[k],e=out.each[o.actor.id]
      if(ground(r)===undefined)out.offGround++
      if(w.last){const d=Math.hypot(r.x-w.last.x,r.z-w.last.z);out.jump=Math.max(out.jump,d);out.climb=Math.max(out.climb,Math.abs(r.y-w.last.y));e.walked+=d;w.stuck=s.doing==='walk'&&d<1e-4?w.stuck+1/60:0;out.stuck=Math.max(out.stuck,w.stuck)}
      // Seconds without getting half a metre away, sitting aside.
      if(s.seated||s.doing==='sit'||!w.mark||Math.hypot(r.x-w.mark.x,r.z-w.mark.z)>.5)w.mark={x:r.x,z:r.z,t};else if(t-w.mark.t>out.still){out.still=t-w.mark.t;out.stillWho=o.actor.id+' at '+t.toFixed(0)}
      if(s.seated){if(!w.seated)e.sat++;if(held.has(s.seat)||h.sim.places.holder(s.seat)!==o.actor.id)out.sharedSeats++;held.set(s.seat,1)}
      else if(s.doing!=='sit'){
        for(const q of h.sim.people)if(!q.gone&&q.role!=='sit'&&q.role!=='pray'&&!q.rest)out.crowdMin=Math.min(out.crowdMin,Math.hypot(q.x-r.x,q.z-r.z))
        for(const q of all)if(q!==o&&q.shown&&!q.visitor.state.seated)out.eachOther=Math.min(out.eachOther,Math.hypot(q.actor.root.position.x-r.x,q.actor.root.position.z-r.z))
      }
      if(s.doing==='greet'){const hand=up(o.actor);if(hand&&!w.hand){e.greeted++;out.greetGap=Math.min(out.greetGap,t-lastWave);lastWave=t}w.hand=hand}else w.hand=false
      w.doing=s.doing;w.seated=s.seated;w.last={x:r.x,y:r.y,z:r.z}
    }
  }
  cost.sort((a,b)=>a-b);const q=x=>+cost[Math.floor((cost.length-1)*x)].toFixed(2);out.cost={median:q(.5),p95:q(.95),p999:q(.999)}
  for(const e of Object.values(out.each))e.walked=Math.round(e.walked);for(const k of ['crowdMin','eachOther','jump','climb','stuck','still','greetGap'])out[k]=+out[k].toFixed(3)
  return {h,out}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){const [minutes=6,seed=11,mode='far']=process.argv.slice(2);const {out}=await live({minutes:+minutes,seed:+seed,mode});console.log(JSON.stringify(out))}
