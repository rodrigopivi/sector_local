// QA_21 route planner: A* over the game's own walkable floor and colliders
// (traversal.ts), at 0.5 m, keeping the bicycle clear of every collider and
// off kerbs and steps, then thinned to waypoints for the autopilot.
//   node tasks/evidence/QA_21/plan.mjs  ->  tasks/evidence/QA_21/routes.json
import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
const s=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent',cacheDir:'qa-output/QA_21/vite-ssr'})
const {createTraversal,groundSampler}=await s.ssrLoadModule('/src/traversal.ts')
const {estimates}=await s.ssrLoadModule('/src/plaza.ts')
const {parkedBicycles}=await s.ssrLoadModule('/src/vehicles/parking.ts')
const {districtPaths}=await s.ssrLoadModule('/src/sanFrancisco/route.ts')
await s.close()
const ground=groundSampler(estimates)
const ALL=createTraversal(estimates.bays,estimates.floor).blocks
let blocks=ALL
// Level within STEP across the footprint; a kerb up to KERB between cells,
// which the bicycle climbs below 2.5 m/s, costs extra and is marked slow.
const CELL=.5,STEP=.03,KERB=.11
// Clearance from colliders: a wide margin for the autopilot's drift, narrowed
// only for a leg that cannot be planned with it.
let CLEAR=.85

function blocked(x,z,y){
  for(const b of blocks){
    if(b.top<=y+.3)continue
    const dx=x-b.x,dz=z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c
    if(Math.abs(u)<b.w+CLEAR && Math.abs(v)<b.d+CLEAR)return true
  }
  return false
}
/** Floor height of a cell if a bicycle can stand there: level across its footprint and clear. */
let memo=new Map(),kerbs=new Map()
const isKerb=(i,j)=>kerbs.get(i+','+j)===true
function floor(i,j){
  const key=i+','+j
  if(memo.has(key))return memo.get(key)
  const x=i*CELL,z=j*CELL,y=ground({x,z})
  let ok=y!==undefined,span=0
  if(ok)for(const [ox,oz] of [[CLEAR,0],[-CLEAR,0],[0,CLEAR],[0,-CLEAR]]){
    const h=ground({x:x+ox,z:z+oz})
    if(h===undefined || Math.abs(h-y)>KERB){ok=false;break}
    span=Math.max(span,Math.abs(h-y))
  }
  if(ok && blocked(x,z,y))ok=false
  if(ok)kerbs.set(key,span>STEP)
  const out=ok?y:undefined
  memo.set(key,out)
  return out
}
function astar(from,to){
  const si=Math.round(from.x/CELL),sj=Math.round(from.z/CELL),ti=Math.round(to.x/CELL),tj=Math.round(to.z/CELL)
  const open=new Map(),g=new Map([[si+','+sj,0]]),came=new Map()
  const h=(i,j)=>Math.hypot(i-ti,j-tj)
  open.set(si+','+sj,h(si,sj))
  let n=0
  while(open.size){
    let best,bf=Infinity
    for(const [k,f] of open)if(f<bf){bf=f;best=k}
    open.delete(best)
    const [i,j]=best.split(',').map(Number)
    if(i===ti && j===tj){
      const out=[]
      for(let k=best;k;k=came.get(k)){
        const [a,b]=k.split(',').map(Number),prev=came.get(k)
        const [pa,pb]=prev?prev.split(',').map(Number):[a,b]
        const kerb=prev!==undefined && (Math.abs((floor(a,b)??0)-(floor(pa,pb)??0))>STEP || isKerb(a,b))
        out.push({x:a*CELL,z:b*CELL,kerb})
      }
      return out.reverse()
    }
    if(++n>400000)throw new Error('no path '+JSON.stringify([from,to]))
    const y=floor(i,j)??0
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const a=i+di,b=j+dj,ny=floor(a,b)
      if(ny===undefined && !(a===ti && b===tj))continue
      if(ny!==undefined && Math.abs(ny-y)>KERB)continue
      const kerb=ny!==undefined && (Math.abs(ny-y)>STEP || isKerb(a,b))
      const k=a+','+b,cost=g.get(best)+Math.hypot(di,dj)+(kerb?20:0)
      if(cost<(g.get(k)??Infinity)){g.set(k,cost);came.set(k,best);open.set(k,cost+h(a,b))}
    }
  }
  throw new Error('no path '+JSON.stringify([from,to]))
}
/** Keep a point only where the straight line from the last kept one leaves clear floor. */
function thin(path){
  const out=[path[0]]
  const clear=(a,b)=>{
    const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/(CELL/2))
    for(let k=1;k<n;k++){
      const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n
      const y=floor(Math.round(x/CELL),Math.round(z/CELL))
      if(y===undefined || Math.abs(y-(floor(Math.round(a.x/CELL),Math.round(a.z/CELL))??y))>STEP)return false
      // Each sample itself, not only its cell, keeps the full clearance.
      if(blocked(x,z,y))return false
    }
    return true
  }
  let i=0
  while(i<path.length-1){
    // Look at most 20 m ahead along the path, so a loop is not cut short.
    let j=Math.min(path.length-1,i+40)
    // Never skip a kerb: the autopilot slows for it.
    const kerb=path.findIndex((p,k)=>k>i && p.kerb)
    if(kerb>0)j=Math.min(j,Math.max(i+1,kerb-3))
    while(j>i+1 && !clear(path[i],path[j]))j--
    if(path[i+1]?.kerb){j=i+1}
    out.push(path[j]);i=j
  }
  return out
}
function plan(points,ridden){
  // The ridden bicycle's own parked collider leaves with it.
  blocks=ALL.filter(k=>!(Math.abs(k.x-ridden.x)<1e-6 && Math.abs(k.z-ridden.z)<1e-6))
  memo=new Map();kerbs=new Map()
  let all=[]
  for(let k=1;k<points.length;k++){
    let leg
    try{CLEAR=.85;memo=new Map();kerbs=new Map();leg=astar(points[k-1],points[k])}
    catch{CLEAR=.55;memo=new Map();kerbs=new Map();leg=astar(points[k-1],points[k]);console.log('narrow leg',JSON.stringify(points[k]))}
    all=all.concat(k>1?leg.slice(1):leg)
  }
  // Shortcuts keep the wide clearance even after a narrow last leg; where
  // the path itself is narrow, thinning keeps every cell of it.
  CLEAR=.85;memo=new Map();kerbs=new Map()
  return thin(all).map(p=>({x:+p.x.toFixed(2),z:+p.z.toFixed(2),...(p.kerb?{kerb:true}:{})}))
}
const bike=id=>parkedBicycles.find(b=>b.id===id)
/** Stand beside a parked bicycle, on its left, facing its way, at the reach the game uses. */
function beside(b){
  const off=.7
  return {x:+(b.x-Math.cos(b.yaw)*off).toFixed(2),z:+(b.z+Math.sin(b.yaw)*off).toFixed(2),yaw:b.yaw}
}
const ahead=(b,d)=>({x:b.x-Math.sin(b.yaw)*d,z:b.z-Math.cos(b.yaw)*d})
const centre=districtPaths.find(p=>p.id==='centre').samples
const circuit=districtPaths.find(p=>p.id==='park-circuit').samples

const routes={}
{
  const b=bike('plaza-north-b')
  routes.plaza={label:'Around the main plaza',bike:b.id,home:{x:b.x,z:b.z},stand:beside(b),
    path:plan([ahead(b,0),{x:-36,z:-36},{x:-36,z:36},{x:36,z:36},{x:36,z:-36},{x:-20,z:-36}],b)}
}
{
  const b=bike('plaza-north-lamp')
  routes.street={label:'Down Calle San Francisco',bike:b.id,home:{x:b.x,z:b.z},stand:beside(b),
    path:plan([ahead(b,0),{x:44,z:-44},centre[0],...centre.filter((_,i)=>i%6===0).slice(1),centre.at(-1)],b)}
}
{
  const b=bike('sf-zela-a')
  routes.garden={label:'Into the San Francisco garden',bike:b.id,home:{x:b.x,z:b.z},stand:beside(b),
    path:plan([ahead(b,0),...circuit.slice(0,6)],b)}
}
for(const [k,r] of Object.entries(routes)){
  let len=0
  for(let i=1;i<r.path.length;i++)len+=Math.hypot(r.path[i].x-r.path[i-1].x,r.path[i].z-r.path[i-1].z)
  r.length=+len.toFixed(1)
  console.log(k,r.path.length,'waypoints',r.length,'m',JSON.stringify(r.path.slice(0,6)))
}
writeFileSync('tasks/evidence/QA_21/routes.json',JSON.stringify(routes,null,1))
