import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const [tag='review',root='.',backend='gl']=process.argv.slice(2)
const early=process.argv[5]==='early'
const dir='tasks/evidence/CORE_16/views/'
mkdirSync(dir,{recursive:true})
// Prebundle the engine with its addons in one pass so the shadow
// node and renderer share the same Three.js shader stack.
const optimizeDeps={noDiscovery:true,include:['three/webgpu','three/tsl',...[
  'csm/CSMShadowNode','geometries/RoundedBoxGeometry','loaders/HDRLoader',
  'loaders/KTX2Loader','tsl/display/BloomNode','tsl/display/GTAONode',
  'utils/BufferGeometryUtils'].map(path=>'three/addons/'+path+'.js')]}
const plugins=[{name:'walk-timing',enforce:'pre',transform(code,id){
 const original=process.argv[5]==='baseline'
 const file=id.match(/src\/(main|lighting|walk|renderer)\.ts$/)?.[0]
 if(original&&file)code=execFileSync('git',['show','3b477ff:'+file],{encoding:'utf8'})
 if(id.endsWith('/src/main.ts')){
  // Trigger the control between shadow submissions to exercise cancellation.
  if(early)code=code.replace('  async function prepareCharacter()',`
    requestAnimationFrame(()=>{
      if(scene.children.some(c=>c.name==='Caminante') || scene.overrideMaterial)
        throw Error('Tour state leaked during preparation')
      document.querySelector('.walk-toggle').click()
    })
    async function prepareCharacter()`)
  return code.replace('const audio=ambience', 'window.sceneRoot=scene;const audio=ambience')
 }
 if(id.endsWith('/src/walk.ts'))return code
 .replace('function toggleWalk(){','function toggleWalk(){const mark=k=>window.times[k]=performance.now();window.times={};mark("start")')
 .replace('    player=createTraversal','    mark("ui");player=createTraversal')
 .replace('    ride.attach(player.blocks)','    ride.attach(player.blocks);mark("traversal")')
 .replace('    scene.add(actor.root)','    mark("actor");scene.add(actor.root)')
 .replace('    refresh()','    mark("pose");refresh();mark("render")')
 if(original&&file)return code
}}]
const dev=await createServer({plugins,root,optimizeDeps,cacheDir:resolve('qa-output/CORE_16/.vite-'+tag),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
try{
 for(const mode of early?['early']:['tour','direct']){
  const p=await browser.newPage({viewport:{width:960,height:600}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(b=>{
   if(b==='gl')Object.defineProperty(navigator,'gpu',{value:undefined})
   let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
   window.gaps=[]
   function tick(t){window.gaps.push(performance.now());requestAnimationFrame(tick)}
   requestAnimationFrame(tick)
  },backend)
  await p.goto(dev.resolvedUrls.local[0]+'?quality=low&walkAudit'+(mode==='direct'?'&play':''))
  const toggle=p.locator('.walk-toggle')
  await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:120000})
  await p.waitForTimeout(600)
  const report={mode,backend:await p.locator('canvas').getAttribute('data-backend'),errors}
  for(const leg of ['first','again']){
   if(leg==='again'||mode==='tour'){
    await p.evaluate(()=>window.gaps=window.gaps.slice(-2))
    await toggle.click()
   }
   await p.waitForTimeout(500)
   assert.equal(await toggle.getAttribute('aria-pressed'),'true')
   report[leg]=await p.evaluate(()=>{
    const v=window.times,a=Object.values(v)
    return {actor:window.sceneRoot.children.filter(c=>c.name==='Caminante').length,start:a[0],end:v.render,total:v.render-v.start,steps:Object.fromEntries(Object.keys(v).slice(1).map((k,i)=>[k,a[i+1]-a[i]])),peak:Math.max(...window.gaps.slice(1).map((t,i)=>t>v.start&&t<v.render+450?t-window.gaps[i]:0))}
   })
   assert.equal(report[leg].actor,1)
   console.log(mode,leg,report[leg])
   if(leg==='first')await p.screenshot({path:dir+tag+'-'+mode+'.jpg'})
   const feet=()=>toggle.evaluate(t=>JSON.parse(t.dataset.feet))
   const a=await feet()
   await p.keyboard.down('w');await p.waitForTimeout(450);await p.keyboard.up('w')
   const b=await feet()
   assert.ok(Math.hypot(a[0]-b[0],a[2]-b[2])>.2)
   await toggle.click()
   await p.waitForTimeout(450)
   assert.equal(await toggle.getAttribute('aria-pressed'),'false')
   assert.equal(await p.evaluate(()=>window.sceneRoot.children.some(c=>c.name==='Caminante')),false)
  }
  assert.deepEqual(errors,[])
  writeFileSync(dir+tag+'-'+mode+'.json',JSON.stringify(report,null,2)+'\n')
  await p.close()
 }
}finally{await browser.close();await dev.close()}
