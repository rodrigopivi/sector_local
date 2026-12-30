// Close pictures of the backpack on the player: standing, sprinting and riding. [MODE=webgl] node tasks/evidence/SL_44/look.mjs
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
  if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",`;(window as any).__game??={scene,camera,residents,walk};{const w=window as any,q=w.__view;if(q){const r=walk.character,y=r.rotation.y+q[0],h=q[2]??1.2;camera.position.set(r.position.x+Math.sin(y)*q[1],r.position.y+h+(q[3]??.15),r.position.z+Math.cos(y)*q[1]);camera.lookAt(r.position.x,r.position.y+h,r.position.z);camera.updateMatrixWorld()}};lighting.render(moved?'moving':false)`)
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
 const set=async(n)=>{for(const [k,a] of [['back',0],['turn',.75],['side',1.57],['front',3.14],['quarter',2.4]])await shot(n+'-'+k,[a,1.35])}
 await set('stand');await shot('stand-top',[.4,1,1.2,.8])
 await p.evaluate(()=>{window.__view=undefined;Object.assign(window.__game.walk.feet,{x:-52,z:-52})});await p.waitForTimeout(300);await p.keyboard.down('Shift');await p.keyboard.down('w');await p.waitForTimeout(600)
 for(const [k,a] of [['back',0],['side',1.57],['quarter',2.4]])await shot('run-'+k,[a,1.6]);await p.keyboard.up('w');await p.keyboard.up('Shift');await p.waitForTimeout(500)
 await p.evaluate(()=>{window.__view=undefined;const f=window.__game.walk.feet;Object.assign(f,{x:-25.4,z:-38.6})});await p.waitForTimeout(500);await p.keyboard.press('e');await p.waitForTimeout(2500);console.log('riding',await p.evaluate(()=>!!window.__game.walk.mark().bikes.ridden))
 for(const [k,a] of [['back',0],['side',1.57],['quarter',2.4]])await shot('ride-'+k,[a,1.7,1.35])
 console.log('errors',JSON.stringify(errors))
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await server.close();process.exit(code)}
