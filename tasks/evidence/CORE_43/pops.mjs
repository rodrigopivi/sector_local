// How much of the picture changes when the houses at one distance change their detail, and what each limit costs.
//   node tasks/evidence/CORE_43/pops.mjs DIST OUT [webgl] [low]
// The build must read far from window.__far (see README). For a limit N the ring N to N+8 m, about one house on each side, is drawn both ways from the same spot.
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,out,...f]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600);mkdirSync(out,{recursive:true})
const server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
const V={jerusalen:[187,-110,187.6,-160],moral:[150,-184.8,100,-185],bolivar:[-176.5,-470,-176.2,-400],ugarte:[-180,-310.8,-240,-311],agustin:[-120,-186,-170,-187.4],zela:[-120,-288.6,-60,-288.4],north:[-57.5,-450,-57.2,-400],cruz:[-243,-90,-243,-150]}
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('PAGE',e.message))
if(f.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&sectors=off&quality=${f.includes('low')?'low':'high'}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(4000)
const r=await p.evaluate(async V=>{const g=__game,F=window.__far,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d',{willReadFrequently:true}),R=g.renderer.info.render;F.slack=0
 g.scene.traverse(o=>{if(o.isSkinnedMesh||/Residentes|Palomas|pigeon/i.test(o.name))o.layers.mask=0});const real=g.lighting.render;g.lighting.render=()=>{}
 const shoot=async(v,near,from)=>{F.near=near;F.from=from;for(const d of [.01,0,0]){window.__frame=q=>{Object.assign(g.walk.feet,{x:v[0],z:v[1]});q.position.set(v[0]+d,2.1,v[1]);q.lookAt(v[2],3.4,v[3]);q.updateMatrixWorld();return true};await new Promise(requestAnimationFrame);real(true)}
  const t=R.triangles;x.drawImage(cv,0,0,1280,720);return {t,d:x.getImageData(0,0,1280,720).data,u:c.toDataURL('image/jpeg',.9)}}
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.d.length;i+=4)if(Math.max(Math.abs(a.d[i]-b.d[i]),Math.abs(a.d[i+1]-b.d[i+1]),Math.abs(a.d[i+2]-b.d[i+2]))>16)n++;return n/9216}
 const rows={},pics={};for(const [n,v] of Object.entries(V)){await shoot(v,12,50);await shoot(v,12,50);const o=rows[n]={}
  const a0=await shoot(v,12,50);o.same=diff(a0,await shoot(v,12,50));o.tri12=a0.t
  for(const N of [12,16,20,25,30,40]){const a=await shoot(v,N,50),b=await shoot(v,Math.min(N+8,50),50);o['near'+N]=diff(a,b);o['tri'+N]=a.t;if(N===12||N===25)pics[n+'-'+N]=[a.u,b.u]}
  for(const N of [50,65,80,100]){const a=await shoot(v,12,N),b=await shoot(v,12,N+8);o['from'+N]=diff(a,b);o['tfrom'+N]=a.t}}
 return {rows,pics}},V)
const K=Object.keys(Object.values(r.rows)[0]);console.log(['view',...K].join('\t'));for(const [n,o] of Object.entries(r.rows))console.log([n,...K.map(k=>k.startsWith('t')?(o[k]/1e6).toFixed(2):o[k].toFixed(2))].join('\t'))
for(const [n,q] of Object.entries(r.pics))q.forEach((u,i)=>writeFileSync(`${out}/${n}-${i?'full':'simple'}.jpg`,Buffer.from(u.split(',')[1],'base64')))
}finally{await b.close();server.kill()}
