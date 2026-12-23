// Frame time with the old rules and the new ones, taking turns every ten frames in one page.
// Page loads differ too much to compare. Run alone: node tasks/evidence/CORE_34/swap.mjs DIST phone|desktop [webgl]
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const [dist,kind,gl]=process.argv.slice(2),phone=kind==='phone',port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/CORE_34/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const places={plaza:[20,-20,0,-60],mercaderes:[150,-65,186,-70],'mercaderes corner':[186,-66,188,-120],'in jerusalen':[186.2,-92,187.5,-150],'jerusalen corner':[186,-172,150,-186],'moral east':[120,-184.5,80,-186],ugarte:[-20,-308,20,-308],'san francisco':[66,-240,66,-300]}
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await (await b.newContext(phone?devices['iPhone 14 landscape']:{viewport:{width:1440,height:900}})).newPage();p.on('pageerror',e=>console.log('PAGE',e.message));if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=${phone?'low':'high'}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(3000)
const r=await p.evaluate(async places=>{const g=window.__game,B=g.renderer.backend,px=new Uint8Array(4),real=g.lighting.render,s=g.scene,rule=s.onBeforeRender,N=n=>s.getObjectByName(n),rows={}
 const always=['Jardines','Flores','Municipal','San Agustín','Pileta del Tuturutu','Bicicletas de la plaza','Piloto norte','Comedores del pasaje','ugarte-zela','ugarte-zela glass','Plaza San Francisco','Moral stone','Moral glass','Moral signs'].map(N).filter(Boolean)
 const [M,A,W,C,J]=['Calle Mercaderes','Calle San Francisco','Calle Santa Catalina','Moral · Ugarte · Zela','Calle Jerusalén'].map(N);let old=false
 s.onBeforeRender=(...q)=>{rule.apply(s,q);if(!old)return;const {x,z}=g.camera.position,sh=[-185.3,-308.7,-431.5].some(l=>Math.abs(z-l)<13)||(z< -54&&z> -129)
  for(const o of always)o.visible=true
  M.visible=(z< -45&&z> -100)||x>64;C.visible=z< -112||(x>86&&z< -168);A.visible=(sh||x>48||(z<=-129&&x> -20))&&!(x>174&&z< -84&&z> -168);W.visible=sh||x< -48||(z<=-129&&x<=-20);J.visible=x>86||Math.abs(z+185.3)<13}
 for(const [name,v] of Object.entries(places)){window.__frame=c=>{c.position.set(v[0],1.95,v[1]);c.lookAt(v[2],2.6,v[3]);c.updateMatrixWorld();return true}
  await new Promise(q=>setTimeout(q,500));g.lighting.render=()=>{};const t=[[],[]],d=[0,0],k=[0,0]
  for(let i=0;i<240;i++){const n=Math.floor(i/10)%2;old=!n;await new Promise(requestAnimationFrame);const a=performance.now();real(true);d[n]=g.renderer.info.render.drawCalls;k[n]=g.renderer.info.render.triangles
   if(B.gl)B.gl.readPixels(0,0,1,1,B.gl.RGBA,B.gl.UNSIGNED_BYTE,px);else await B.device.queue.onSubmittedWorkDone();if(i>19&&i%10>1)t[n].push(performance.now()-a)}
  g.lighting.render=real;const q=(a,f)=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*f)].toFixed(1),half=a=>[a.slice(0,a.length/2),a.slice(a.length/2)].map(h=>q(h,.5)).join(' / ')
  rows[name]={'old ms':q(t[0],.5),'new ms':q(t[1],.5),'old p95':q(t[0],.95),'new p95':q(t[1],.95),'old halves':half(t[0]),'new halves':half(t[1]),draws:d.join(' / '),'M triangles':k.map(x=>(x/1e6).toFixed(2)).join(' / ')}}
 return {rows,gpu:!!B.isWebGPUBackend}},places)
console.log(kind,r.gpu?'WebGPU':'WebGL 2');console.table(r.rows)}finally{await b.close();server.kill()}
