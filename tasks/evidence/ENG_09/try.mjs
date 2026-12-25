// The player's trials. node tasks/evidence/ENG_09/try.mjs OUT
import {writeFileSync,mkdirSync} from 'node:fs'
import {BIKE,createPlayer} from './player.mjs'
import {apart,facts,seam} from './measure.mjs'
const out=process.argv[2]??'qa-output/ENG_09',WAYS=['game','carry','graph'],DT=1/60
const OPEN={x:0,z:-32}
/** beside the bicycle on its left, looking at it, along it or away from it */
const beside=turn=>({at:{x:BIKE.x-Math.cos(BIKE.yaw)*1.1,z:BIKE.z+Math.sin(BIKE.yaw)*1.1},yaw:BIKE.yaw+turn})
/** events: [seconds, fn]. Returns every frame's facts. */
export function run(way,start,seconds,events,options={}){
  const h=createPlayer(way,{...start,...options}),log=[],todo=[...events]
  while(h.time<seconds){while(todo[0]?.[0]<=h.time+1e-9)todo.shift()[1](h);h.step(DT);log.push(facts(h))}
  return log
}
const pace=v=>h=>{h.want=v}
const mount=[[1,h=>{if(!h.mount())throw Error('No bicycle')}],[2.4,h=>h.pedal({drive:1,brake:0,steer:0})],[4,h=>h.pedal({drive:0,brake:1,steer:0})],[7,h=>{h.pedal({drive:0,brake:0,steer:0});if(h.ride.dismount()!=='ok')throw Error('Still moving')}]]
const cases={
  'stand':[{at:OPEN},6,[],[0]],
  'walk, run, stop':[{at:OPEN},6,[[1,pace(1.5)],[2.5,pace(5)],[4,pace(0)]],[0]],
  'mount, looking along the bicycle':[beside(0),2.2,mount.slice(0,1),[.95]],
  'mount, looking at the bicycle':[beside(-Math.PI/2),2.2,mount.slice(0,1),[.95]],
  'mount, looking away from it':[beside(Math.PI/2),2.2,mount.slice(0,1),[.95]],
  'get off, then stand':[beside(-Math.PI/2),9,mount,[7]],
  'mount cut short':[beside(-Math.PI/2),2.2,[mount[0],[1.4,h=>h.off()]],[1.35]],
  'rifle given and taken away':[{at:OPEN},3,[[1,h=>h.arm()],[2,h=>h.disarm()]],[.95]],
  'aim, walk aiming, lower':[{at:OPEN},5,[[0,h=>h.arm()],[1,h=>{h.aim=true}],[2,pace(1.5)],[3.2,h=>{h.aim=false}],[4,pace(0)]],[.95]],
  'shot while aiming':[{at:OPEN},2.5,[[0,h=>{h.arm();h.aim=true}],[1.5,h=>h.rifle.fire()]],[1.45]],
  'struck while running with the rifle':[{at:OPEN},4,[[0,h=>h.arm()],[1,pace(5)],[2,h=>{h.hit();h.want=0}]],[1.95]],
}
const results={}
for(const [name,[start,seconds,events,[from]]] of Object.entries(cases))for(const reduced of [false,true]){
  const ways=/^mount, /.test(name)?['game','turned','carry','graph']:WAYS
  const logs=Object.fromEntries(ways.map(w=>[w,run(w,start,seconds,events,{reduced})])),row=results[name+(reduced?' (reduced motion)':'')]={}
  for(const w of ways){
    row[w]=seam(logs[w],from);if(w!=='game')row[w].endFromGame=apart(logs.game.slice(-20),logs[w].slice(-20))
    const aimed=logs[w].filter(f=>f.bore!==undefined&&f.time>1.4&&f.time<3.2)
    if(aimed.length&&/aim/.test(name)){row[w].grip=+(1e3*Math.max(...aimed.map(f=>f.grip))).toFixed(1);row[w].bore=+(180/Math.PI*Math.max(...aimed.map(f=>f.bore))).toFixed(2)}
  }
}
mkdirSync(out,{recursive:true});writeFileSync(out+'/try.json',JSON.stringify(results,null,1).replace(/\n\s{3,}/g,' ').replace(/\n  \}/g,'}')+'\n')
for(const [n,r] of Object.entries(results)){console.log(n);for(const w in r)console.log('  ',w.padEnd(6),JSON.stringify(r[w]))}
