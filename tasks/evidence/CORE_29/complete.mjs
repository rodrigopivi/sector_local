// After walking into Mercaderes with gradual drawing, is everything there? Compares the picture at rest with one
// drawn anew in full, shadows included.   node complete.mjs DIST
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const port=9100+Math.floor(Math.random()*90),s=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',process.argv[2],'qa-output/CORE_29/reports',String(port)]);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{await Promise.all(['','&gl'].map(async gl=>{
  const c=await b.newContext({...devices['iPhone 14 landscape'],deviceScaleFactor:1}),p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',e.message))
  await p.goto(`http://127.0.0.1:${port}/?play&quality=low&t=play${gl}`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:80000,polling:50});await p.waitForTimeout(5000)
  console.log(gl||'WebGPU',await p.evaluate(async()=>{
    const g=window.__game,r=g.renderer,spots=[[20,2,-50,40,-52],[56,2,-54,80,-57],[100,2,-60,120,-62],[100,2,-60,80,-57]],out=[]
    const k=document.createElement('canvas');k.width=844;k.height=390;const x=k.getContext('2d',{willReadFrequently:true})
    let spot=spots[0],phase=0;const hold=cam=>{cam.position.set(spot[0]+(phase?0:Math.sin(performance.now()/200)*.02),spot[1],spot[2]);cam.lookAt(spot[3],1.6,spot[4]);cam.updateMatrixWorld();return !phase}
    Object.defineProperty(window,'__frame',{get:()=>hold,set(){}})
    let count=0,draws=0;const D=r.backend.draw;r.backend.draw=function(...a){count++;return D.apply(this,a)}
    const once=()=>new Promise(q=>{count=0;window.__after=()=>{window.__after=null;x.drawImage(r.domElement,0,0,844,390);q([x.getImageData(0,0,844,390).data,count])}})
    for(spot of spots){phase=0;await new Promise(q=>setTimeout(q,2500));phase=1;await new Promise(q=>setTimeout(q,700))
      // The world stands still: no time passes for people, cars or leaves.
     const [a]=await once();const [a2]=await once();const real=g.lighting.render;g.lighting.render=()=>real(true);const [z]=await once();g.lighting.render=real
      const diff=(p,q)=>{let n=0;for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1])+Math.abs(p[i+2]-q[i+2])>36)n++;return +(100*n/(p.length/4)).toFixed(2)}
      // The test must notice an absent bench: hide one visible object and look again.
      const seen=[];g.scene.traverseVisible(o=>{if(o.isMesh&&o.castShadow&&/Furniture|Broadleaf|Postes|Jardineras/.test(o.name))seen.push(o)});for(const o of seen)o.visible=false;g.lighting.render=()=>real(true);const [gone]=await once();g.lighting.render=real;for(const o of seen)o.visible=true;await once()
      let light=0;for(let i=0;i<z.length;i+=4)light+=z[i];out.push(`${g.renderer.backend.isWebGPUBackend?'GPU':'GL'} brightness ${Math.round(light/z.length*4)}, without ${seen.length} street objects ${diff(gone,z)} %, ${spot[0]},${spot[2]}: against full ${diff(a2,z)} %, two ordinary frames ${diff(a,a2)} %`)}
    return out.join(' | ')}));await p.screenshot({path:`qa-output/CORE_29/complete${gl?'-gl':''}.png`});await c.close()}))
}finally{await b.close();s.kill()}
