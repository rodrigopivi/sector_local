// SL_77. What the game counts of each sign for the people of mission 6, every 15 degrees (0: face to us, 90: their left side), and pictures with the ink and the gun lit, to compare.
import fs from 'node:fs';import {createServer} from 'vite';import {chromium} from '../../../tools/chrome.mjs';import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const once=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
 if(/arequipa\/start\.ts$/.test(id))return once(c,"lighting.render(moved?'moving':false)",";(window as any).__game??={scene,camera,residents,walk};lighting.render(moved?'moving':false)")
 if(/lookout\/index\.ts$/.test(id))return once(c,"job=lookout(level,roofWay.post,walls,nav,floor)","job=lookout(level,roofWay.post,walls,nav,floor);(window as any).__job=job")}}
const s=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await s.listen();const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0;fs.mkdirSync('qa-output/play',{recursive:true})
try{const {cityId,version,seed}=data,p=await b.newPage({viewport:{width:1000,height:600}}),wait=ms=>p.waitForTimeout(ms);p.setDefaultTimeout(60000)
 await p.addInitScript(v=>localStorage.setItem('sectorlocal.campaign.v1.arequipa',v),JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,5).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}))
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?quality=high`);await p.waitForFunction(()=>window.__game?.walk.feet&&document.querySelector('.lookout'));await wait(1500)
 await p.evaluate(()=>Object.assign(window.__game.walk.feet,{x:3,z:51.6}));await p.waitForSelector('.lookout[data-state=offer] .accept:enabled');await p.keyboard.press('e');await wait(600)
 const st=()=>p.evaluate(()=>{const g=window.__game,e=g.camera.matrixWorld.elements,f=g.walk.feet;return {f:[f.x,f.y,f.z],d:[-e[8],-e[10]]}})
 let held=new Set();const keys=async w=>{for(const k of held)if(!w.has(k))await p.keyboard.up(k);for(const k of w)if(!held.has(k))await p.keyboard.down(k);held=w}
 for(const [x,z] of [[2.4,57],[2.45,61.4],[2.25,68],[2.1,75.4],[-2.3,75.3],[-2.2,68],[-2.05,61.5],[-1.7,58.4],[-1.62,57.2]])for(let k=0;k<(z===57.2?45:700);k++){const {f,d}=await st(),dx=x-f[0],dz=z-f[2],l=Math.hypot(dx,dz)||1,h=Math.hypot(...d)||1;if(l<.4)break
  const a=(dx*-d[1]+dz*d[0])/l/h,q=(dx*d[0]+dz*d[1])/l/h,w=new Set();if(q>.38)w.add('w');if(q<-.38)w.add('s');if(a>.38)w.add('d');if(a<-.38)w.add('a');await keys(w);await wait(12)}
 await keys(new Set());await p.waitForSelector('.lookout.talking',{state:'attached'});await wait(500);await p.keyboard.press('e');await wait(400);await p.keyboard.press('g');await wait(700);await p.keyboard.press('x');await wait(300);await p.keyboard.press('x');await wait(600)
 // Nobody moves by themselves from here on.
 const i=await p.evaluate(()=>{const j=window.__job,i=j.people.findIndex(s=>s.has.gun&&s.has.tattoo);j.step=()=>undefined;const s=j.people[i];s.at.x=-1;s.at.z=20;s.speed=0;return i})
 // The ink shines green and the gun red, so that their pixels can be counted. What hides them still hides them.
 await p.evaluate(()=>{const g=window.__game;g.scene.traverse(o=>{if(o.name==='Tatuaje'){o.material.color.set(0);o.material.emissive.setRGB(0,4,0)}});
  const paint=o=>o.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh){m.material=[m.material].flat().map(q=>{const c=q.clone();c.map=null;c.color.set(0);c.emissive?.setRGB(4,0,0);return c});if(m.material.length===1)m.material=m.material[0]}})
  g.scene.traverse(o=>{if(o.isBone&&o.name==='hips')for(const c of o.children)if(!c.isBone)paint(c)})})
 const people=await p.evaluate(()=>window.__job.people.map((s,i)=>({i,...s.has}))),only=process.argv[2]?.split(',').map(Number)
 for(const {i,tattoo,gun} of people.filter(o=>!only||only.includes(o.i))){
  const row=[]
  await p.evaluate(i=>{const ps=window.__job.people;ps.forEach((s,k)=>{s.speed=0;s.at.x=k===i?-1:-40+k;s.at.z=k===i?20:-38})},i)
  for(let deg=-180;deg<180;deg+=15){
   await p.evaluate(([i,deg])=>{const s=window.__job.people[i],c=window.__game.camera.position;s.yaw=Math.atan2(-(c.x-s.at.x),-(c.z-s.at.z))-deg*Math.PI/180;s.marked=false},[i,deg])
   for(let k=0;k<30;k++){const off=await p.evaluate(i=>{const g=window.__game,c=g.camera,o=window.__job.people[i].at,e=c.matrixWorld.elements,yaw=Math.atan2(e[8],e[10]),pitch=Math.asin(-e[9]),dx=o.x-c.position.x,dz=o.z-c.position.z,l=Math.hypot(dx,dz);let a=Math.atan2(-dx,-dz)-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));const q=Math.atan2(1.3-c.position.y,l)-pitch,k=.005*.95*Math.min(1,Math.tan(c.fov*Math.PI/360)/Math.tan(65*Math.PI/360));g.walk.orbit(-a/k*.6,-q/k*.6);return Math.hypot(a,q)*l},i);await wait(16);if(off<.05)break}
   await p.evaluate(i=>{const s=window.__job.people[i];s.watched.tattoo=s.watched.gun=0;s.marked=false},i);await wait(450)
   const w=await p.evaluate(i=>({...window.__job.people[i].watched}),i),png=await p.screenshot({clip:{x:250,y:60,width:500,height:480}})
   if(deg%45===0)fs.writeFileSync(`qa-output/play/paint${i}-${deg}.png`,png)
   row.push([deg,'tattoo',w.tattoo.toFixed(2),'gun',w.gun.toFixed(2)].join(' '))}
  console.log(`person ${i}`,(await p.evaluate(()=>window.__game.camera.fov)).toFixed(1),row.join(' | '))}
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await s.close();process.exit(code)}
