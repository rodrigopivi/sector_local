// Close views of crowd residents in the game. Run from the project root on a
// build with test hooks (tasks/evidence/CORE_25/phone.mjs build DIST):
//   node tasks/evidence/ART_30/review.mjs DIST OUT [webgl] [touch] [night] [rain] [jerusalen] [strip]   (rain needs night)
//   [only=walker,tee]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,out,...fl]=process.argv.slice(2),gl=fl.includes('webgl'),only=fl.find(f=>f.startsWith('only='))?.slice(5).split(',')
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
 const p=await b.newPage(fl.includes('touch')?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1280,height:720}})
 const errors=[];p.on('pageerror',e=>errors.push('PAGE '+e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.type()+' '+m.text().slice(0,300))})
 if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.goto(`http://127.0.0.1:${port}/?play&quality=${fl.includes('touch')?'low':'high'}${fl.includes('jerusalen')?'&jerusalen':''}`)
 await p.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:90000})
 if(fl.includes('night'))await p.getByText('Noche',{exact:true}).first().click()
 if(fl.includes('rain')){await p.getByText('Lluvia',{exact:true}).first().click({timeout:90000});await p.waitForTimeout(8000)}
 await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
 await p.waitForTimeout(fl.includes('night')?8000:2500)
 const V=await p.evaluate(()=>{
  const {renderer,residents:R}=__game;let bytes=0;const sizes={};
  for(const m of R.meshes){for(const [n,a] of Object.entries(m.geometry.attributes)){bytes+=a.array.byteLength;sizes[n]=(sizes[n]??0)+a.array.byteLength};bytes+=m.geometry.index.array.byteLength}
  return {backend:renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2',people:R.people.length,residentGeometryBytes:bytes,sizes,triangles:R.meshes.reduce((n,m)=>n+m.geometry.index.count/3,0),
   memory:{geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures},textures:R.meshes[0].material.map(m=>[m.map.image.width,m.map.image.height])}})
 console.log(JSON.stringify(V))
 // name: [index, distance, angle from the front, camera height factor, look height factor]
 const S={walker:[1,.8,-.3,.95,.9],shirt:[0,1,.3,.93,.8],tee:[2,1,-.35,.93,.83],senior:[3,.75,.35,.95,.89],hat:[12,.75,.6,.95,.9],woman:[4,.8,.3,.95,.87],child:[40,.8,.35,1,.87],girl:[41,.9,-.4,1,.85],
  seated:[15,1,.3,.72,.6],seatedF:[14,1.1,.4,.8,.5],seatedSuit:[22,1.1,-.4,.75,.55],lap:[20,1,.2,.85,.35],walk5:[1,4,.3,.9,.55],family:[40,3,.2,1.1,.55],side:[4,2,1.57,.9,.6],back:[12,2,2.7,.9,.6],neck:[1,.9,2.4,1,.85],
  street1:[131,1.1,.35,.95,.82],street2:[134,1.1,-.35,.95,.82],street3:[139,2.6,.3,.9,.55],twinA:[45,1,.35,.93,.85],elder:[69,1,.35,.95,.85]}
 for(const [n,s] of Object.entries(S)){if(only?!only.includes(n):s[0]>=V.people)continue
  await p.evaluate(([i,d,a,h,l])=>{const q=__game.residents.people[i];__frame=c=>{const H=q.look.height,A=q.yaw+a;c.position.set(q.x-Math.sin(A)*d,q.y+H*h,q.z-Math.cos(A)*d);c.lookAt(q.x,q.y+H*l,q.z);c.updateMatrixWorld();__game.residents.update(1e-4,__game.walk.feet,c);return true}},s)
  await p.waitForTimeout(900);await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:90})
  if(fl.includes('strip')&&['walk5','side','tee'].includes(n))for(let k=1;k<4;k++){await p.waitForTimeout(150);await p.screenshot({path:`${out}/${n}-${k}.jpg`,type:'jpeg',quality:85})}
 }
 console.log([...new Set(errors)].join('\n')||'no console errors')
}finally{await b.close();server.kill()}
