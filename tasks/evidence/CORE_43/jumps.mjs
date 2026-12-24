// Sudden changes in the picture on the walk from Puente Bolognesi to the plaza, and what switched at that moment.
//   node tasks/evidence/CORE_43/jumps.mjs DIST OUT [rain] [webgl] [low] [from=METRES] [to=METRES] [step=0.5]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,out,...f]=process.argv.slice(2),num=(k,d)=>+(f.find(a=>a.startsWith(k+'='))?.split('=')[1]??d),port=9200+Math.floor(Math.random()*600);mkdirSync(out,{recursive:true})
const server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
const way=[[-476,54.8,-11.8],[-374,53.1,-5.6],[-280,53.6,-.6],[-180,53.6,-.6],[-60,50,0],[-46,44,0],[0,20,0]]
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('PAGE',e.message))
if(f.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=${f.includes('low')?'low':'high'}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(2500)
const r=await p.evaluate(async([way,from,to,step])=>{const g=__game,cv=g.renderer.domElement,W=960,H=540,S=30,w=W/S,h=H/S,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true}),small=document.createElement('canvas');small.width=w*3;small.height=h*3;const y=small.getContext('2d',{willReadFrequently:true})
 g.scene.traverse(o=>{if(o.isSkinnedMesh||/Residentes|Palomas|pigeon/i.test(o.name))o.layers.mask=0});const real=g.lighting.render;g.lighting.render=()=>{}
 const legs=way.slice(1).map((b,i)=>[way[i],b,Math.hypot(b[0]-way[i][0],b[1]-way[i][1])]),all=legs.reduce((s,l)=>s+l[2],0)
 const at=d=>{for(const [a,b,l] of legs){if(d<=l){const t=d/l;return [0,1,2].map(k=>a[k]+(b[k]-a[k])*t)}d-=l}return way.at(-1)}
 const state=()=>{const m=new Map();g.scene.traverse(o=>{let v=true;for(let q=o;q;q=q.parent)v&&=q.visible;if(o.isMesh||o.isLight)m.set(o,[v,o.geometry?.instanceCount,o.geometry?.drawRange?.count,o.isLight?o.intensity.toFixed(1):''].join('/'))});return m}
 const name=o=>{let n=o.name,q=o;while(!n&&q.parent){q=q.parent;n=q.name}return n||o.type}
 const q=[],hits=[],shots=[],states=[]
 for(let d=from;d<Math.min(all,to);d+=step){const a=at(d),t=at(Math.min(all,d+25)),X=t[0]-a[0]||.01,Z=t[1]-a[1],l=Math.hypot(X,Z)||1
  window.__frame=k=>{Object.assign(g.walk.feet,{x:a[0],y:a[2],z:a[1]});k.position.set(a[0],a[2]+2.1,a[1]);k.lookAt(a[0]+X/l*40,t[2]+4,a[1]+Z/l*40);k.updateMatrixWorld();return true}
  await new Promise(requestAnimationFrame);real(true);x.drawImage(cv,0,0,W,H);y.drawImage(c,0,0,w*3,h*3);const D=y.getImageData(0,0,w*3,h*3).data,m=new Float32Array(w*h*3)
  for(let j=0;j<h*3;j++)for(let i=0;i<w*3;i++)for(let k=0;k<3;k++)m[3*((j/3|0)*w+(i/3|0))+k]+=D[4*(j*w*3+i)+k]/9
  q.push(m);states.push(state());const keep=document.createElement('canvas');keep.width=W;keep.height=H;keep.getContext('2d').drawImage(c,0,0);shots.push(keep);for(const l of [q,states,shots])if(l.length>5)l.shift();if(q.length<5)continue
  let total=0,big=[0,0];for(let t=0;t<w*h;t++){const e=(a,b)=>Math.max(...[0,1,2].map(k=>Math.abs(q[a][3*t+k]-q[b][3*t+k]))),jump=e(1,2)-1.6*Math.max(e(0,1),e(2,3),e(3,4));if(jump>5){total+=jump;if(jump>big[0])big=[jump,t]}}
  if(total>15){const what=[];for(const [o,s] of states[2])if(states[1].get(o)!==s)what.push(name(o)+' '+(states[1].get(o)??'new')+'>'+s);hits.push({d:d-2*step,at:at(d-2*step).map(v=>Math.round(v)),total,spot:[big[1]%w*S,(big[1]/w|0)*S],what,a:shots[1],b:shots[2]})}}
 hits.sort((a,b)=>b.total-a.total)
 return {all,rows:hits.map(k=>`${k.d.toFixed(1)} m\t${k.at}\tsize ${k.total.toFixed(0)}\ttile ${k.spot}\t${k.what.slice(0,6).join('; ')}`),pics:hits.slice(0,8).map(k=>[k.a.toDataURL('image/jpeg',.88),k.b.toDataURL('image/jpeg',.88)])}},[way,num('from',0),num('to',9999),num('step',.5)])
console.log('length',r.all.toFixed(0),'jumps',r.rows.length+'\n'+r.rows.slice(0,24).join('\n'));r.pics.forEach((q,n)=>q.forEach((u,i)=>writeFileSync(`${out}/${String(n+1).padStart(2,0)}-${i?'b-after':'a-before'}.jpg`,Buffer.from(u.split(',')[1],'base64'))))
}finally{await b.close();server.kill()}
