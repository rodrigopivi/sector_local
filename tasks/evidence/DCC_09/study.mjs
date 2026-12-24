// Both Cathedrals in the light of the game. Nothing here ships and no game file changes.
//   node tasks/evidence/DCC_09/study.mjs build DIST
//     MODEL=path of another loader, seen from src/plaza.ts
//   node tasks/evidence/DCC_09/study.mjs shoot DIST OUT [night] [webgl] [old] [only=a,b]
//   node tasks/evidence/DCC_09/study.mjs count DIST
// The build is the game with the new outside added in memory next to the old one. views.json holds the cameras.
import {spawn} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
const [command,dist,...rest]=process.argv.slice(2),has=f=>rest.includes(f)
if(command==='build'){
  const {build}=await import('vite')
  const swap=(c,a,b)=>{if(!c.includes(a))throw Error('missing '+a);return c.replace(a,()=>b)}
  await build({plugins:[{name:'study',enforce:'pre',transform(c,id){
    if(/src\/plaza\.ts$/.test(id))return swap(c,'scene.add(basilica.root)',`{const {cathedralModel}=await import('${process.env.MODEL??'./cathedralModel/cathedral'}'),fresh=cathedralModel(sillar),old=basilica.root.children.filter((o:any)=>o.name!=='Nave');fresh.root.applyMatrix4(cathedralFrame);scene.add(fresh.root);details.push(fresh.updateDetail)
      const show=(next:boolean)=>{fresh.root.visible=next;for(const o of old)o.visible=!next};show(true);(globalThis as any).__study={fresh,old,show,frame:cathedralFrame}}\n      scene.add(basilica.root)`)
    if(/arequipa\/start\.ts$/.test(id)){
      const call="lighting.render(moved||framing?'moving':false)"
      return swap(c,call,`;(window as any).__game??={renderer,scene,walk,camera,lighting,study:(globalThis as any).__study};{const own=(window as any).__frame,turned=own?.(camera);if(turned)updateDetail(camera);lighting.render(own?(turned?'moving':false):moved||framing?'moving':false)}`)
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
  await page.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:120000})
  return page
}
/** Cameras are kept in the frame of the Cathedral: eye, three axes as rows, and the lens. */
const aim=(page,{eye,R,fov})=>page.evaluate(([e,R,f])=>{
  const {camera,study}=window.__game,M=camera.matrixWorld.clone(),x=R[0],y=R[1],z=R[2]
  M.set(x[0],y[0],z[0],e[0],x[1],y[1],z[1],e[1],x[2],y[2],z[2],e[2],0,0,0,1).premultiply(study.frame)
  window.__frame=c=>{c.fov=f;c.near=.1;c.updateProjectionMatrix();c.position.setFromMatrixPosition(M);c.quaternion.setFromRotationMatrix(M);c.updateMatrixWorld();return true}
},[eye,R,fov])
const views=JSON.parse(readFileSync(new URL('views.json',import.meta.url)))
try{
  if(command==='count')for(const gl of [false,true]){
    const page=await open(gl)
    console.log(gl?'WebGL 2':'WebGPU',JSON.stringify(await page.evaluate(()=>{const {study,renderer}=window.__game
      const sum=list=>{let triangles=0,drawn=0,bytes=0,corners=0,draws=0;for(const m of list){const g=m.geometry,n=m.count??1,t=(g.index?g.index.count:g.attributes.position.count)/3;triangles+=t;drawn+=t*n;corners+=g.attributes.position.count;draws++
        bytes+=[...Object.values(g.attributes),g.index,m.isInstancedMesh?m.instanceMatrix:null].reduce((s,a)=>s+(a?a.array.byteLength:0),0)}return {draws,triangles,drawn,corners,bytes}}
      return {backend:renderer.backend.isWebGPUBackend?'webgpu':'webgl',today:sum(study.old),fresh:sum(study.fresh.root.children)}})))
    for(const name of ['front','fountain'])for(const fresh of [false,true]){
      await aim(page,views[name]);await page.evaluate(v=>window.__game.study.show(v),fresh);await page.waitForTimeout(1500)
      console.log(gl?'WebGL 2':'WebGPU',name,fresh?'new':'today',JSON.stringify(await page.evaluate(()=>{const {render}=window.__game.renderer.info;return {draws:render.drawCalls,triangles:render.triangles}})))
    }
    await page.close()
  }else{
    const page=await open(has('webgl'))
    if(has('night'))await page.getByText('Noche',{exact:true}).first().click()
    if(has('old'))await page.evaluate(()=>window.__game.study.show(false))
    await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
    await page.waitForTimeout(has('night')?18000:3000)
    for(const [name,view] of Object.entries(views)){
      if(only&&!only.includes(name))continue
      await page.setViewportSize({width:view.size[0],height:view.size[1]})
      await aim(page,view)
      await page.waitForTimeout(1000)
      await page.screenshot({path:`${out}/${name}.jpg`,quality:90,type:'jpeg'})
    }
  }
}finally{await browser.close();server.kill()}
