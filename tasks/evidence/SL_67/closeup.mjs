// SL_67. Everybody whom the mission can show, from the left, the front and the right, with both signs on. Writes one picture for each side.
import {createServer} from 'vite';import {chromium} from '../../../tools/chrome.mjs';import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
 if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",";(window as any).__game??={camera,walk,scene};{const v=(window as any).__at;if(v){camera.fov=v[6]??30;camera.position.set(v[0],v[1],v[2]);camera.lookAt(v[3],v[4],v[5]);camera.updateProjectionMatrix();camera.updateMatrixWorld()}};lighting.render(moved?'moving':false)")
 if(/lookout\/index\.ts$/.test(id))return swap(swap(c,'bodies[i]!.wear.show(s.has.tattoo,s.has.gun)','bodies[i]!.wear.show(true,true)'),"job=lookout(level,roofWay.post,walls,nav,floor)","job=lookout(level,roofWay.post,walls,nav,floor);setInterval(()=>{for(const [i,s] of job!.people.entries()){Object.assign(s.at,{x:-2+i*.8,z:49});s.yaw=(window as any).__turn??0;s.speed=0}},4)")}}
const s=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
try{
 const {cityId,version,seed}=data,p=await b.newPage({viewport:{width:1500,height:470}});p.on('pageerror',e=>console.log('ERR',e.message))
 await p.addInitScript(([k,v])=>{localStorage.setItem(k,v);localStorage.setItem('apu.walk.v1',JSON.stringify({difficulty:'hard'}))},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,5).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))})])
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000});await p.evaluate(()=>Object.assign(window.__game.walk.feet,{x:3,z:51.6}))
 await p.waitForSelector('.lookout[data-state=offer] .accept:enabled',{timeout:40000});await p.waitForTimeout(400);await p.keyboard.press('e');await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
 for(const [n,turn] of [['left',-Math.PI/2],['front',Math.PI],['right',Math.PI/2],['back',0]]){await p.evaluate(t=>{window.__turn=t;window.__at=[2,2.2,58,2,.95,49,16]},turn);await p.waitForTimeout(900);await p.screenshot({path:`qa-output/play/close-${n}.jpg`,type:'jpeg',quality:92})}
 await p.evaluate(()=>{window.__turn=-Math.PI/2;window.__at=[2,2.6,56,2,1.4,49,18]});await p.waitForTimeout(900);await p.screenshot({path:'qa-output/play/close-necks.jpg',type:'jpeg',quality:92})
}catch(e){code=1;console.log('FAIL',e.message.slice(0,300))}finally{await b.close();await s.close();process.exit(code)}
