// Streets must look the same after their buffers were released and sent again.
//   node tasks/evidence/CORE_39/same.mjs DIST OUT [webgl] [night] [rain]
//   node tasks/evidence/CORE_39/same.mjs DIST OUT broken|missing [webgl]
// broken: the renderer fails in the middle of a release. missing: the module does not load.
// In both the city must stay whole, without streaming.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const [dist,out,...flags]=process.argv.slice(2),gl=flags.includes('webgl'),bad=flags.find(f=>f==='broken'||f==='missing')
// Eye, target and ground. Every part of the city that CORE_39 added, and two of GEO_09.
const views={market:[70,-62,140,-66],moral:[-14,-186.5,16,-191],square:[0,-10,20,-60],compania:[56,20,40,60],bolivar:[-176.6,-400,-176.6,-340,.35],sanAgustin:[-178,-68,-230,-68.5,-.6],casaMoral:[-160,-187,-190,-188,-.45],puenteGrau:[-248,-555,-330,-556,.5],marina:[-388,-490,-396,-556,-12.5],puenteBolognesi:[-374,53,-476,54.8,-5.6],park:[-300,-628,-345,-600,-6],jerusalen:[187,-250,187,-330],stairs:[-303,-69.7,-353,-70.8,-4.78]}
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
await new Promise(r=>server.stdout.once('data',r))
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}}),problems={},note=t=>{t=t.slice(0,140);problems[t]=(problems[t]??0)+1}
  page.on('pageerror',e=>note(e.message));page.on('console',m=>['error','warning'].includes(m.type())&&note(m.text()))
  // The bytes WebGL 2 really holds: a deleted buffer lives on while a vertex array refers to it.
  if(gl)await page.addInitScript(()=>{
    Object.defineProperty(navigator,'gpu',{value:undefined})
    const P=WebGL2RenderingContext.prototype,size=new Map(),gone=new Set(),refs=new Map(),bound={};let vao=null
    const wrap=(name,before)=>{const f=P[name];P[name]=function(...a){before(...a);return f.apply(this,a)}}
    const refer=b=>{if(vao&&b)refs.get(vao)?.add(b)}
    wrap('bindBuffer',(t,b)=>{bound[t]=b;if(t===34963)refer(b)})
    wrap('bufferData',(t,d)=>{if(bound[t])size.set(bound[t],typeof d==='number'?d:d?.byteLength??0)})
    wrap('bindVertexArray',v=>{vao=v;if(v&&!refs.has(v))refs.set(v,new Set())})
    wrap('vertexAttribPointer',()=>refer(bound[34962]));wrap('vertexAttribIPointer',()=>refer(bound[34962]))
    wrap('deleteBuffer',b=>gone.add(b));wrap('deleteVertexArray',v=>refs.delete(v))
    window.__held=()=>{const alive=new Set([...refs.values()].flatMap(s=>[...s]));let n=0;for(const [b,v] of size)if(!gone.has(b)||alive.has(b))n+=v;return +(n/1e6).toFixed(1)}
  })
  if(bad==='missing')await page.route(/assets\/sectors-/,r=>r.abort())
  await page.goto(`http://127.0.0.1:${port}/?play&quality=high&sectors=1`)
  await page.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
  if(flags.includes('night'))await page.getByText('Noche',{exact:true}).first().click()
  if(flags.includes('rain')){await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/lluvia|rain/i.test(b.textContent+b.title+b.ariaLabel))?.click())}
  await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
  await page.waitForTimeout(8000)
  const state=()=>page.evaluate(()=>{const s=__game.renderer.domElement.dataset.sectors;if(!s?.startsWith('{'))return s;const {bytes,released,loaded}=JSON.parse(s);return {MB:+(bytes/1e6).toFixed(1),released,loaded,reallyHeldByWebGL:window.__held?.()}})
  const look=v=>page.evaluate(v=>{
    __game.scene.traverse(o=>{if(o.isSkinnedMesh||/resident|protagon/i.test(o.name))o.visible=false})
    window.__frame=c=>{const h=v[4]??0;Object.assign(__game.walk.feet,{x:v[0],z:v[1],y:h});c.position.set(v[0],h+1.95,v[1]);c.lookAt(v[2],h+2.6,v[3]);c.updateMatrixWorld();return true}
  },v)
  const differ=(a,b)=>page.evaluate(async([a,b])=>{
    const read=async s=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(i.width,i.height),g=c.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height).data}
    const [p,q]=[await read(a),await read(b)];let n=0
    for(let i=0;i<p.length;i+=4)if(Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]))>8)n++
    return +(400*n/p.length).toFixed(2)
  },[a.toString('base64'),b.toString('base64')])
  const tour=async tag=>{const o={};for(const [k,v] of Object.entries(views)){await look(v);await page.waitForTimeout(900);o[k]=await page.screenshot({path:`${out}/${k}-${tag}.png`})}return o}
  const first=await tour('first'),noise=await tour('repeat'),before=await state()
  if(bad==='broken')await page.evaluate(()=>{const a=__game.renderer._attributes,d=a.delete;let n=0;a.delete=function(x){if(++n===2)throw Error('broken on purpose');return d.call(this,x)}})
  await look([700,-60,900,-60]);await page.waitForTimeout(11000);const away=await state()
  const again=await tour('again')
  const result={}
  for(const k of Object.keys(views))result[k]=[await differ(first[k],noise[k]),await differ(first[k],again[k])]
  console.log(flags.join(' ')||'day',JSON.stringify({renderer:await page.evaluate(()=>__game.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'),before,away,end:await state(),'% changed [repeat, after release]':result,problems}))
}finally{await browser.close();server.kill()}
