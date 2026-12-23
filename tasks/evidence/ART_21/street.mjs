// The real crowd and streets with the ART_21 planner attached, without a
// renderer. attach() is the adapter ART_22 needs, written from outside
// src/pedestrians.ts.
import {createServer} from 'vite'

const root=new URL('../../../',import.meta.url).pathname
const server=await createServer({root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
export const C=await load('life/conversations'),R=await load('pedestrians'),W=await load('sanFrancisco/walkers')
const {MeshStandardMaterial,Texture}=await server.ssrLoadModule('three/webgpu')
const {groundSampler}=await load('traversal'),{district}=await load('sanFrancisco/contracts'),{frontages}=await load('sanFrancisco/frontages')
const catalina=await load('santaCatalina/layout'),{SEATS}=R
const {marketSeats}=await load('mercaderes/life')
await server.close()

const sample=groundSampler(),map=new Texture()
export const doorways=frontages({layout:district,stone:new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})}).doorways
const portal=district.church.portal,WALK=2.65
export const zones=[
  ...W.CROSSINGS.map(c=>({kind:'crossing',...c.road})),
  ...catalina.sides.flatMap(s=>s.gaps.map(g=>({kind:'crossing',x0:Math.min(s.x-s.sign*WALK,s.limit),x1:Math.max(s.x-s.sign*WALK,s.limit),z0:g.z-catalina.half,z1:g.z+catalina.half}))),
  // 1.1 m either side of each door and 1.5 m in front of it.
  ...doorways.map(d=>({kind:'threshold',x0:d.x-1.1+Math.min(0,d.nx*.4),x1:d.x+1.1+Math.max(0,d.nx*.4),z0:d.z-1.1+Math.min(0,d.nz*.4),z1:d.z+1.1+Math.max(0,d.nz*.4)})),
  {kind:'threshold',x0:portal.x-3,x1:portal.x+3,z0:portal.z-1,z1:portal.z+4},
  {kind:'threshold',x0:catalina.court.near,x1:catalina.sides[0].x+1.5,z0:catalina.portal-2.5,z1:catalina.portal+2.5},
]
/** Every 4 m along the San Francisco and Santa Catalina walks, on both sides, just clear of the lane. */
export function candidates(routes){
  const out=[]
  for(const [route,r] of Object.entries(routes))if(/^(sf-(left|right|centre)-\d|catalina-|convent-wall|park-)/.test(route))
    for(let d=4;d<=r.total-4;d+=4)for(const sign of [-1,1])out.push({id:route+'@'+d+(sign<0?'L':'R'),route,distance:d,offset:sign*((r.maxSide??.9)+C.TALK.pass+.06)})
  return out
}
/** Seat places by the ids the crowd reserves them under. */
export const seatPlaces=[...SEATS.map((s,i)=>({id:'crowd.'+i,x:s.x,z:s.z})),...[...W.BENCH_SPOTS,...marketSeats].map((s,i)=>({id:'street.'+i,x:s.x,z:s.z}))]
export function streetFor(sim,over={}){
  const base={routes:sim.routes,spots:[],clear:(x,z)=>R.clearance(x,z,sim.blocks),ground:(x,z)=>sample({x,z}),zones,seats:seatPlaces,holder:id=>sim.places.holder(id)}
  const {refusal}=C.createConversations(base)
  return {...base,spots:candidates(sim.routes).filter(s=>refusal(s)===null),...over}
}
/** Drive a crowd with the planner. While someone talks, their rest field parks the crowd's own walking code. */
export function attach(sim,options={},over={}){
  const street=streetFor(sim,over),talks=C.createConversations(street,options)
  sim.people.forEach((p,i)=>{p.id='resident.'+i})
  const byId=new Map(sim.people.map(p=>[p.id,p])),parked=Object.freeze({spot:-1,phase:2,t:0,until:Infinity,x:0,z:0})
  const give=q=>{
    const p=byId.get(q.id)
    p.rest=undefined
    Object.assign(p,{x:q.x,z:q.z,yaw:q.yaw,speed:q.speed,travel:q.speed,head:0,headTarget:0})
    if(q.distance!==undefined)Object.assign(p,{distance:q.distance,wait:0,pause:0,blocked:0,stall:0})
  }
  return {sim,talks,street,byId,
    step(dt,player=null){
      sim.update(dt,player)
      const {poses,released}=talks.update(dt,sim.people,player)
      released.forEach(give)
      for(const [id,q] of poses){
        const p=byId.get(id)
        // The parked copy is thrown away: only its phase matters to the crowd.
        p.rest={...parked}
        Object.assign(p,{x:q.x,z:q.z,yaw:q.yaw,speed:q.speed,travel:q.speed,head:q.head})
      }
      return {poses,released}
    },
    evacuate(){const out=talks.evacuate();out.forEach(give);sim.evacuate();return out},
    restore(){sim.restore();talks.restore()},
  }
}
/** Move single San Francisco walkers to chosen places before a run, to stage a meeting on the real street. */
export function stage(sim,route,places){
  const single=sim.people.filter(p=>p.district && p.role==='walk' && !p.guardian && !p.pushchair && !sim.people.some(o=>o.guardian===p))
  return places.map(([distance,dir],i)=>{
    const p=single[i],r=sim.routes[route],q=C.laneAt(r,distance,dir,p.side)
    return Object.assign(p,{route,distance,dir,...q,y:sample(q),yaw:Math.atan2(-r.at(distance).tx*dir,-r.at(distance).tz*dir),speed:p.cruise,wait:0,pause:0})
  })
}
