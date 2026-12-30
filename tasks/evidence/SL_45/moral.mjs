// A sereno and the car in Calle Moral, in the running game. [MODE=webgl] node tasks/evidence/SL_45/moral.mjs
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
  if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",`;const r0=()=>walk.character.position.y;(window as any).__game??={scene,camera,residents,walk};{const w=window as any,q=w.__view;if(q){const r=walk.character,y=r.rotation.y+q[0],h=q[2]??1.2;camera.position.set(r.position.x+Math.sin(y)*q[1],r.position.y+h+(q[3]??.15),r.position.z+Math.cos(y)*q[1]);camera.lookAt(r.position.x,r.position.y+h,r.position.z);camera.updateMatrixWorld()}const o=w.__at;if(o){camera.position.set(o[2],r0()+2.2,o[3]);camera.lookAt(o[0],r0()+1.1,o[1]);camera.updateMatrixWorld()}};lighting.render(moved?'moving':false)`)
  if(/express\/index\.ts$/.test(id))return swap(c,'run=round(level,ground)','run=round(level,ground);(window as any).__run=run')}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0;fs.mkdirSync('qa-output/play',{recursive:true})
try{
 const {cityId,version,seed}=data,p=await b.newPage({viewport:{width:640,height:640}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 if(process.env.MODE==='webgl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.addInitScript(([k,v])=>{localStorage.setItem(k,v);localStorage.setItem('apu.walk.v1',JSON.stringify({language:'es',difficulty:'normal'}))},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})])
 await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000})
 await p.waitForSelector('.express .accept:enabled',{timeout:30000});await p.waitForTimeout(500);await p.keyboard.press('e');await p.waitForTimeout(5000)
 await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
 const shot=async(n,v)=>{await p.evaluate(v=>{window.__view=v},v);await p.waitForTimeout(350);await p.screenshot({path:`qa-output/play/look-${n}.jpg`,type:'jpeg',quality:88})}
 const at=(x,z,ex,ez)=>p.evaluate(v=>{window.__at=v},[x,z,ex,ez]),shoot=n=>p.screenshot({path:`qa-output/play/${n}.jpg`,type:'jpeg',quality:85})
 // Out of sight, and near enough for the car and the serenos to be there.
 await p.evaluate(()=>{const g=window.__game;Object.assign(g.walk.feet,{x:-111,z:-166});window.__run.begin(0,true,9999);window.__keep=setInterval(()=>Object.assign(g.walk.feet,{x:-111,z:-166}),16)})
 // The body as it is drawn, in every frame of 20 seconds.
 const log=await p.evaluate(()=>new Promise(done=>{const body=window.__game.scene.getObjectByName('sereno.1').children[0],out=[],t0=performance.now();const f=()=>{out.push([performance.now()-t0,body.position.x,body.position.z]);out.at(-1)[0]<20000?requestAnimationFrame(f):done(out)};f()}))
 let stops=0,moving=0;for(let i=5;i<log.length;i++){const v=Math.abs(log[i][1]-log[i-5][1])/(log[i][0]-log[i-5][0])*1000;if(v>.9)moving++;else if(v>.05)stops++}
 console.log('frames',log.length,'at walking pace',moving,'slow but not standing',stops,'z',Math.min(...log.map(e=>e[2])).toFixed(2),Math.max(...log.map(e=>e[2])).toFixed(2))
 // The car passes beside the beat, and then somebody stands in its lane.
 const car=()=>p.evaluate(()=>{const v=window.__traffic.vehicle;return v&&[v.x,v.z]})
 await p.waitForFunction(()=>{const v=window.__traffic.vehicle;return v&&v.x<-98&&v.x>-104},null,{timeout:60000,polling:50}).catch(()=>console.log('no car',0));await at(-108,-184,-122,-181);await p.waitForTimeout(60);console.log('car',await car());await shoot('car-beside')
 // The car needs three minutes for its round, so time runs faster for it until it is back.
 await p.evaluate(()=>{const id=setInterval(()=>{const v=window.__traffic.vehicle;if(v&&v.x<20&&v.x>-60)clearInterval(id);else for(let i=0;i<8;i++)window.__traffic.update(.05,window.__game.walk.feet,false)},16)})
 await p.waitForFunction(()=>{const v=window.__traffic.vehicle;return v&&v.x<20&&v.x>-60},null,{timeout:150000,polling:100})
 await p.evaluate(()=>{const s=window.__run.serenos[1];window.__gap=9;window.__still=setInterval(()=>{Object.assign(s.at,{x:-105,z:-186.2});const v=window.__traffic.vehicle;if(v)window.__gap=Math.min(window.__gap,Math.hypot(Math.max(0,Math.abs(v.x+105)-v.w),Math.max(0,Math.abs(v.z+186.2)-v.d)))},8)})
 await at(-103,-186,-113,-181.5);await p.waitForFunction(()=>window.__traffic.vehicle?.x<-101,null,{timeout:60000});await p.waitForTimeout(5000);console.log('car',await car(),'nearest',await p.evaluate(()=>window.__gap));await shoot('car-waits')
 await p.evaluate(()=>clearInterval(window.__still));const x=(await car())[0];await p.waitForTimeout(9000);console.log('goes on',x,(await car())?.[0])
 console.log('errors',JSON.stringify(errors))
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await server.close();process.exit(code)}
