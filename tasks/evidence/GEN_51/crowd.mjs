// The crowd with nobody new, against another copy of src/: node tasks/evidence/GEN_51/crowd.mjs BASE_SRC [MINUTES]
import {createServer} from 'vite';import {resolve} from 'node:path'
const [base,minutes=4]=process.argv.slice(2),s=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false,fs:{strict:false}},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_51/crowd-cache',logLevel:'error'})
const [now,old]=await Promise.all(['/src/pedestrians.ts','/@fs'+resolve(base,'pedestrians.ts')].map(p=>s.ssrLoadModule(p)));await s.close()
let frames=0,different=0
for(const seed of [11,5,77])for(const walking of [true,false]){
  const a=now.crowdSimulation({seed}),b=old.crowdSimulation({seed}),pick=c=>c.people.map(o=>[o.x,o.y,o.z,o.yaw,o.speed,o.role,o.gone])
  for(let i=0;i<minutes*3600;i++){
    const t=i/60,p=walking?{x:20*Math.cos(t/15),y:.055,z:20*Math.sin(t/15)}:{x:0,y:.055,z:60}
    if(i===minutes*1800){a.evacuate();b.evacuate()}if(i===minutes*2700){a.restore();b.restore()}
    a.update(1/60,p);b.update(1/60,p);if(i%10===0){frames++;if(JSON.stringify(pick(a))!==JSON.stringify(pick(b)))different++}
  }
}
console.log(JSON.stringify({people:now.crowdSimulation().people.length,compared:frames,different}))
