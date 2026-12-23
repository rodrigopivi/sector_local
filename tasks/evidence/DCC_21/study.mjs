// Study view of the church in the light of the game. Nothing here ships and no game file changes.
//   node tasks/evidence/DCC_21/study.mjs build DIST
//   node tasks/evidence/DCC_21/study.mjs shoot DIST OUT [night] [webgl] [only=a,b]
//   node tasks/evidence/DCC_21/study.mjs count DIST
// The build is the game with the church and a plain grey ground added in memory. views.json holds the places of the photographs.
import {spawn} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
const [command,dist,...rest]=process.argv.slice(2),has=f=>rest.includes(f)
if(command==='build'){
  const {build}=await import('vite')
  const swap=(c,a,b)=>{if(!c.includes(a))throw Error('missing '+a);return c.replace(a,()=>b)}
  await build({plugins:[{name:'study',enforce:'pre',transform(c,id){
    if(/src\/plaza\.ts$/.test(id))return swap(c,'const west=buildCatalina(',";(globalThis as any).__church=(await import('./sanAgustin/church')).church(sillar);{const T=await import('three/webgpu'),g=new T.Mesh(new T.PlaneGeometry(64,110).rotateX(-Math.PI/2).translate(-182,0,-28),new T.MeshStandardMaterial({color:0x8a857d,roughness:1}));g.receiveShadow=true;(globalThis as any).__ground=g}\n  const west=buildCatalina(")
    if(/arequipa\/start\.ts$/.test(id)){
      const call="lighting.render(moved||framing?'moving':false)"
      return swap(c,call,`;(window as any).__game??=(()=>{const mesh=(globalThis as any).__church;scene.add(mesh,(globalThis as any).__ground);return {renderer,scene,walk,camera,lighting,mesh}})();{const own=(window as any).__frame,turned=own?.(camera);if(turned)updateDetail(camera);lighting.render(own?(turned?'moving':false):moved||framing?'moving':false)}`)
    }
  }}],build:{outDir:dist,emptyOutDir:false},logLevel:'error'})
  process.exit()
}
const {chromium}=await import('playwright-core')
const out=command==='shoot'?rest[0]:dist+'-count',only=rest.find(f=>f.startsWith('only='))?.slice(5).split(',')
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
await new Promise(r=>server.stdout.once('data',r))
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
const open=async gl=>{
  const page=await browser.newPage({viewport:{width:960,height:720}})
  page.on('pageerror',e=>console.log('PAGE',e.message))
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))console.log('CONSOLE',m.text().slice(0,300))})
  if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(`http://127.0.0.1:${port}/?play&quality=high`)
  await page.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
  return page
}
try{
  if(command==='count')for(const gl of [false,true]){
    const page=await open(gl)
    console.log(gl?'WebGL 2':'WebGPU',await page.evaluate(()=>{const {mesh,renderer}=window.__game,g=mesh.geometry
      return {backend:renderer.backend.isWebGPUBackend?'webgpu':'webgl',triangles:g.index.count/3,vertices:g.attributes.position.count,bytes:[...Object.values(g.attributes),g.index].reduce((s,a)=>s+a.array.byteLength,0),materials:Array.isArray(mesh.material)?mesh.material.length:1}}))
    await page.close()
  }else{
    const page=await open(has('webgl')),views=JSON.parse(readFileSync(new URL('views.json',import.meta.url)))
    if(has('night'))await page.getByText('Noche',{exact:true}).first().click()
    await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
    await page.waitForTimeout(3000)
    for(const [name,{eye,to,roll=0,near=.1,size=[960,720],fov=53}] of Object.entries(views)){
      if(only?!only.includes(name):has('night')!==/night/.test(name))continue
      await page.setViewportSize({width:size[0],height:size[1]})
      await page.evaluate(([e,t,f,r,n])=>{window.__frame=c=>{c.fov=f;c.near=n;c.updateProjectionMatrix();c.position.set(...e);c.lookAt(...t);c.rotateZ(r);c.updateMatrixWorld();return true}},[eye,to,fov,roll,near])
      await page.waitForTimeout(900)
      await page.screenshot({path:`${out}/${name}.jpg`,quality:88,type:'jpeg'})
    }
  }
}finally{await browser.close();server.kill()}
