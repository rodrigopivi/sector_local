// Real touches through the browser, on a pretend iPhone 14, with the end of one finger withheld from the page, as
// when the system takes a touch away without a word.   node fingers.mjs DIST   (a production build)
import {chromium,devices} from 'playwright-core';import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import {join,extname,resolve} from 'node:path'
const root=resolve(process.argv[2]),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'}
const server=createServer((q,s)=>{const f=join(root,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));if(!f.startsWith(root)||!existsSync(f)||!statSync(f).isFile()){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});s.end(readFileSync(f))})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
async function game(){
  const c=await b.newContext({...devices['iPhone 14 landscape'],deviceScaleFactor:1}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{window.__swallow=false;for(const t of ['pointerup','pointercancel','lostpointercapture','touchend','touchcancel'])window.addEventListener(t,e=>{if(window.__swallow)e.stopImmediatePropagation()},true)})
  await p.goto(`http://127.0.0.1:${server.address().port}/?play&quality=low&walkAudit`);await p.waitForFunction(()=>document.querySelector('.walk-toggle')?.dataset.feet,null,{timeout:60000});await p.waitForTimeout(4000)
  const s=await c.newCDPSession(p),r=await p.locator('.pad').boundingBox(),mid={x:r.x+r.width/2,y:r.y+r.height/2}
  const feet=()=>p.evaluate(()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet))
  return {p,errors,mid,feet,
    // The direction of a short walk shows which way the camera looks.
    async heading(id){const a=await feet(),up={x:mid.x,y:mid.y-28,id};await this.touch('touchStart',{...mid,id});await this.touch('touchMove',up);await p.waitForTimeout(1500);const z=await feet();await this.touch('touchEnd');await p.waitForTimeout(600);return Math.atan2(z[0]-a[0],a.at(-1)-z.at(-1))},
    touch:(type,...touchPoints)=>s.send('Input.dispatchTouchEvent',{type,touchPoints}),
    async walked(ms=1200){const a=await feet();await p.waitForTimeout(ms);const z=await feet();return +Math.hypot(z[0]-a[0],z.at(-1)-a.at(-1)).toFixed(2)},done:()=>c.close()}
}
const cases={
  async 'an ordinary push walks, and stops when lifted'(g){const up={x:g.mid.x,y:g.mid.y-28,id:1};await g.touch('touchStart',{...g.mid,id:1});await g.touch('touchMove',up);const on=await g.walked();await g.touch('touchEnd');await g.p.waitForTimeout(700);const off=await g.walked(600);return [on>.6&&off<.05,`walked ${on} m, then ${off} m`]},
  async 'a new touch works after a finger was lost'(g){const up={x:g.mid.x,y:g.mid.y-28};await g.touch('touchStart',{...g.mid,id:1});await g.touch('touchMove',{...up,id:1});await g.p.evaluate(()=>{window.__swallow=true});await g.touch('touchEnd');await g.p.waitForTimeout(200);await g.p.evaluate(()=>{window.__swallow=false})
    await g.touch('touchStart',{...g.mid,id:2});await g.p.waitForTimeout(900);const still=await g.walked(500);await g.touch('touchMove',{...up,id:2});const on=await g.walked();await g.touch('touchEnd');await g.p.waitForTimeout(700);const off=await g.walked(600);return [still<.05&&on>.6&&off<.05,`new touch in the middle: ${still} m, pushed: ${on} m, lifted: ${off} m`]},
  async 'a finger that stays down works again after the window changed its size'(g){const up={x:g.mid.x,y:g.mid.y-28,id:1};await g.touch('touchStart',{...g.mid,id:1});await g.touch('touchMove',up);await g.p.waitForTimeout(400);await g.p.evaluate(()=>window.dispatchEvent(new Event('resize')));await g.p.waitForTimeout(700);const off=await g.walked(500);await g.touch('touchMove',{...up,y:up.y-2});const on=await g.walked();await g.touch('touchEnd');return [off<.05&&on>.6,`resized: ${off} m, moved again: ${on} m`]},
  async 'looking around works after a finger was lost'(g){const at={x:420,y:160},a=await g.heading(7);await g.touch('touchStart',{...at,id:1});await g.touch('touchMove',{x:422,y:160,id:1});await g.p.evaluate(()=>{window.__swallow=true});await g.touch('touchEnd');await g.p.waitForTimeout(200);await g.p.evaluate(()=>{window.__swallow=false})
    await g.touch('touchStart',{...at,id:2});for(let i=1;i<9;i++)await g.touch('touchMove',{x:at.x+i*15,y:at.y,id:2});await g.touch('touchEnd');const z=await g.heading(8);return [Math.abs(z-a)>.2,`turned ${(z-a).toFixed(2)} radians`]},
  async 'two fingers walk and look at once'(g){const up={x:g.mid.x,y:g.mid.y-28,id:1},a=await g.heading(7),f=await g.feet();await g.touch('touchStart',{...g.mid,id:1});await g.touch('touchMove',up);await g.touch('touchStart',up,{x:420,y:160,id:2});for(let i=1;i<9;i++)await g.touch('touchMove',up,{x:420+i*15,y:160,id:2});await g.p.waitForTimeout(700);const e=await g.feet();await g.touch('touchEnd');await g.p.waitForTimeout(600);const z=await g.heading(8),d=Math.hypot(e[0]-f[0],e.at(-1)-f.at(-1));return [Math.abs(z-a)>.2&&d>.4,`walked ${d.toFixed(2)} m while turning ${(z-a).toFixed(2)} radians`]},
}
let failed=0
await Promise.all(Object.entries(cases).map(async([name,run],i)=>{await new Promise(r=>setTimeout(r,i*300));const g=await game();try{const [ok,note]=await run(g);if(!ok||g.errors.length)failed++;console.log(ok&&!g.errors.length?'ok  ':'FAIL',name,'|',note,g.errors.join(';'))}catch(e){failed++;console.log('FAIL',name,e.message.slice(0,200))}finally{await g.done()}}))
await b.close();server.close();process.exitCode=failed?1:0
