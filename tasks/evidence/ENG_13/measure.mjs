// What goes wrong in the crowd of the game, counted frame by frame.
//   node tasks/evidence/ENG_13/measure.mjs ROOT [minutes=10] [seeds=11,5,23] [fps=30] [player=none|walks|runs] [out=FILE]
import {writeFileSync} from 'node:fs';import {resolve} from 'node:path';import {createServer} from 'vite'
export async function open(root='.'){
  const s=await createServer({root:resolve(root),cacheDir:resolve('qa-output/ENG_13/cache-'+process.pid),server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
  const load=p=>s.ssrLoadModule('/src/'+p+'.ts'),out={...await load('pedestrians'),traffic:await load('sanFrancisco/traffic'),...await load('sanFrancisco/walkers')};await s.close();return out
}
export const town={west:true,market:true,talk:true}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
/** Which part of the city a path belongs to. */
export const area=p=>!p.route?p.role+(p.district?' in the streets':' in the plaza'):/^sf-(left|right)/.test(p.route)?'San Francisco, pavement':/^sf-/.test(p.route)?'San Francisco, middle and corners':/^park/.test(p.route)?'park':/^(catalina|convent)/.test(p.route)?'Santa Catalina':/^(jerusalen|moran|grau|chili|bolivar)/.test(p.route)?p.route.match(/^[a-z]+/)[0]:p.market?'Mercaderes':p.district?'streets, other':'plaza'
/** A player who walks along the paths of the crowd, now one and then another, and does not make room. */
export function wanderer(sim,speed){
  const keys=Object.keys(sim.routes).filter(k=>sim.routes[k].total>20);let i=0,d=0,first=true
  return dt=>{if(!speed)return null;d+=speed*dt;if(d>sim.routes[keys[i]].total){d=0;i=(i+7)%keys.length}const q=sim.routes[keys[i]].at(d);return {x:q.x,z:q.z,y:sim.routes[keys[i]].ground?.(q.x,q.z)??.055}}
}
export function watch(M,{seed,minutes,fps,speed=0,look}){
  const sim=M.crowdSimulation({...town,seed}),{people}=sim,flow=M.traffic.moralFlow(sim),n=people.length,dt=1/fps,steps=minutes*60*fps,go=wanderer(sim,speed)
  const clear=(x,z)=>M.clearance(x,z,sim.blocks),count={},where={},add=(k,p,v=1)=>{count[k]=(count[k]??0)+v;const w=where[k]??={};w[area(p)]=(w[area(p)]??0)+v}
  const last=people.map(p=>({x:p.x,z:p.z,yaw:p.yaw,travel:0,dir:p.dir,route:p.route,distance:p.distance})),anchor=people.map(p=>({x:p.x,z:p.z,t:0,said:false})),on=new Map(),worst={step:0,turn:0,speed:0},metres=[0]
  const events=[]
  for(let i=1;i<=steps;i++){
    const player=go(dt);sim.update(dt,player);flow?.update(dt,player??{x:1e4,z:1e4});const t=i*dt
    for(let a=0;a<n;a++){
      const p=people[a],l=last[a],moving=p.role==='walk'&&!p.rest,far=Math.hypot(p.x-l.x,p.z-l.z);metres[0]+=far
      // Two bodies: shoulders are about 45 cm wide, a chest 25 cm deep.
      for(let b=a+1;b<n;b++){const o=people[b],dx=o.x-p.x;if(dx>1.5||dx<-1.5)continue;const d=Math.hypot(dx,o.z-p.z),key=a*1000+b,was=on.get(key)
        if(d<.45&&(moving||o.role==='walk'&&!o.rest)){const w=was??{t,min:9};if(!was)on.set(key,w);if(d<w.min)w.min=d;w.p=p;w.o=o}
        else if(was&&d>.5){on.delete(key);add(was.min<.3?'through somebody':'touch somebody',was.p.role==='walk'?was.p:was.o);events.push({k:was.min<.3?'through':'touch',t,x:p.x,z:p.z,min:+was.min.toFixed(2),a:p.route??p.role,b:o.route??o.role,ids:[a,b]})}}
      if(moving&&!p.talk){
        const g=clear(p.x,p.z),was=l.thing;if(g<.2&&!was){add('into a thing',p);events.push({k:'thing',t,x:p.x,z:p.z,min:+g.toFixed(2),a:p.route})}l.thing=g<.2||was&&g<.25
        // Turned back on its path without having come to its end.
        if(p.dir!==l.dir&&p.route===l.route&&!p.guardian){const total=sim.routes[p.route].total,mid=Math.min(l.distance,total-l.distance);if(mid>1.5){add('turns back on the way',p);events.push({k:'back',t,x:p.x,z:p.z,a:p.route,ids:[a]})}}
        const s=far/dt;worst.step=Math.max(worst.step,far);if(far>.1+2.2*dt)add('jumps aside',p)
        worst.turn=Math.max(worst.turn,Math.abs(wrap(p.yaw-l.yaw))/dt);l.travel=s
      }
      // Nobody stands still for long except for a reason: talk, seat, shop window.
      const w=anchor[a];if(!moving||p.talk||p.pause>0||Math.hypot(p.x-w.x,p.z-w.z)>.6){if(w.said)events.push({k:'stuck',t,x:w.x,z:w.z,s:+(t-w.t).toFixed(1),a:p.route,ids:[a]});w.x=p.x;w.z=p.z;w.t=t;w.said=false}
      else if(t-w.t>10&&!w.said){w.said=true;add('stands stuck over 10 s',p)}
      if(w.said)add('seconds stuck',p,dt)
      if(moving&&!p.talk&&p.pause<=0&&p.speed<.05)add('seconds waiting',p,dt)
      if(player&&!p.gone){const d=Math.hypot(player.x-p.x,player.z-p.z),near=d<.45&&Math.abs((player.y??0)-p.y)<1;if(near&&!l.hit)add('player through somebody',p);l.hit=near}
      l.x=p.x;l.z=p.z;l.yaw=p.yaw;l.dir=p.dir;l.route=p.route;l.distance=p.distance
    }
    look?.(sim,t,player)
  }
  return {count,where,worst,km:metres[0]/1000,people:n,walkers:people.filter(p=>p.role==='walk').length,events}
}
if(process.argv[1]?.endsWith('measure.mjs')){
  const [,,root='.',...f]=process.argv,o=Object.fromEntries(f.map(a=>a.split('='))),M=await open(root),minutes=+(o.minutes??10),seeds=(o.seeds??'11,5,23').split(',').map(Number),speed={none:0,walks:1.6,runs:5}[o.player??'none']
  const runs=seeds.map(seed=>({seed,...watch(M,{seed,minutes,fps:+(o.fps??30),speed})})),keys=[...new Set(runs.flatMap(r=>Object.keys(r.count)))].sort()
  console.log(`${runs[0].people} people, ${runs[0].walkers} walk; ${seeds.length} runs of ${minutes} min; ${runs.map(r=>r.km.toFixed(1)).join(', ')} km; player ${o.player??'none'}`)
  for(const k of keys){const w={};for(const r of runs)for(const a in r.where[k]??{})w[a]=(w[a]??0)+r.where[k][a]
    console.log(k.padEnd(26),runs.map(r=>(r.count[k]??0).toFixed(0)).join(' / ').padEnd(20),Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([a,v])=>a+' '+v.toFixed(0)).join(', '))}
  console.log('largest step',(1e3*Math.max(...runs.map(r=>r.worst.step))).toFixed(0),'mm; fastest turn',(180/Math.PI*Math.max(...runs.map(r=>r.worst.turn))).toFixed(0),'°/s')
  if(o.out)writeFileSync(o.out,JSON.stringify(runs)+'\n');process.exit()
}
