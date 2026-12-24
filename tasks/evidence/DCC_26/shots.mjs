// The same views in one build. Run it for the build before and the one after.
//   node tasks/evidence/DCC_26/shots.mjs DIST OUT [QUERY] [webgl] [night] [rain] [only=NAME]
// Needs a build of tasks/evidence/CORE_25/phone.mjs.
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,out,...flags]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600),query=flags.find(f=>f.startsWith('&'))??'',only=flags.find(f=>f.startsWith('only='))?.slice(5)
mkdirSync(out,{recursive:true})
const server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
const {createServer}=await import('vite'),vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {houses}=await vite.ssrLoadModule('/src/jerusalen/build.ts'),V={},seen={}
// Two houses of each type, seen a little from the side as the photographs are.
for(const h of houses){const s=h.style;if(!s||h.wall.width<9)continue;seen[s]=(seen[s]??0)+1;if(seen[s]>2)continue
  const {x,z,nx,nz}=h.wall,tall=h.height>7,out=tall?8:6.4,u=3.2
  V[s+seen[s]]=[x+nx*out+nz*u,z+nz*out-nx*u,x-nz*.6,z+nx*.6,1.9,tall?4.3:2.9]
  const d=h.door,X=x+nz*d,Z=z-nx*d;if(seen[s]===1)V[s+'-door']=[X+nx*3.4+nz*1.2,Z+nz*3.4-nx*1.2,X,Z,1.7,1.8]}
Object.assign(V,{'street-jerusalen':[187,-90,188,-150,1.9,3.6],'street-moral':[174,-184.6,120,-185,1.9,3.6],'street-bolivar':[-176.6,-470,-176.2,-400,1.9,3.6],'far-jerusalen':[189,-172,191,-280,1.8,4]})
// The change between full and simple parts: the same house from just inside 12 m and just outside.
for(const s of ['iron','timber','stucco'])for(const [n,m] of [['near',11.2],['far',13.8]]){const h=houses.find(h=>h.style===s&&h.wall.width>=9),{x,z,nx,nz}=h.wall;V[`change-${s}-${n}`]=[x+nx*m*.55+nz*(h.wall.width/2+m*.8),z+nz*m*.55-nx*(h.wall.width/2+m*.8),x+nz*2,z-nx*2,1.9,3.6]}
await vite.close()
if(only)for(const n of Object.keys(V))if(!n.includes(only))delete V[n]
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const p=await b.newPage({viewport:{width:1120,height:700},reducedMotion:'reduce'})
  p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.log('LOG',m.text().slice(0,600)))
  if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await p.goto(`http://127.0.0.1:${port}/?play&quality=high${query}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000})
  if(flags.includes('night'))await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(1500);if(flags.includes('rain'))await p.getByText('Lluvia',{exact:true}).first().click();await p.waitForTimeout(flags.includes('rain')?12000:5000)
  const r=await p.evaluate(async V=>{const g=window.__game,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=cv.clientWidth;c.height=cv.clientHeight;const x=c.getContext('2d'),out={}
    for(const o of g.scene.children)if(/Residentes|pigeons|Resident|Caminante|Palomas/i.test(o.name))o.traverse(m=>m.layers.mask=0)
    const real=g.lighting.render;g.lighting.render=()=>{}
    for(const [n,v] of Object.entries(V)){for(const d of [.03,.015,0,0]){window.__frame=q=>{q.position.set(v[0]+d,v[4],v[1]);q.lookAt(v[2],v[5],v[3]);q.updateMatrixWorld();return true};await new Promise(requestAnimationFrame);real(true)}x.drawImage(cv,0,0,c.width,c.height);out[n]=c.toDataURL('image/jpeg',.9)}
    return {out,gpu:!!g.renderer.backend.isWebGPUBackend}},V)
  for(const [n,s] of Object.entries(r.out))writeFileSync(`${out}/${n}.jpg`,Buffer.from(s.split(',')[1],'base64'))
  console.log(r.gpu?'WebGPU':'WebGL 2',Object.keys(r.out).length,'views')
}finally{await b.close();server.kill()}
