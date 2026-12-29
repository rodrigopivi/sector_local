// Pictures of the round map. MODE=webgpu|webgl TOUCH=1 node tasks/evidence/UI_04/look.mjs
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
import {mkdirSync} from 'node:fs'
const gl=process.env.MODE==='webgl',touch=!!process.env.TOUCH,out='qa-output/look',tag=(gl?'gl':'gpu')+(touch?'-phone':'');mkdirSync(out,{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
 const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}})
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
 if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 const at=`http://127.0.0.1:${server.httpServer.address().port}/`
 const go=async q=>{await p.goto(at+q);await p.waitForFunction(()=>document.body.classList.contains('walking')&&document.querySelector('.minimap')?.hidden===false,null,{timeout:60000});await p.waitForTimeout(800)}
 const shot=n=>p.screenshot({path:`${out}/${tag}-${n}.jpg`,type:'jpeg',quality:80})
 // Everything that a player can press or read must stay clear of the map.
 const clear=async n=>{const hit=await p.evaluate(()=>{const m=document.querySelector('.minimap').getBoundingClientRect(),R=m.width/2+4,cx=m.x+m.width/2,cy=m.y+m.height/2
  return [...document.querySelectorAll('button,.brief,.opening,.mission-pin,output,.walk-hud span,.lighting')].filter(e=>e.checkVisibility()&&e.textContent.trim()).filter(e=>{const r=e.getBoundingClientRect();return r.width&&Math.hypot(Math.max(r.left,Math.min(cx,r.right))-cx,Math.max(r.top,Math.min(cy,r.bottom))-cy)<R}).map(e=>e.className||e.textContent)})
  console.log(tag,n,hit.length?'COVERS '+hit.join(', '):'clear')}
 if(process.env.COST){await go('?play&walkAudit');const cost=async()=>{console.log(tag,'cost of a move with its layout',await p.evaluate(async()=>{
  const {minimap}=await import('/src/cities/arequipa/minimap.ts'),m=document.querySelector('.minimap'),map=minimap({getWorldDirection:v=>v.set(Math.sin(n/50),0,1)});let n=0
  const own=[...document.querySelectorAll('.minimap')].at(-1);map.update({x:0,z:35});await new Promise(r=>setTimeout(r,500));map.update({x:0,z:35})
  const t=performance.now();for(;n<3000;n++){map.update({x:n/100,z:35});own.getBoundingClientRect()}const each=(performance.now()-t)/3000,shown=!own.hidden;map.dispose();return each.toFixed(4)+' ms, shown '+shown}))};await cost().catch(async()=>{await p.waitForTimeout(6000);await cost()})}
 else if(process.env.MISSION!=='1'){
 await go('?play&walkAudit');await shot('plaza');await clear('plaza')
 for(const name of ['bajadaagustin','puentebolognesi','bici']){await p.evaluate(n=>window.__aqpDebug.go(n),name);await p.waitForTimeout(1000);await shot(name);await clear(name)}
 if(!touch)for(const width of [1000,860,700]){await p.setViewportSize({width,height:640});await p.waitForTimeout(400);await shot(width);await clear(width+' wide')}
 for(const n of ['.lighting button:last-child'])if(!touch){await p.setViewportSize({width:1280,height:720});await p.click(n);await p.waitForTimeout(9000);await shot('night')}
 }else{
 await go('?campaign=opening&walkAudit');await p.waitForTimeout(1500)
 const dot=()=>p.evaluate(()=>[...document.querySelectorAll('.minimap .goal')].map(e=>e.style.transform+(e.classList.contains('off')?' rim':'')).join())
 await shot('offer');await clear('mission');console.log(tag,'dot',await dot())
 await p.evaluate(()=>window.__aqpDebug.go('bajadaagustin'));await p.waitForTimeout(1000);await shot('far');await clear('far');console.log(tag,'dot far',await dot())
 await p.evaluate(()=>window.__aqpDebug.go('bici'));await p.waitForTimeout(800);await shot('near');await clear('near');console.log(tag,'dot near',await dot())
 // Without the picture the game goes on.
  await p.route(u=>/minimap\.png$/.test(u.href),r=>r.abort());await p.goto(at+'?play&walkAudit')
 await p.waitForFunction(()=>document.body.classList.contains('walking'),null,{timeout:60000});await p.waitForTimeout(500)
 const feet=()=>p.evaluate(()=>document.querySelector('.walk-toggle').dataset.feet),a=await feet();await p.keyboard.down('KeyW');await p.waitForTimeout(900);await p.keyboard.up('KeyW')
 console.log(tag,'no picture: hidden',await p.evaluate(()=>document.querySelector('.minimap').hidden),'still walks',a!==await feet())
 }
 console.log(tag,'dots',await p.locator('.minimap .goal').count(),'errors',errors.join(' | ')||'none')
}catch(e){console.log(tag,'FAILED',e.message.slice(0,300))}finally{await b.close();await server.close();process.exit()}
