// The same views with a copy in every house and with shared parts. The baked one twice shows the noise.
//   node tasks/evidence/CORE_40/same.mjs DIST OUT [webgl] [night] [rain] [save] [all]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,out,...flags]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600);mkdirSync(out,{recursive:true})
const server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
// Which houses to look at is asked from the generator, so the views follow the plan.
const {createServer}=await import('vite'),vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const V={};for(const street of flags.includes('all')?['jerusalen','moran','grau','chili','bolivar']:['jerusalen']){const {houses}=await vite.ssrLoadModule(`/src/${street}/build.ts`),n={}
 for(const h of houses){const s=h.style??'first';n[s]=(n[s]??0)+1;if(n[s]>(flags.includes('all')?1:2))continue
  const {x,z,nx,nz}=h.wall,u=h.door,X=x+nz*u,Z=z-nx*u
  V[`${street} ${s} ${n[s]} door`]=[X+nx*4.2+nz,Z+nz*4.2-nx,X,Z,1.7,1.9];if(h.height>7)V[`${street} ${s} ${n[s]} above`]=[x+nx*6+nz*3,z+nz*6-nx*3,x,z,1.9,5.6]}}
Object.assign(V,{'long north':[187,-90,188,-150,1.8,3.5],'long south':[188,-160,186.5,-90,1.8,3.5],'moral':[176,-184.5,120,-185,1.8,3.5],'ugarte':[178,-307,120,-309,1.8,3.5],'norte':[190,-200,191,-280,1.8,3.5]},
// From 70 to 130 m the small parts are left out.
flags.includes('all')?{'far norte':[189,-172,191,-280,1.8,4],'far moral west':[-60,-185.5,-176,-187.5,1.8,4],'far bolivar':[-176.6,-490,-176.2,-380,1.8,4],'far bolognesi':[-60,51,-200,53.6,1.8,4]}:{})
await vite.close()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']}),W=960,H=540
async function shoot(q){const p=await b.newPage({viewport:{width:W,height:H},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.log('LOG',m.text().slice(0,400)));if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.goto(`http://127.0.0.1:${port}/?play&quality=high${q}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});if(flags.includes('night'))await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(1500);if(flags.includes('rain'))await p.getByText('Lluvia',{exact:true}).first().click();await p.waitForTimeout(5000)
 const r=await p.evaluate(async V=>{const g=window.__game,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=cv.clientWidth;c.height=cv.clientHeight;const x=c.getContext('2d',{willReadFrequently:true}),out={}
  for(const o of g.scene.children)if(/Residentes|pigeons|Resident|Caminante|Palomas|Lluvia|rain/i.test(o.name))o.traverse(m=>m.layers.mask=0)
  const real=g.lighting.render;g.lighting.render=()=>{}
  for(const [n,v] of Object.entries(V)){for(const d of [.03,.015,0,0]){window.__frame=q=>{q.position.set(v[0]+d,v[4],v[1]);q.lookAt(v[2],v[5],v[3]);q.updateMatrixWorld();return true};await new Promise(requestAnimationFrame);real(true)}x.drawImage(cv,0,0,c.width,c.height);out[n]=c.toDataURL('image/png')}
  return {out,gpu:!!g.renderer.backend.isWebGPUBackend}},V);await p.close();console.log(q||'shared',r.gpu?'WebGPU':'WebGL 2');return r.out}
try{const old=await shoot('&parts=baked'),now=await shoot(''),again=await shoot('&parts=baked'),w=await b.newPage()
 const diff=(p,q)=>w.evaluate(async([p,q])=>{const px=async u=>{const i=new Image();i.src=u;await i.decode();const c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height).data};[p,q]=[await px(p),await px(q)];let n=0,most=0;for(let i=0;i<p.length;i+=4){const e=Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]));if(e>12)n++;if(e>most)most=e}return [100*n/(p.length/4),most]},[p,q])
 let worse=0;for(const n of Object.keys(V)){const a=await diff(old[n],now[n]),z=await diff(old[n],again[n]);if(a[0]>z[0]*2+.05)worse++;console.log(a[0]>z[0]*2+.05?'! ':'  ',n.padEnd(30),'shared',a[0].toFixed(3)+'% / '+a[1],'  noise',z[0].toFixed(3)+'% / '+z[1])
  if(flags.includes('save'))for(const [k,s] of [['old',old],['new',now]])writeFileSync(`${out}/${n.replaceAll(' ','-')}-${k}.png`,Buffer.from(s[n].split(',')[1],'base64'))}
 console.log(Object.keys(V).length,'views,',worse,'differ by more than twice the noise plus 0.05 %')
}finally{await b.close();server.kill()}
