// A long life in the plaza: node tasks/evidence/GEN_51/run.mjs MINUTES SEED [far|walks|chases]
import {town,V,T} from './scene.mjs'
const [minutes=10,seed=11,mode='far']=process.argv.slice(2)
const {ground,clear}=V.plaza(),h=await town({seed:+seed}),root=h.visit.actor.root,s=h.visit.visitor
const out={mode,seed:+seed,minutes:+minutes,doing:{},seats:[],greets:0,crowdMin:9,playerMin:9,clearMin:9,offGround:0,stepMax:0,climbMax:0,crowdBlocked:0,cost:[]}
let last,was,stuck=0,worstStuck=0;const p={x:30,y:.055,z:36}
for(let i=0;i<minutes*3600;i++){
  const t=i/60,r=root.position
  if(mode==='far'){p.x=60;p.z=60}
  if(mode==='walks'){p.x=26*Math.cos(t/18);p.z=26*Math.sin(t/18)}
  if(mode==='chases'){const dx=r.x-p.x,dz=r.z-p.z,d=Math.hypot(dx,dz),k=Math.min(2/60,Math.max(0,d-.6));if(d>0){p.x+=dx/d*k;p.z+=dz/d*k}}
  h.sim.update(1/60,p);const a=performance.now();h.visit.update(1/60,p);out.cost.push(performance.now()-a)
  const st=s.state;if(!h.visit.shown)continue
  if(st.doing==='think')(out.thinks??=[]).push(+t.toFixed(0));out.doing[st.doing]=(out.doing[st.doing]??0)+1/60
  if(st.doing==='greet'&&was!=='greet')out.greets++
  if(st.seated&&!out.sitting){out.seats.push(st.seat)}out.sitting=st.seated;was=st.doing
  if(!st.seated&&st.doing!=='sit'){
    for(const o of h.sim.people)if(!o.gone&&o.role!=='sit'&&o.role!=='pray'&&!o.rest){const d=Math.hypot(o.x-r.x,o.z-r.z);if(d<out.crowdMin){out.crowdMin=d;out.closest={t:+t.toFixed(1),role:o.role,doing:st.doing,speed:+st.speed.toFixed(2),other:+o.speed.toFixed(2)}}}
    out.clearMin=Math.min(out.clearMin,st.doing==='walk'?9:clear(r.x,r.z))
  }
  out.playerMin=Math.min(out.playerMin,Math.hypot(p.x-r.x,p.z-r.z))
  if(ground(r)===undefined)out.offGround++
  if(last){const d=Math.hypot(r.x-last.x,r.z-last.z);out.stepMax=Math.max(out.stepMax,d);if(Math.abs(r.y-last.y)>out.climbMax){out.climbMax=Math.abs(r.y-last.y);out.climbAt=[+t.toFixed(1),+r.x.toFixed(2),+r.z.toFixed(2),st.doing,st.seat]};stuck=st.doing==='walk'&&d<1e-4?stuck+1/60:0;worstStuck=Math.max(worstStuck,stuck)}
  last={x:r.x,y:r.y,z:r.z}
}
out.cost.sort((a,b)=>a-b);const q=x=>+out.cost[Math.floor(out.cost.length*x)].toFixed(2);out.cost={median:q(.5),p95:q(.95),p999:q(.999),most:q(.99999)};out.worstStuck=+worstStuck.toFixed(1);delete out.sitting;{const c={};for(const k of out.thinks??[])c[k]=(c[k]??0)+1;out.thinks=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,0).length;out.thinkSpans=Object.keys(c).length}
for(const k in out.doing)out.doing[k]=+out.doing[k].toFixed(0)
console.log(JSON.stringify(out))
