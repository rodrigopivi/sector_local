// GEN_56. The four residents of the plaza with the whole crowd: a sum of every number of every frame. Run it in the old and in the new project.
//   node tasks/evidence/GEN_56/lives.mjs [MINUTES]
import {createHash} from 'node:crypto';import {join} from 'node:path';import {pathToFileURL} from 'node:url'
const {town,look}=await import(pathToFileURL(join(process.cwd(),'tasks/evidence/GEN_53/life.mjs')).href),minutes=+(process.argv[2]??4)
for(const [seed,mode] of [[11,'far'],[7,'walks'],[23,'walks']]){
  const h=await town({seed});await h.visit.complete;const sum=createHash('sha256'),p={x:60,y:.055,z:60};let walked=0;const last=[]
  for(let i=0;i<minutes*3600;i++){
    if(mode==='walks'){const a=i/960;p.x=24*Math.sin(a);p.z=27*Math.cos(a);look(h,p,a+Math.PI/2)}
    h.step(1/60,p);const row=[]
    h.visit.list.forEach((o,k)=>{const r=o.actor.root;row.push(r.position.x,r.position.y,r.position.z,r.rotation.y,o.shown?1:0);if(last[k])walked+=Math.hypot(r.position.x-last[k][0],r.position.z-last[k][1]);last[k]=[r.position.x,r.position.z]})
    for(const q of h.sim.people)row.push(q.x,q.z);sum.update(new Float64Array(row))
  }
  console.log(seed,mode,h.visit.list.length,'residents,',minutes,'minutes,',walked.toFixed(3),'m,',sum.digest('hex').slice(0,20));await h.visit.dispose()
}
process.exit()
