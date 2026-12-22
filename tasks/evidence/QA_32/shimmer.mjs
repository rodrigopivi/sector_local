// Slides the camera sideways by 2 mm a frame and measures how much pixels of the doorway flicker: the share whose
// brightness jumps up and down again by more than 12 of 255 between three neighbouring frames.
//   node shimmer.mjs DIST PICTURES
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,out]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const port=9100+Math.floor(Math.random()*90),s=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/QA_32/reports',String(port)]);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{const c=await b.newContext({viewport:{width:960,height:600}}),p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',e.message))
  await p.goto(`http://127.0.0.1:${port}/?play&portal=study&portalAudit&quality=high&t=play`);await p.waitForFunction(()=>window.__game?.walk.feet&&document.body.dataset.portal==='near'&&window.__game.residents.ready,null,{timeout:80000,polling:50});await p.waitForTimeout(3000)
  const r=await p.evaluate(async()=>{const g=window.__game,e=g.renderer.domElement,k=document.createElement('canvas');k.width=960;k.height=600;const x=k.getContext('2d',{willReadFrequently:true}),res={},shots={}
    g.walk.character.visible=false;let at=[66.9,4.26,-451.1],step=0
    const hold=cam=>{cam.position.set(at[0]+step*.002,at[1],at[2]);cam.lookAt(69+step*.002,4.9,-453.65);cam.updateMatrixWorld();window.__portal.update();return true};Object.defineProperty(window,'__frame',{get:()=>hold,set(){}})
    for(const [n,q] of Object.entries({threshold:[66.9,4.26,-451.1],forecourt:[69,3.85,-443],street:[69,3.12,-425]}))for(const on of [false,true]){at=q;step=0;await window.__portal.switchTo(on);await new Promise(z=>setTimeout(z,900))
      const f=[],h=Math.min(560,2.25*2*600/2/Math.tan(65*Math.PI/360)/(q[2]+453.65)),w=h*.8
      await new Promise(done=>{window.__after=()=>{x.drawImage(e,0,0,960,600);if(!f.length)shots[n+(on?'-blender':'-current')]=k.toDataURL('image/jpeg',.9);const d=x.getImageData(480-w/2,300-h/2,w,h).data,l=new Uint8Array(d.length/4);for(let i=0;i<l.length;i++)l[i]=.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2];f.push(l);step++;if(f.length===40){window.__after=null;done()}}})
      let hit=0,all=0;for(let i=1;i<39;i++)for(let j=0;j<f[0].length;j++){const a=f[i][j]-f[i-1][j],z=f[i][j]-f[i+1][j];all++;if(a>12&&z>12||a<-12&&z<-12)hit++}
      res[n]={...res[n],[on?'blender %':'current %']:+(100*hit/all).toFixed(3),level:document.body.dataset.portal}}
    return {res,shots}})
  console.table(r.res);for(const [n,u] of Object.entries(r.shots))writeFileSync(`${out}/${n}.jpg`,Buffer.from(u.split(',')[1],'base64'))
}finally{await b.close();s.kill()}
