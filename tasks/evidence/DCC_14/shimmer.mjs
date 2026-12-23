// Share of balcony pixels that jump and come back while the camera slides 1 cm a frame. Old and new in one run.
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process'
const [dist,gl]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/DCC_14/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const V={'8 m':[116,-187.5,122.5,-192.3,5.5],'16 m':[108,-186,122.5,-192.3,5.5],'30 m':[93,-185,122.5,-192.3,5.5]}
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{for(const old of [true,false]){const p=await b.newPage({viewport:{width:1280,height:720}});if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=high${old?'&balcony=old':''}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(5000)
console.log(old?'old':'new',JSON.stringify(await p.evaluate(async V=>{const g=window.__game,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d',{willReadFrequently:true}),real=g.lighting.render,out={}
 for(const o of g.scene.children)if(/Residentes|pigeons|Resident|Caminante/.test(o.name))o.traverse(m=>m.layers.mask=0)
 g.lighting.render=()=>{}
 for(const [n,v] of Object.entries(V)){const F=[];let C;for(let i=0;i<26;i++){window.__frame=q=>{C=q;q.position.set(v[0]+i*.01,2,v[1]);q.lookAt(v[2]+i*.01,v[4],v[3]);q.updateMatrixWorld();return true};await new Promise(requestAnimationFrame);real(true);x.drawImage(cv,0,0,1280,720);if(i>1)F.push(x.getImageData(0,0,1280,720).data)}
  // The balcony on screen.
  const P=C.position.clone(),pr=(X,Y,Z)=>{P.set(X,Y,Z).project(C);return [(P.x+1)*640,(1-P.y)*360]},q=[];for(const X of [117.6,128.6])for(const Y of [4,8.2])q.push(pr(X,Y,-192.2));const x0=Math.max(0,Math.min(...q.map(a=>a[0]))|0),x1=Math.min(1279,Math.max(...q.map(a=>a[0]))|0),y0=Math.max(0,Math.min(...q.map(a=>a[1]))|0),y1=Math.min(719,Math.max(...q.map(a=>a[1]))|0)
  let bad=0,all=0;for(let i=1;i<F.length-1;i++)for(let y=y0;y<y1;y++)for(let X=x0;X<x1;X++){const k=(y*1280+X)*4+1,a=F[i][k]-F[i-1][k],c=F[i+1][k]-F[i][k];all++;if(a*c<0&&Math.min(Math.abs(a),Math.abs(c))>14)bad++}
  out[n]=(100*bad/all).toFixed(3)+' %'}
 return out},V)));await p.close()}}finally{await b.close();server.kill()}
