// The same views in the old and the new build. The old one twice shows the noise.
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [old,now,...flags]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600),servers=[old,now].map((d,i)=>spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',d,'qa-output/CORE_35/r',String(port+i)]));await Promise.all(servers.map(s=>new Promise(r=>s.stdout.once('data',r))))
const V={plaza:[20,-20,0,-60,2],arcade:[50,-10,58,-20,2],cathedral:[0,-38,4,-60,3],fountain:[8,8,0,0,2],mercaderes:[150,-65,186,-70,2],jerusalen:[186.5,-120,188,-150,2],ugarte:[140,-307,120,-312,2.5],sanfrancisco:[66,-300,66,-330,2],park:[40,-450,20,-470,2],catalina:[-64,-300,-66,-330,2],garden:[14,14,20,22,1.6]}
const out='qa-output/CORE_35/'+(flags.join('-')||'day');mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
async function shoot(k){const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.log('LOG',m.text().slice(0,200)));if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.goto(`http://127.0.0.1:${port+k}/?play&quality=high`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});if(flags.includes('night'))await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(6000)
 const r=await p.evaluate(async V=>{const g=window.__game,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=960;c.height=540;const x=c.getContext('2d',{willReadFrequently:true}),out={};const moving=[];for(const o of g.scene.children)if(/Residentes|pigeons|Resident|Caminante/.test(o.name))o.traverse(m=>{moving.push([m,m.layers.mask]);m.layers.mask=0})
  const real=g.lighting.render;g.lighting.render=()=>{}
  const go=async v=>{for(const d of [.03,.015,0,0]){window.__frame=q=>{q.position.set(v[0]+d,v[4],v[1]);q.lookAt(v[2],v[4]+.6,v[3]);q.updateMatrixWorld();return true};await new Promise(requestAnimationFrame);real(true)}x.drawImage(cv,0,0)}
  for(const [n,v] of Object.entries(V)){await go(v);out[n]=c.toDataURL('image/png')}
  // One picture with everybody in it.
  for(const [m,k] of moving)m.layers.mask=k;const first=g.residents.people?.find?.(p=>Math.hypot(p.x,p.z)<40)??{x:15,z:-25};await go([first.x+1.6,first.z+1.6,first.x,first.z,1.5]);return {out,face:cv.toDataURL('image/jpeg',.9)}},V)
 writeFileSync(`${out}/people-${k}.jpg`,Buffer.from(r.face.split(',')[1],'base64'));await p.close();return r.out}
try{const [a,c]=await Promise.all([shoot(0),shoot(1)]),a2=await shoot(0)
const w=await b.newPage(),d=(p,q)=>w.evaluate(async([p,q])=>{const px=async u=>{const i=new Image();i.src=u;await i.decode();const c=new OffscreenCanvas(960,540),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,960,540).data};[p,q]=[await px(p),await px(q)];let n=0,most=0;for(let i=0;i<p.length;i+=4){const e=Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]));if(e>6)n++;if(e>most)most=e}return (100*n/(p.length/4)).toFixed(3)+'%/'+most},[p,q])
for(const n of Object.keys(V))console.log(flags.join(' ')||'day',n.padEnd(13),'old-new',await d(a[n],c[n]),'  old-old',await d(a[n],a2[n]))}finally{await b.close();servers.forEach(s=>s.kill())}
