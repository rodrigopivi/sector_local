// Time of the player's pose in microseconds a frame, averaged over 200 frames at a time. Run it alone: node tasks/evidence/ENG_09/cost.mjs OUT
import {writeFileSync} from 'node:fs'
import {createPlayer} from './player.mjs'
const out=process.argv[2]??'qa-output/ENG_09',WAYS=['game','carry','graph'],DT=1/60,BATCH=200,at={x:0,z:-32}
const scenes={'standing':h=>{},'walking with the rifle raised':h=>{h.arm();h.aim=true;h.want=1.5}}
const result={},pick=(l,p)=>+l[Math.min(l.length-1,Math.floor(p*l.length))].toFixed(2)
for(const [name,begin] of Object.entries(scenes)){
  const took={game:[],carry:[],graph:[]}
  for(let round=0;round<6;round++)for(const w of round%2?[...WAYS].reverse():WAYS){
    const h=createPlayer(w,{at});begin(h);for(let i=0;i<600;i++)h.step(DT)
    for(let b=0;b<40;b++){h.feet.x=at.x;h.feet.z=at.z;const t=performance.now();for(let i=0;i<BATCH;i++)h.step(DT);if(round)took[w].push(1e3*(performance.now()-t)/BATCH)}
  }
  result[name]=Object.fromEntries(WAYS.map(w=>{const l=took[w].sort((a,b)=>a-b);return [w,{median:pick(l,.5),p95:pick(l,.95),worst:pick(l,1),batches:l.length}]}))
}
writeFileSync(out+'/cost.json',JSON.stringify(result,null,1)+'\n');console.log(JSON.stringify(result,null,1))
