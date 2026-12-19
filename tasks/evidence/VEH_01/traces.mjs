// VEH_01 bicycle traces: speed curves, braking, turning and per-frame cost.
//   node tasks/evidence/VEH_01/traces.mjs
// Headless, deterministic, 60 Hz frames on the live floor and colliders.
import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const server=await createServer({cacheDir:resolve('qa-output/.vite-veh'),server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {createBicycle,BICYCLE}=await server.ssrLoadModule('/src/vehicles/bicycle.ts')
const {groundSampler,collisionLayout}=await server.ssrLoadModule('/src/traversal.ts')
const {district}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
await server.close()
const ground=groundSampler()
const {blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
const r=v=>Math.round(v*1000)/1000
const out={spec:BICYCLE}

// Speed from rest on smooth paving (walkway limit off), cobbles and the plaza walk.
function trace(name,make,controls,seconds){
  const bike=make(),rows=[]
  for(let i=1;i<=seconds*60;i++){bike.step(1/60,controls);if(i%30===0)rows.push([i/60,r(bike.state.speed)])}
  out[name]=rows
  return bike
}
const flat=()=>createBicycle({ground:()=>0,blocks:[],start:{x:0,z:35,yaw:0},walkways:false,surface:()=>'paving'})
trace('smoothCruise',flat,{drive:1,brake:0,steer:0},40)
trace('smoothSprint',flat,{drive:1,brake:0,steer:0,sprint:true},40)
const lane=x=>({x:(district.section(-160).edges[1]+district.section(-160).edges[2])/2,z:-140,yaw:0})
trace('cobbleCruise',()=>createBicycle({ground,blocks,start:lane()}),{drive:1,brake:0,steer:0},40)
trace('plazaWalk',()=>createBicycle({ground:()=>.055,blocks:[],start:{x:0,z:35,yaw:0},surface:()=>'paving'}),{drive:1,brake:0,steer:0,sprint:true},20)

// Braking and coasting from cruise.
for(const [name,controls] of [['brakeFull',{drive:0,brake:1,steer:0}],['coast',{drive:0,brake:0,steer:0}]]){
  const bike=flat()
  for(let i=0;i<60*40;i++)bike.step(1/60,{drive:1,brake:0,steer:0})
  const v=bike.state.speed,z=bike.state.z
  let t=0
  while(bike.state.speed>0 && t<(name==='coast'?20:5)){bike.step(1/60,controls);t+=1/60}
  out[name]={from:r(v),seconds:r(t),distance:r(z-bike.state.z),to:r(bike.state.speed)}
}

// Steady turns at full steer.
out.turns=[]
for(const drive of [.2,.35,.6,1]){
  const bike=flat()
  for(let i=0;i<60*30;i++)bike.step(1/60,{drive,brake:0,steer:0})
  for(let i=0;i<60*4;i++)bike.step(1/60,{drive,brake:0,steer:1})
  const yaw=bike.state.yaw
  for(let i=0;i<60;i++)bike.step(1/60,{drive,brake:0,steer:1})
  const v=bike.state.speed,R=v/Math.abs(bike.state.yaw-yaw)
  out.turns.push({speed:r(v),radius:r(R),leanDeg:r(bike.state.lean*180/Math.PI),steerDeg:r(bike.state.steer*180/Math.PI)})
}

// Per-frame cost on the live map: a minute down Calle San Francisco.
{
  const bike=createBicycle({ground,blocks,start:lane()})
  const times=[]
  for(let i=0;i<3600;i++){
    const e=district.section(bike.state.z).edges,err=(e[1]+e[2])/2-bike.state.x
    const steer=Math.max(-1,Math.min(1,err*.6+Math.sin(bike.state.yaw)*1.5))
    const t0=performance.now();bike.step(1/60,{drive:1,brake:0,steer});times.push(performance.now()-t0)
  }
  times.sort((a,b)=>a-b)
  out.frameCostMs={median:r(times[1800]),p95:r(times[3420]),max:r(times[3599]),z:r(bike.state.z)}
}
writeFileSync('tasks/evidence/VEH_01/traces.json',JSON.stringify(out,null,1)+'\n')
console.log(JSON.stringify({cruise:out.smoothCruise.at(-1),sprint:out.smoothSprint.at(-1),cobbles:out.cobbleCruise.at(-1),plaza:out.plazaWalk.at(-1),brake:out.brakeFull,coast:out.coast,turns:out.turns,cost:out.frameCostMs},null,1))
