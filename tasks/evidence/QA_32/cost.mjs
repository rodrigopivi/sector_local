// Time to draw one frame with each door in the same session, down to the finished graphics work. The control is
// measured twice, as A and B, to show how much two equal measurements differ. Blocks run in the order A S B B S A.
//   node cost.mjs DIST   DIST made with CORE_25's phone.mjs build
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const port=9100+Math.floor(Math.random()*90),s=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',process.argv[2],'qa-output/QA_32/reports',String(port)]);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),rows={}
try{for(const [name,ctx,gl] of [['phone WebGPU',devices['iPhone 14 landscape'],''],['phone WebGL 2',devices['iPhone 14 landscape'],'&gl'],['desktop WebGPU',{viewport:{width:1440,height:900}},''],['desktop WebGL 2',{viewport:{width:1440,height:900}},'&gl']])for(let start=1;start<=3;start++){
  const c=await b.newContext(ctx),p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',e.message))
  await p.goto(`http://127.0.0.1:${port}/?play&portal=study&portalAudit&quality=${name[0]==='p'?'low':'high'}&t=play${gl}`);await p.waitForFunction(()=>window.__game?.walk.feet&&document.body.dataset.portal==='near'&&window.__game.residents.ready,null,{timeout:80000,polling:50});await p.waitForTimeout(3000)
  const r=await p.evaluate(async()=>{const g=window.__game,B=g.renderer.backend,gl=B.gl,px=new Uint8Array(4)
    const hold=cam=>{cam.position.set(68,4,-449.5);cam.lookAt(69,4.7,-453.65);cam.updateMatrixWorld();window.__portal.update();return true};Object.defineProperty(window,'__frame',{get:()=>hold,set(){}})
    const real=g.lighting.render,t={A:[],S:[],B:[]},draws={}
    g.lighting.render=()=>{};await new Promise(q=>setTimeout(q,200))
    for(let round=0;round<8;round++)for(const k of 'ASBBSA'){await window.__portal.switchTo(k==='S')
      for(let i=0;i<24;i++){await new Promise(requestAnimationFrame);const s=performance.now();real(true);if(k!=='B')draws[k]=[g.renderer.info.render.drawCalls,g.renderer.info.render.triangles];if(gl)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);else await B.device.queue.onSubmittedWorkDone();if(i>3)t[k].push(performance.now()-s)}}
    g.lighting.render=real;const q=(a,v)=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*v)],mean=v=>(q(t.A,v)+q(t.B,v))/2,pc=(a,b)=>+(100*(a/b-1)).toFixed(1)
    return {'control p50':+mean(.5).toFixed(2),'door p50 %':pc(q(t.S,.5),mean(.5)),'noise p50 %':pc(q(t.B,.5),q(t.A,.5)),'control p95':+mean(.95).toFixed(2),'door p95 %':pc(q(t.S,.95),mean(.95)),'noise p95 %':pc(q(t.B,.95),q(t.A,.95)),draws:JSON.stringify(draws)}})
  rows[name+' '+start]=r;await c.close()
}console.table(rows)}finally{await b.close();s.kill()}
