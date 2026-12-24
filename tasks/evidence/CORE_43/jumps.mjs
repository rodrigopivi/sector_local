// Sudden changes in the picture while the player walks 46 m along a street, in steps of 20 cm.
//   node tasks/evidence/CORE_43/jumps.mjs DIST OUT [webgl] near,from near,from ...
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,out,...f]=process.argv.slice(2),limits=f.filter(a=>a.includes(',')).map(a=>a.split(',').map(Number)),port=9200+Math.floor(Math.random()*600);mkdirSync(out,{recursive:true})
const server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
const V={ugarte:[-180,-309.5,-240,-309.7],bolivar:[-174.5,-470,-174.2,-400],jerusalen:[188.7,-110,189.3,-160],moral:[150,-183.4,100,-183.6],mercaderes:[90,-63.5,150,-63.5],catalina:[-57,-150,-57,-200],sanfran:[66,-210,66,-260]}
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('PAGE',e.message))
if(f.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&sectors=off&quality=high`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(3000)
const r=await p.evaluate(async([V,limits])=>{const g=__game,F=window.__far??{},cv=g.renderer.domElement,W=1280,H=720,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true})
 g.scene.traverse(o=>{if(o.isSkinnedMesh||/Residentes|Palomas|pigeon/i.test(o.name))o.layers.mask=0});const real=g.lighting.render;g.lighting.render=()=>{}
 // Mean brightness of tiles of 32 px. A tile that jumps between two steps, but was calm before and after, is a sudden change.
 const rows=[],pics={},S=32,w=W/S,h=22,step=.2
 for(const [n,v] of Object.entries(V)){const L=Math.hypot(v[2]-v[0],v[3]-v[1]),u=[(v[2]-v[0])/L,(v[3]-v[1])/L]
  for(const [near,from] of limits){F.near=near;F.from=from;const q=[],hits=[],shots=[]
   for(let i=0;i<Math.min(L,46)/step;i++){const d=i*step
    window.__frame=k=>{const X=v[0]+u[0]*d,Z=v[1]+u[1]*d;Object.assign(g.walk.feet,{x:X,z:Z});k.position.set(X,2.1,Z);k.lookAt(X+u[0]*50,3.4,Z+u[1]*50);k.updateMatrixWorld();return true}
    await new Promise(requestAnimationFrame);real(true);x.drawImage(cv,0,0,W,H);const D=x.getImageData(0,0,W,H).data,m=new Float32Array(w*h*3)
    for(let y=0;y<h*S;y+=2)for(let X=0;X<W;X+=2){const a=4*(y*W+X),b=3*((y/S|0)*w+(X/S|0));m[b]+=D[a];m[b+1]+=D[a+1];m[b+2]+=D[a+2]}
    for(let k=0;k<m.length;k++)m[k]/=S*S/4
    q.push(m);const keep=document.createElement('canvas');keep.width=W;keep.height=H;keep.getContext('2d').drawImage(c,0,0);shots.push(keep);if(shots.length>5)shots.shift();if(q.length>5)q.shift();if(q.length<5)continue
    let total=0,big=[0,0];for(let t=0;t<w*h;t++){const e=(a,b)=>Math.max(...[0,1,2].map(k=>Math.abs(q[a][3*t+k]-q[b][3*t+k])));const jump=e(1,2)-1.5*Math.max(e(0,1),e(2,3),e(3,4));if(jump>4){total+=jump;if(jump>big[0])big=[jump,t]}}
    if(total>12)hits.push({d:d-.6,total,big,a:shots[1],b:shots[2]})}
   hits.sort((a,b)=>b.total-a.total);rows.push([n,near,from,hits.length,hits.reduce((s,k)=>s+k.total,0).toFixed(0),hits.slice(0,4).map(k=>k.d.toFixed(1)+'m:'+k.total.toFixed(0)+'@'+(k.big[1]%w*S)+','+((k.big[1]/w|0)*S)).join(' ')].join('\t'))
   hits.slice(0,2).forEach((k,i)=>{pics[n+'-'+near+'-'+i]=[k.a.toDataURL('image/jpeg',.9),k.b.toDataURL('image/jpeg',.9)]})}}
 return {rows,pics}},[V,limits])
console.log('street\tnear\tfrom\tjumps\tsize\tlargest: place, size, tile\n'+r.rows.join('\n'));for(const [n,q] of Object.entries(r.pics))q.forEach((u,i)=>writeFileSync(`${out}/${n}-${i?'after':'before'}.jpg`,Buffer.from(u.split(',')[1],'base64')))
}finally{await b.close();server.kill()}
