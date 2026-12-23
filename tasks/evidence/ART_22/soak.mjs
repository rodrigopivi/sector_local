// The game's crowd with conversations, without bodies.
// node tasks/evidence/ART_22/soak.mjs [minutes] [seeds]
import {createServer} from 'vite'
const root=new URL('../../../',import.meta.url).pathname
const vite=await createServer({root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const P=await vite.ssrLoadModule('/src/pedestrians.ts');await vite.close()
const minutes=+(process.argv[2]??10),seeds=+(process.argv[3]??3),dt=1/30
const zones=P.quietZones().filter(z=>z.kind==='crossing')
for(let seed=11;seed<11+seeds;seed++){
  const row={seed};let base
  for(const talk of [false,true]){
    const s=P.crowdSimulation({west:true,market:true,talk,seed}),{people}=s,last=people.map(p=>({x:p.x,z:p.z})),stop=people.map(()=>0)
    let close=9,fast=0,stuck=0,road=0,lost=0;const groups=new Map()
    const was=new Map()
    for(let f=0;f<minutes*1800;f++){
      s.update(dt,{x:1e4,z:1e4})
      for(const g of s.talking)groups.set(g.id,g.members.length)
      people.forEach((p,i)=>{
        if(p.role!=='walk')return
        const v=Math.hypot(p.x-last[i].x,p.z-last[i].z)/dt;last[i]={x:p.x,z:p.z}
        if(p.talk){fast=Math.max(fast,v);if(zones.some(z=>p.x>z.x0&&p.x<z.x1&&p.z>z.z0&&p.z<z.z1))road++
          if(!was.has(p))was.set(p,[p.route,p.dir])
        }else if(was.has(p)){const [r,d]=was.get(p);if(p.route!==r||p.dir!==d)lost++;was.delete(p)}
        // Someone standing for no reason of their own.
        stop[i]=p.district&&!p.talk&&!p.rest&&!p.guardian&&v<.02?stop[i]+dt:0;stuck=Math.max(stuck,stop[i])
        if(p.talk)for(const o of people)if(o!==p)close=Math.min(close,Math.hypot(o.x-p.x,o.z-p.z))
      })
    }
    if(talk)Object.assign(row,{groups:groups.size,threeOrMore:[...groups.values()].filter(n=>n>2).length,closest:+close.toFixed(2),fastest:+fast.toFixed(2),onRoad:road,wrongRoute:lost,longestStop:+stuck.toFixed(1),longestStopBefore:base})
    else base=+stuck.toFixed(1)
  }
  console.log(JSON.stringify(row))
}
