// How much of the picture changes when the Cathedral changes its capitals or its small blocks, by distance from the front.
//   node tasks/evidence/CORE_43/cathedral.mjs DIST OUT [webgl] [low]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,out,...f]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600);mkdirSync(out,{recursive:true})
const server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
const V={jerusalen:[187,-110,187.6,-160],moral:[150,-184.8,100,-185],bolivar:[-176.5,-470,-176.2,-400],ugarte:[-180,-310.8,-240,-311],agustin:[-120,-186,-170,-187.4],zela:[-120,-288.6,-60,-288.4],north:[-57.5,-450,-57.2,-400],cruz:[-243,-90,-243,-150]}
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('PAGE',e.message))
if(f.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&sectors=off&quality=${f.includes('low')?'low':'high'}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(4000)
const r=await p.evaluate(async V=>{const g=__game,F={},cv=g.renderer.domElement,c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d',{willReadFrequently:true}),R=g.renderer.info.render;F.slack=0
 g.scene.traverse(o=>{if(o.isSkinnedMesh||/Residentes|Palomas|pigeon/i.test(o.name))o.layers.mask=0});const real=g.lighting.render;g.lighting.render=()=>{}
 const shoot=async(v,near,from)=>{F.near=near;F.from=from;for(const d of [.01,0,0]){window.__frame=q=>{Object.assign(g.walk.feet,{x:v[0],z:v[1]});q.position.set(v[0]+d,2.1,v[1]);q.lookAt(v[2],3.4,v[3]);q.updateMatrixWorld();return true};await new Promise(requestAnimationFrame);real(true)}
  const t=R.triangles;x.drawImage(cv,0,0,1280,720);return {t,d:x.getImageData(0,0,1280,720).data,u:c.toDataURL('image/jpeg',.9)}}
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.d.length;i+=4)if(Math.max(Math.abs(a.d[i]-b.d[i]),Math.abs(a.d[i+1]-b.d[i+1]),Math.abs(a.d[i+2]-b.d[i+2]))>16)n++;return n/9216}
 const rows={},pics={},O=n=>g.scene.getObjectByName(n);let mode=0;const real2=real
 // The front is at z -72. Straight view and one along it.
 for(const [n,reach,pair] of [['capital',55,m=>{O('capital').visible=!m;O('capital-far').visible=!!m}],['dentil',110,m=>{O('dentil').visible=!m}]])for(const d of [40,55,70,90,110])for(const side of [0,24]){const a=[];
  for(const m of [0,0,1]){for(const e of [.01,0,0]){window.__frame=q=>{Object.assign(g.walk.feet,{x:6+side,z:-72+d});q.position.set(6+side+e,2.1,-72+d);q.lookAt(6,9,-72);q.updateMatrixWorld();pair(m);return true};await new Promise(requestAnimationFrame);pair(m);real(true)}x.drawImage(cv,0,0,1280,720);a.push({t:R.triangles,d:x.getImageData(0,0,1280,720).data,u:c.toDataURL('image/jpeg',.9)})}
  rows[n+d+'/'+side]={same:diff(a[0],a[1]),change:diff(a[1],a[2]),tfull:a[1].t,tsimple:a[2].t};if(d===55&&!side)pics[n]=[a[2].u,a[1].u]}
 return {rows,pics}},V)
const K=Object.keys(Object.values(r.rows)[0]);console.log(['view',...K].join('\t'));for(const [n,o] of Object.entries(r.rows))console.log([n,...K.map(k=>k.startsWith('t')?(o[k]/1e6).toFixed(2):o[k].toFixed(2))].join('\t'))
for(const [n,q] of Object.entries(r.pics))q.forEach((u,i)=>writeFileSync(`${out}/${n}-${i?'full':'simple'}.jpg`,Buffer.from(u.split(',')[1],'base64')))
}finally{await b.close();server.kill()}
