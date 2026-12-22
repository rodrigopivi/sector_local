// Measure and draw sitting on both seats. Offline, no browser or GPU.
//   node tasks/evidence/GEN_44/study.mjs OUT
import {spawn} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {ROUTE,SEATS,STATURES,facts,hands,play,problems,sitDown,stage} from './scene.mjs'
import {demonstration} from './host.mjs'
import {draw,page} from './draw.mjs'
import {png} from '../../../tools/generative/rigs/study.mjs'
import {apng} from '../../../tools/generative/clips/study.mjs'

const [out,only]=process.argv.slice(2);if(!out)throw Error('usage: study.mjs OUT')
const mm=v=>+(v*1e3).toFixed(1),held=f=>['down','seated','up'].includes(f.phase),smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t
/**
 * The crowd's way of sitting (src/pedestrians.ts rest() and the seated pose) on
 * this resident: the baseline. The root slides 0.75 m from the approach.
 */
async function crowd(seat,stature,after){
  const h=await stage({stature,at:{x:seat.x-Math.sin(seat.yaw)*.75,z:seat.z-Math.cos(seat.yaw)*.75},yaw:seat.yaw}),root=h.actor.root,from=root.position.clone(),k=h.by.root.scale.y,log=[]
  for(let i=0;i<30;i++){h.performer.update(1/60);h.contact.update(1/60,null)}
  let t=0,phase='down',rest=0
  for(let i=0;;i++){
    if(phase==='down'){t=Math.min(1,t+1/60/1.6);if(t===1)phase='seated'}else if(phase==='seated'){rest+=1/60;if(rest>1.5)phase='up'}else{t-=1/60/1.4;if(t<=0)break}
    const seated=smooth(Math.max(0,Math.min(1,(t-.2)/.8))),move=smooth(Math.min(1,t*1.25))
    root.position.x=mix(from.x,seat.x,move);root.position.z=mix(from.z,seat.z,move)
    h.performer.update(1/60);const b=h.by,q=(bone,x,y,z)=>bone.quaternion.slerp(bone.quaternion.clone().setFromEuler(new root.rotation.constructor(x,y,z)),seated)
    b.hips.position.y=mix(b.hips.position.y,(seat.y-from.y+.05)/k,seated);q(b.hips,0,0,0);q(b.chest,-.08,0,0)
    for(const [s,n] of [[-1,'L'],[1,'R']]){q(b['thigh'+n],Math.PI/2-.05,0,s*-.06);q(b['shin'+n],-Math.PI/2+.12,0,0);q(b['foot'+n],-.07,0,0)}
    root.updateMatrixWorld(true);const f={...facts(h,seat),phase};log.push(f);after?.(h,f,i)
  }
  return log
}
function figures(log){
  const on=log.filter(held),sat=on.filter(f=>f.phase==='seated'),near=log.filter(f=>held(f));let pelvis=0;for(let i=1;i<near.length;i++)pelvis=Math.max(pelvis,near[i].hips.distanceTo(near[i-1].hips))
  return {seatGapMm:[mm(Math.min(...sat.map(f=>f.gap))),mm(Math.max(...sat.map(f=>f.gap)))],deepestInSeatMm:mm(Math.max(0,...on.map(f=>-f.gap))),footSlipMm:mm(Math.max(...on.flatMap(f=>f.soles.map((s,j)=>Math.hypot(s.x-on[0].soles[j].x,s.z-on[0].soles[j].z))))),
    soleMm:[mm(Math.min(...on.flatMap(f=>f.low))),mm(Math.max(...on.flatMap(f=>f.low)))],rootMovedMm:mm(Math.max(...on.map(f=>f.root.distanceTo(on[0].root)))),pelvisMmPerFrame:mm(pelvis),seconds:+(on.length/60).toFixed(2)}
}
if(only){
  const r={},stature=STATURES[only]
  for(const seat of SEATS){let palm;const h=await sitDown(seat.id,{stature,each(h,f){if(f.phase==='seated'&&!palm)palm=hands(h).map(mm)}});r[seat.id]={fitted:{...figures(h.log),handGapMm:palm,problems:problems(h.log)},crowd:figures(await crowd(seat,stature))}}
  const h=await stage({stature,at:ROUTE.at,yaw:ROUTE.yaw,people:[[ROUTE.friend.x,ROUTE.friend.z]]}),by={};play(h,demonstration(h,ROUTE),{seat:SEATS[0]})
  h.log.forEach((f,i)=>{const b=by[f.label]??={seconds:0,sinkMm:0,hangMm:0,pelvisMmPerFrame:0};b.seconds+=1/60;b.sinkMm=Math.max(b.sinkMm,...f.low.map(v=>mm(-v)));b.hangMm=Math.max(b.hangMm,mm(Math.min(...f.low)));if(i)b.pelvisMmPerFrame=Math.max(b.pelvisMmPerFrame,mm(f.hips.distanceTo(h.log[i-1].hips)))})
  for(const b of Object.values(by))b.seconds=+b.seconds.toFixed(1)
  r.route={seconds:+(h.log.length/60).toFixed(1),problems:problems(h.log),released:h.ledger.released,parts:by}
  process.stdout.write(JSON.stringify(r));process.exit(0)
}
const bodies=Promise.all(Object.keys(STATURES).map(id=>new Promise((done,no)=>{const c=spawn(process.execPath,[fileURLToPath(import.meta.url),out,id],{stdio:['ignore','pipe','inherit']});let t='';c.stdout.on('data',d=>t+=d);c.on('close',code=>code?no(Error(id+' failed')):done([id,JSON.parse(t)]))})))
const W=230,H=290,SIDE=Math.PI/2,FRONT=2.9
/** Frames of a sitting from the moment it goes down. */
const sitting=async(seat,stature,seen)=>{let n=-1;await sitDown(seat.id,{stature,measure:false,each(h,f){if(n>=0||f.phase==='down')seen(h,++n);return n<520}})}
for(const [seat,file] of [[SEATS[0],'bench.png'],[SEATS[1],'slope.png']]){
  const at=[5,60,85,105,150,240,390],p=page(W*at.length,H*6)
  for(const [row,stature] of Object.values(STATURES).entries())await sitting(seat,stature,(h,n)=>{const c=at.indexOf(n);if(c>=0){draw(p,c,row*2,W,H,h,{seat,angle:SIDE});draw(p,c,row*2+1,W,H,h,{seat,angle:FRONT})}})
  writeFileSync(join(out,file),png(p))
}
{// Animated: crowd baseline, fitted side and front, on the bench and the slope.
  const every=5,total=88,pages=Array.from({length:total},()=>page(W*3,H*2))
  for(const [row,seat] of SEATS.entries()){
    let last;await crowd(seat,1.65,(h,f,i)=>{if(i%every===0&&i/every<total)draw(pages[last=i/every],0,row,W,H,h,{seat,angle:SIDE,centre:{x:seat.x-Math.sin(seat.yaw)*.3,z:seat.z-Math.cos(seat.yaw)*.3}})})
    for(let i=last+1;i<total;i++)for(let y=row*H;y<(row+1)*H;y++)pages[i].pixels.set(pages[last].pixels.subarray(y*W*9,y*W*9+W*3),y*W*9)
    await sitting(seat,1.65,(h,n)=>{if(n%every===0&&n/every<total){draw(pages[n/every],1,row,W,H,h,{seat,angle:SIDE});draw(pages[n/every],2,row,W,H,h,{seat,angle:FRONT})}})
  }
  for(const p of pages)for(let i=0;i<p.pixels.length;i++)p.pixels[i]&=0xf0
  writeFileSync(join(out,'motion.png'),apng(pages,83))
}
const measured=Object.fromEntries(await bodies),cost={note:'milliseconds of CPU in Node on the author’s Mac'}
{// Each frame alone: seating update only, with the machine otherwise idle here.
  const t={};let first=[];for(let n=0;n<4;n++){const h=await sitDown(SEATS[0].id,{measure:false,each(h){return h.sitting.state.phase==='approach'}});const update=h.sitting.update;h.sitting.update=dt=>{const phase=h.sitting.state.phase,a=performance.now();update(dt);const b=performance.now()-a;(phase==='turn'&&h.sitting.state.phase==='down'?first:(t[phase]??=[])).push(b)};for(let i=0;i<620;i++)h.step()}
  const median=l=>+l.sort((a,b)=>a-b)[l.length>>1].toFixed(4);for(const k of ['turn','down','seated'])if(t[k])cost[k]=median(t[k]);cost.measureOnce={median:median(first),most:+Math.max(...first).toFixed(1)}}
writeFileSync(join(out,'results.json'),JSON.stringify({schema:1,bodies:measured,cost},null,1)+'\n')
for(const [id,r] of Object.entries(measured)){for(const s of SEATS)for(const k of ['fitted','crowd'])console.log(id,s.id,k,JSON.stringify(r[s.id][k]));console.log(id,'route',JSON.stringify(r.route))}
console.log(cost)
