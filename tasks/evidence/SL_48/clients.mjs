// The clients of M04 in the running game. [MODE=webgl] [HEAD=1] [ONLY=2] node tasks/evidence/SL_48/clients.mjs
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
  if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",`;const r0=()=>walk.character.position.y;(window as any).__game??={scene,camera,residents,walk};{const w=window as any,q=w.__view;if(q){const r=walk.character,y=r.rotation.y+q[0],h=q[2]??1.2;camera.position.set(r.position.x+Math.sin(y)*q[1],r.position.y+h+(q[3]??.15),r.position.z+Math.cos(y)*q[1]);camera.lookAt(r.position.x,r.position.y+h,r.position.z);camera.updateMatrixWorld()}const o=w.__at;if(o){camera.position.set(o[2],r0()+1.35,o[3]);camera.lookAt(o[0],r0()+1,o[1]);camera.updateMatrixWorld()}};{const v=(window as any).__cam;if(v){camera.position.set(v[0],v[1],v[2]);camera.lookAt(v[3],v[4],v[5]);camera.updateMatrixWorld()}};lighting.render(moved?'moving':false)`)
  if(/express\/index\.ts$/.test(id))return swap(swap(c,'run=round(level,ground)','run=round(level,ground);(window as any).__run=run;(window as any).__person=person'),"speed=run!.running||step==='meet'?s.speed:0",'speed=0')}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0;fs.mkdirSync('qa-output/play',{recursive:true})
try{
 const {cityId,version,seed}=data,p=await b.newPage({viewport:{width:800,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 if(process.env.MODE==='webgl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.addInitScript(([k,v])=>{localStorage.setItem(k,v);localStorage.setItem('apu.walk.v1',JSON.stringify({language:'es',difficulty:'normal'}))},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})])
 await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000})
 await p.waitForSelector('.express .accept:enabled',{timeout:30000});await p.waitForTimeout(500);await p.keyboard.press('e');await p.waitForTimeout(5000)
 await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
 const shot=async(n,v)=>{await p.evaluate(v=>{window.__view=v},v);await p.waitForTimeout(350);await p.screenshot({path:`qa-output/play/look-${n}.jpg`,type:'jpeg',quality:88})}
 // Each client in their street, close. One walk round each. HEAD=1 looks at the head only.
 const {clients}=await server.ssrLoadModule('/src/cities/arequipa/express/rules.ts'),close=!!process.env.HEAD
 for(const [i,c] of clients.entries()){if(process.env.ONLY&&+process.env.ONLY!==i+1)continue
  await p.evaluate(([x,z,i])=>{window.__run.begin(i,true,9999);window.__run.stop();clearInterval(window.__k);const f=window.__game.walk.feet;window.__k=setInterval(()=>Object.assign(f,{x,z}),4)},[c.x-Math.sin(c.yaw)*7.5,c.z-Math.cos(c.yaw)*7.5,i]);await p.waitForTimeout(200)
  await p.evaluate(i=>window.__person(i),i+1);await p.waitForTimeout(500)
  for(const [n,a] of [['front',0],['quarter',.8],['side',1.57],['back',3.14]]){const d=close?.75:2.3,y=c.yaw+a,ex=c.x-Math.sin(y)*d,ez=c.z-Math.cos(y)*d
   await p.evaluate(([x,z,ex,ez,close,i])=>{const h=window.__game.scene.getObjectByName('client.'+i).skeleton.bones.find(b=>b.name==='head').matrixWorld.elements[13];window.__cam=[ex,h+(close?.1:-.2),ez,x,h+(close?.06:-.62),z]},[c.x,c.z,ex,ez,close,i+1]);await p.waitForTimeout(260)
   await p.screenshot({path:`qa-output/play/${close?'head':'whole'}-${i+1}-${n}.jpg`,type:'jpeg',quality:88})}}
 console.log('errors',JSON.stringify(errors))
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await server.close();process.exit(code)}
