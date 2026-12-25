// The same views in the base build and the cleaned build. The base twice shows the noise.
//   node same.mjs BASE NEW OUT [night] [webgl]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [old,now,dir,...flags]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600),servers=[old,now].map((d,i)=>spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',d,'qa-output/MOD_20/r',String(port+i)]));await Promise.all(servers.map(s=>new Promise(r=>s.stdout.once('data',r))))
const all={cathedral:[20,-20,0,-60,2],front:[0,-38,4,-60,3],sanfrancisco:[69,-425,69,-453,2.6],convent:[-54,-299,-90,-322,2],north:[67.7,-215,67.3,-280,2.2],cross:[-57.5,-330,-57.2,-400,2.2]}
const V=flags.includes('night')?{cathedral:all.cathedral,front:all.front}:all,tag=(flags.join('-')||'day')
const out=dir+'/'+tag;mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
async function shoot(k,name){const p=await b.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.log('LOG',k,m.text().slice(0,200)));if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.goto(`http://127.0.0.1:${port+k}/?play&quality=high&sectors=off`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});if(flags.includes('night'))await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(9000)
 const r=await p.evaluate(async V=>{const g=window.__game,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=960;c.height=540;const x=c.getContext('2d',{willReadFrequently:true}),out={},R=g.renderer.info.render
  g.scene.traverse(o=>{if(o.isSkinnedMesh||/Residente|Palomas|pigeon|Caminante|Visitante/i.test(o.name))o.traverse(m=>{m.layers.mask=0})})
  const real=g.lighting.render;g.lighting.render=()=>{};const nf=g.renderer._nodes.nodeFrame;nf.update=function(){this.frameId++;this.time=50;this.deltaTime=0}
  for(const [n,v] of Object.entries(V)){for(const d of [.03,.015,0,0,0]){window.__frame=q=>{Object.assign(g.walk.feet,{x:v[0],z:v[1]});q.position.set(v[0]+d,v[4],v[1]);q.lookAt(v[2],v[4]+1.4,v[3]);q.updateMatrixWorld();return true};await new Promise(requestAnimationFrame);real(true)}x.drawImage(cv,0,0);const D=x.getImageData(0,0,960,540).data;let lit=0;for(let i=0;i<D.length;i+=4)if(D[i]+D[i+1]+D[i+2]>60)lit++;if(lit<50000)throw Error('blank '+n+' '+lit);out[n]={u:c.toDataURL('image/png'),t:R.triangles,c:R.drawCalls}}
  const names={};g.scene.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh){let y=true;for(let q=o;q;q=q.parent)y&&=q.visible;const h=o.geometry,k=o.name+'|'+(h.index?.count??h.attributes.position?.count)+'|'+(o.count??1)+'|'+y;names[k]=(names[k]??0)+1}})
  return {out,names,backend:cv.dataset.backend,reflections:cv.dataset.reflections}},V)
 console.log(name,r.backend,r.reflections,'meshes',Object.values(r.names).reduce((a,c)=>a+c,0));await p.close();return r}
try{const a=await shoot(0,'base'),c=await shoot(1,'new'),a2=await shoot(0,'base again')
const w=await b.newPage(),d=(p,q)=>w.evaluate(async([p,q])=>{const px=async u=>{const i=new Image();i.src=u;await i.decode();const c=new OffscreenCanvas(960,540),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,960,540).data};[p,q]=[await px(p),await px(q)];let n=0,most=0,s=0;for(let i=0;i<p.length;i+=4){const e=Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]));s+=e;if(e>6)n++;if(e>most)most=e}return (100*n/(p.length/4)).toFixed(3)+'% mean '+(s*4/p.length).toFixed(3)+' most '+most},[p,q])
for(const n of Object.keys(V)){const [A,C,A2]=[a,c,a2].map(r=>r.out[n]);console.log(tag,n.padEnd(13),'base-new',await d(A.u,C.u),'| base-base',await d(A.u,A2.u),'| triangles',A.t,C.t,A2.t,'draws',A.c,C.c,A2.c)
 writeFileSync(`${out}/${n}-base.png`,Buffer.from(A.u.split(',')[1],'base64'));writeFileSync(`${out}/${n}-new.png`,Buffer.from(C.u.split(',')[1],'base64'))}
const keys=[...new Set([...Object.keys(a.names),...Object.keys(c.names)])].filter(k=>a.names[k]!==c.names[k]);console.log('mesh differences',keys.length);for(const k of keys.slice(0,60))console.log('  ',k,a.names[k]??0,c.names[k]??0)
}finally{await b.close();servers.forEach(s=>s.kill())}
