// Where everybody ends up, how things behave at a fixed step, and how deep they sink into each other.
//   node tasks/evidence/ENG_05/try.mjs OUT
import {writeFileSync,mkdirSync} from 'node:fs'
import {lanes,depth,walls} from './scene.mjs';import {game,ours} from './ours.mjs';import * as RA from './rapier.mjs';import * as JO from './jolt.mjs'
const out=process.argv[2];mkdirSync(out,{recursive:true})
const G=await game();await RA.start();await JO.start()
const make={ours:o=>ours(G,o),rapier:o=>RA.rapier(o),jolt:o=>JO.jolt(o)},r=(v,k=3)=>+v.toFixed(k),result={walk:{},rates:{},bike:{},throw:{},door:{},push:{},stack:{},field:{},repeat:{}}
// The capsules of the libraries are round below, so what is lower than its round end does not count.
const n0=(n,p)=>n==='ours'?{...p,y:0}:{...p,y:p.y+.32}
function walk(name,lane,{hz=60,mode='walk',time=6,path}={}){
  const w=make[name]({dt:1/hz}),l=lanes[lane],m=w.walker(l.x,0);let deep=0,top=0,jumped=false,jerk=0,last=0
  for(let i=0;i<time*hz;i++){const p0=m.place(),jump=l.jump&&!jumped&&p0.z>l.jump;if(jump)jumped=true;m.move(1/hz,0,1,mode,!!jump);w.step(1/hz);const p=m.place();deep=Math.max(deep,depth(n0(name,p),.32));top=Math.max(top,p.y);jerk=Math.max(jerk,Math.abs(p.y-last));last=p.y;path?.push([r(p.x),r(p.z)])}
  const p=m.place(),q={x:r(p.x-l.x),y:r(p.y),z:r(p.z),top:r(top),deep:r(deep,4),lift:r(jerk)};w.free();return q
}
const paths={};const course=['open','kerb 0.15','ledge 0.25','ledge 0.40','stairs','ramp 10 deg','wall, straight','wall, 30 deg','inside corner','gap 0.70','gap 0.60','thin post','bench, jump']
for(const lane of course){result.walk[lane]={};paths[lane]={};result.rates[lane]={}
  for(const n in make){const mode=lane==='bench, jump'?'sprint':'walk';result.walk[lane][n]=walk(n,lane,{mode,path:paths[lane][n]=[]})
    const at=[30,60,144].map(hz=>walk(n,lane,{hz,mode,time:4}));result.rates[lane][n]=r(Math.max(...at.map(a=>Math.max(...at.map(b=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z))))))}}
for(const [name,lane,fast,time] of [['kerb 0.10, 2 m/s','kerb 0.10',0,9],['kerb 0.10, 8 m/s','kerb 0.10',1,4],['wall, straight','wall, straight',1,4],['wall, 30 deg','wall, 30 deg',1,3],['stairs','stairs',1,4],['gap 0.70','gap 0.70',1,3]]){result.bike[name]={}
  for(const n in make){const w=make[n]({}),l=lanes[lane],b=w.bike(l.x,0,fast);let deep=0,why=null,most=0;for(let i=0;i<time*60;i++){b.move(1/60);w.step(1/60);const p=b.place();why??=p.why;most=Math.max(most,p.speed);const yaw=p.yaw??Math.PI;for(const s of [1,-1])deep=Math.max(deep,depth({x:p.x-Math.sin(yaw)*.565*s,z:p.z-Math.cos(yaw)*.565*s,y:p.y},.3))}
    const p=b.place();result.bike[name][n]={x:r(p.x-l.x),y:r(p.y),z:r(p.z),speed:r(p.speed,1),most:r(most,1),deep:r(deep,4),why};w.free()}}
// A stone of about 11 cm and 0.8 kg, a ball in the control and a small box in the libraries, thrown at 14 m/s: at a wall, and over open ground onto stairs.
for(const [name,lane,z,v] of [['open ground','open',0,{x:0,y:6,z:12.6}],['at a wall','throw',0,{x:0,y:3,z:13.7}],['onto stairs','stairs',-9,{x:0,y:6,z:12.6}]]){result.throw[name]={}
  for(const n in make){const ends=[30,60,120].map(hz=>{const w=make[n]({dt:1/hz}),l=lanes[lane],i=w.prop(n==='ours'?{r:.05}:{w:.06,h:.05,d:.055},{x:l.x,y:1.6,z},v,{mass:.8,fast:true});for(let k=0;k<8*hz;k++)w.step(1/hz);const p=w.at(i);w.free();return {x:r(p.x-l.x,2),y:r(p.y,2),z:r(p.z,2),still:p.still}});result.throw[name][n]=ends}}
// Fast bits (3 cm balls) against a door of 5 cm: how many of 40 go through, from 10 to 88 m/s.
for(const [n,fast] of [['ours',true],['rapier',false],['rapier',true],['jolt',false],['jolt',true]]){const w=make[n]({dt:1/60}),l=lanes.door;const ids=[];for(let k=0;k<40;k++)ids.push(w.prop({r:.03},{x:l.x-.9+k*.045,y:1.5,z:1+(k%7)*.13},{x:0,y:0,z:10+k*2},{mass:.1,fast}));let through=0;const seen=new Set();for(let i=0;i<40;i++){w.step(1/60);ids.forEach(j=>{const p=w.at(j);if(p.z>6.03&&Math.abs(p.x-l.x)<1.0&&p.y<2.9)seen.add(j)})}result.door[n+(n==='ours'?'':fast?', swept':', plain')]=seen.size;w.free()}
// The walker pushes a market crate of 12 kg, 0.5 m wide, for 4 s; then the bicycle meets one.
for(const n in make){result.push[n]={}
  for(const hz of [30,60,120]){const w=make[n]({dt:1/hz}),l=lanes.crate,m=w.walker(l.x,0),i=w.prop({w:.25,h:.25,d:.25},{x:l.x+.05,y:.25,z:2},undefined,{mass:12});let into=0;for(let k=0;k<4*hz;k++){m.move(1/hz,0,1,'walk');w.step(1/hz);const p=m.place(),c=w.at(i),dz=Math.max(0,Math.abs(c.z-p.z)-.25),dx=Math.max(0,Math.abs(c.x-p.x)-.25);if(Math.abs(c.y-.25)<.1)into=Math.max(into,.32-Math.hypot(dx,dz))}const p=m.place(),c=w.at(i);result.push[n][hz]={walker:r(p.z,2),crate:[r(c.x-l.x,2),r(c.y,2),r(c.z,2)],into:r(into)};w.free()}
  const w=make[n]({}),l=lanes.crate,crate={x:l.x,z:6,top:.5,c:1,s:0,w:.25,d:.25},b=w.bike(l.x,0,1,[crate]),i=n==='ours'?-1:w.prop({w:.25,h:.25,d:.25},{x:l.x+.05,y:.25,z:6},undefined,{mass:12});for(let k=0;k<180;k++){b.move(1/60);w.step(1/60)}const p=b.place();result.push[n].bicycle={z:r(p.z,2),x:r(p.x-l.x,2),speed:r(p.speed,1),why:p.why,crate:i<0?'part of the walls':Object.values(w.at(i)).slice(0,3).map((v,k)=>r(v-(k?0:l.x),2))};w.free()}
// Twenty stacks of eight crates, each a little more crooked, for 10 s; 100 crates dropped in a heap. Sinking is measured against the floor and, in the stack, against each other.
const corner=p=>{const q=p.q??{x:0,y:0,z:0,w:1},R=[2*(q.x*q.y+q.w*q.z),1-2*(q.x*q.x+q.z*q.z),2*(q.y*q.z-q.w*q.x)];return p.y-.25*(Math.abs(R[0])+Math.abs(R[1])+Math.abs(R[2]))}
for(const n of ['rapier','jolt'])for(const hz of [30,60,120])for(let t=0;t<20;t++){const w=make[n]({dt:1/hz}),l=lanes.stack,ids=[];for(let k=0;k<8;k++)ids.push(w.prop({w:.25,h:.25,d:.25},{x:l.x+(k%2)*(.01+t*.005),y:.25+k*.5,z:4},undefined,{mass:12}));for(let k=0;k<10*hz;k++)w.step(1/hz);const p=ids.map(i=>w.at(i));const d=Math.max(...p.map((q,k)=>Math.hypot(q.x-l.x-(k%2)*(.01+t*.005),q.z-4))),s=(result.stack[n]??={})[hz]??={stand:0,drift:0,sink:0};if(p[7].y>3.5){s.stand++;s.drift=Math.max(s.drift,r(d));s.sink=Math.max(s.sink,r(3.75-p[7].y))}w.free()}
function heap(n,hz,count=100){const w=make[n]({dt:1/hz}),l=lanes.field,ids=[];for(let k=0;k<count;k++)ids.push(w.prop({w:.25,h:.25,d:.25},{x:l.x+(k%4)*.55+(k%3)*.04,y:.6+Math.floor(k/16)*.6,z:20+(Math.floor(k/4)%4)*.55},undefined,{mass:12}));let deep=0,quiet=null;for(let k=0;k<12*hz;k++){w.step(1/hz);for(const i of ids)deep=Math.max(deep,-corner(w.at(i)));if(quiet===null&&ids.every(i=>w.at(i).still))quiet=r(k/hz,1)}const p=ids.map(i=>w.at(i));w.free();return {deep:r(deep),last:r(Math.max(...p.map(q=>-corner(q))),4),quiet,lost:p.filter(q=>q.y<-.2).length,p}}
for(const n of ['rapier','jolt'])for(const hz of [30,60,120]){const {p,...s}=heap(n,hz);(result.field[n]??={})[hz]=s}
for(const n in make){const a=heap(n,60).p,b=heap(n,60).p;result.repeat[n]=a.every((q,i)=>q.x===b[i].x&&q.y===b[i].y&&q.z===b[i].z)}
writeFileSync(out+'/paths.json',JSON.stringify(paths));writeFileSync(out+'/try.json',JSON.stringify(result,null,1));for(const k in result){console.log('## '+k);for(const a in result[k])console.log(a,JSON.stringify(result[k][a]))}
await G.close();process.exit()
