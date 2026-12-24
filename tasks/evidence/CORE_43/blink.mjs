// Blinking while walking slowly along Bolognesi: mean brightness of 8 px tiles that goes up and down again between steps of 3 cm.
//   node tasks/evidence/CORE_43/blink.mjs DIST OUT [webgl] [low] [dpr=1] [x=-120] ['&more=query']
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,out,...f]=process.argv.slice(2),num=(k,d)=>+(f.find(a=>a.startsWith(k+'='))?.split('=')[1]??d),port=9200+Math.floor(Math.random()*600);mkdirSync(out,{recursive:true})
const server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await (await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:num('dpr',1),reducedMotion:'reduce'})).newPage();p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.log('LOG',m.text().slice(0,300)))
if(f.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&sectors=off&quality=${f.includes('low')?'low':'high'}${f.find(a=>a.startsWith('&'))??''}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(2500)
const r=await p.evaluate(async x0=>{const g=__game,cv=g.renderer.domElement,W=1280,H=720,S=8,w=W/S,h=H/S,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true})
 g.scene.traverse(o=>{if(o.isSkinnedMesh||/Residentes|Palomas|pigeon/i.test(o.name))o.layers.mask=0});const real=g.lighting.render;g.lighting.render=()=>{}
 const parts=[],lights=[];g.scene.traverse(o=>{if(/ parts$/.test(o.name))parts.push(o);if(o.isLight&&o.castShadow)lights.push(o)})
 // Only the houses ahead, from about 12 m on. Bars beside the camera move by many pixels and are not a fault.
 const ahead=heat=>{let sum=0,tiles=0;heat.forEach((v,t)=>{const X=t%w*S,Y=(t/w|0)*S;if(v>20&&X>=460&&X<900&&Y>=200&&Y<460){sum+=v;tiles++}});return {sum,tiles}}
 const run=async()=>{const q=[],heat=new Float32Array(w*h);let first
  for(let i=0;i<40;i++){window.__frame=k=>{const X=x0+i*.03;Object.assign(g.walk.feet,{x:X,z:54});k.position.set(X,2.1,54);k.lookAt(X+50,3.4,52);k.updateMatrixWorld();return true}
   await new Promise(requestAnimationFrame);real(true);x.drawImage(cv,0,0,W,H);const D=x.getImageData(0,0,W,H).data,m=new Float32Array(w*h);for(let Y=0;Y<H;Y++)for(let X=0;X<W;X++){const a=4*(Y*W+X);m[(Y/S|0)*w+(X/S|0)]+=(.3*D[a]+.6*D[a+1]+.1*D[a+2])/64}
   first??=c.toDataURL('image/jpeg',.92);q.push(m);if(q.length>3)q.shift();if(q.length<3)continue
   for(let t=0;t<w*h;t++){const u=q[1][t]-q[0][t],v=q[1][t]-q[2][t];if(u*v>0)heat[t]+=Math.min(Math.abs(u),Math.abs(v))}}
  const I=new ImageData(W,H);for(let Y=0;Y<H;Y++)for(let X=0;X<W;X++){const a=4*(Y*W+X),v=Math.min(255,heat[(Y/S|0)*w+(X/S|0)]*2);I.data[a]=v;I.data[a+1]=v*.4;I.data[a+3]=255}x.putImageData(I,0,0)
  return {...ahead(heat),pics:[first,c.toDataURL('image/jpeg',.9)]}}
 const res={};res.all=await run();for(const o of parts)o.layers.mask=0;res['no house parts']=await run();for(const o of parts)o.layers.mask=1;for(const l of lights)l.castShadow=false;res['no shadows']=await run();for(const l of lights)l.castShadow=true
 return {res,size:[cv.width,cv.height]}},num('x',-120))
console.log('canvas',r.size.join('x'));for(const [n,k] of Object.entries(r.res)){console.log(n.padEnd(16),'blinking',k.sum.toFixed(0),'tiles',k.tiles);k.pics.forEach((u,i)=>writeFileSync(`${out}/${n.replaceAll(' ','-')}-${i?'blink':'view'}.jpg`,Buffer.from(u.split(',')[1],'base64')))}
}finally{await b.close();server.kill()}
