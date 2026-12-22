import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {instrument,frameStats} from '../../cathedralLoop.mjs'
import {hash,size} from '../export/glb.mjs'

const poses={
  forecourt:[69,3.85,-443,69,5.8,-454],
  threshold:[66.9,4.26,-451.1,69,4.9,-453.65],
  zela:[69,3.12,-431.7,69,8,-454],
  approach:[69,3.1,-408,69,6,-454],
  moral:[67.55,2.4,-185,69,6,-454]
}
const scratch='qa-output/DCC_08'
mkdirSync(scratch,{recursive:true})
const dir=mkdtempSync(scratch+'/capture-')
console.log(dir)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
const report={chrome:browser.version(),device:'headless',seed:33,poses,fov:56,
  revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),runs:[]}
const save=()=>writeFileSync(dir+'/report.json',JSON.stringify(report,null,2))
const smoke=process.argv.includes('smoke')
async function load({api='gpu',quality='high',touch=false,role='study',play=false,fault='',iteration=0}){
  const viewport=touch?{width:844,height:390}:{width:960,height:600}
  const page=await browser.newPage({viewport,hasTouch:touch})
  const run={api,quality,touch,role,play,fault,iteration,viewport,requests:[],errors:[],views:{}}
  report.runs.push(run)
  page.on('pageerror',e=>{console.log(e.message);run.errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
  await page.addInitScript(instrument,api==='gl')
  await page.addInitScript(()=>{let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)})
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url())
    const path=u.pathname==='/'?'index.html':u.pathname.slice(1)
    const file=resolve('dist',path)
    if(u.origin!=='http://localhost'||!file.startsWith(resolve('dist')+'/')||!existsSync(file))return route.abort()
    const data=readFileSync(file)
    run.requests.push({path,...size(data),hash:hash(data)})
    if(path.endsWith('.glb')&&path.includes('portal-')){
      if(fault==='missing')return route.fulfill({status:404})
      if(fault==='bad')data[100]^=1
      if(fault==='cancel'){
        await page.evaluate(()=>window.__portal.switchTo(false))
        await page.waitForTimeout(80)
      }
    }
    return route.fulfill(fault==='bad'&&path.endsWith('.glb')?{body:data}:{path:file})
  })
  const start=Date.now()
  const params=new URLSearchParams({quality,walkAudit:''})
  if(role){params.set('portal',role);params.set('portalAudit','')}
  if(play)params.set('play','')
  await page.goto('http://localhost/?'+params)
  await page.waitForFunction(()=>document.body.dataset.city==='arequipa',null,{timeout:60000})
  run.ready=Date.now()-start
  run.bytesAtReady=run.requests.reduce((n,r)=>n+r.gzip,0)
  run.hardware=await page.evaluate(async()=>{
    const gl=document.createElement('canvas').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info')
    const a=await navigator.gpu?.requestAdapter()
    return {gl:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),gpu:a?.info?.architecture}
  })
  run.backend=await page.locator('canvas').first().getAttribute('data-backend')
  if(run.backend!==(api==='gl'?'WebGL 2':'WebGPU'))throw Error('Unexpected renderer '+run.backend)
  if(role)await page.waitForFunction(()=>window.__portal&&document.body.dataset.portal!=='loading')
  await page.waitForFunction(()=>window.qaFrames.length>6)
  console.log(api,quality,touch,role,run.ready,await page.evaluate(()=>[document.body.dataset.portal,window.qaFeet()]))
  return {page,run}
}
async function view(page,run,key,pose){
  await page.evaluate(v=>{
    const {camera:c,update}=window.__portal
    c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3));c.fov=56
    c.updateProjectionMatrix();c.updateMatrixWorld();update()
    window.dispatchEvent(new Event('resize'))
    window.qaFrames=[]
  },pose)
  await page.waitForFunction(()=>window.qaFrames.length>=36)
  const result=await page.evaluate(()=>{
    const {camera,scene}=window.__portal
    const meshes=[]
    scene.traverseVisible(o=>{if(o.name.startsWith('SanFranciscoPortal')||o.name==='SanFranciscoDoor')meshes.push(o.name)})
    return {matrix:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),
      level:document.body.dataset.portal,meshes,quality:document.querySelector('canvas').dataset.quality,
      frames:window.qaFrames.slice(-31)}
  })
  if(result.meshes.length!==1)throw Error('Expected exactly one door '+JSON.stringify(result.meshes))
  run.views[key]={...result,stats:frameStats(result.frames)}
  const file=[run.api,run.quality,run.touch?'touch':'desktop',run.role,key].join('-')
  await page.screenshot({path:dir+'/'+file+'.jpg',quality:90})
}
async function pair(config){
  const {page,run}=await load(config)
  await page.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
  for(const phase of smoke?[0]:[0,4]){
    await page.evaluate(i=>document.querySelectorAll('.lighting button')[i].click(),phase)
    await page.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase)
    if(phase===4){
      await page.evaluate(()=>document.querySelector('.weather').click())
      await page.waitForFunction(()=>document.querySelector('.weather').getAttribute('aria-pressed')==='true')
      await page.waitForTimeout(2600)
    }
    for(const [id,pose] of Object.entries(poses))await view(page,run,phase+'-'+id,pose)
  }
  if(run.role==='study'){
    run.rehearsal=await page.evaluate(async()=>{
      const {scene,camera:c,update,switchTo}=window.__portal
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const transitions=[],visits=[]
      let prev=''
      for(const sign of [-1,1])for(let i=0;i<=110;i++){
        const depth=sign<0?113-i:3+i
        c.position.set(69,4.2,-453.65+depth)
        c.lookAt(69,4.2,-453.65)
        c.updateMatrixWorld()
        update()
        const level=document.body.dataset.portal
        if(level!==prev)transitions.push([sign,depth,level])
        prev=level
        await frame()
      }
      c.position.set(69,4.2,-449)
      for(let i=0;i<10;i++){
        for(const on of [true,false]){
          await switchTo(on)
          await frame()
          const visible=[],geometries=new Set()
          scene.traverse(o=>{
            if(o.name.startsWith('SanFranciscoPortal')||o.name==='SanFranciscoDoor'){
              if(o.visible)visible.push(o.name)
              o.traverse(child=>{if(child.isMesh)geometries.add(child.geometry)})
            }
          })
          if(visible.length!==1||(!on)!==(visible[0]==='SanFranciscoDoor'))throw Error('Rollback')
          visits.push([visible[0],geometries.size])
        }
      }
      return {transitions,visits}
    })
  }
  save()
  await page.close()
}
async function exercise(api,fault){
  const role=fault==='default'?'':'study'
  const {page,run}=await load({api,role,play:true,fault})
  await page.waitForFunction(()=>window.qaFeet())
  const initial=await page.evaluate(()=>({feet:window.qaFeet(),portal:document.body.dataset.portal,
    storage:JSON.stringify(localStorage)}))
  run.spawn=initial.feet
  run.state=initial.portal
  if(!role){
    assert.ok(!run.requests.some(r=>/portalStudy-|portal-.*glb/.test(r.path)))
    assert.deepEqual([run.spawn[0],run.spawn[2]],[0,35])
  }else{
    assert.equal(initial.portal,fault?(fault==='cancel'?'control':'fallback'):'near')
    assert.deepEqual([run.spawn[0],run.spawn[2]],[69,-445])
    if(!fault){
      await page.screenshot({path:dir+'/'+api+'-walk.jpg',quality:88})
      await page.keyboard.press('KeyO')
      await page.waitForFunction(()=>document.body.dataset.portal==='control')
      await page.keyboard.press('KeyO')
      await page.waitForFunction(()=>document.body.dataset.portal==='near')
    }
    await page.keyboard.down('KeyW')
    await page.waitForFunction(()=>window.qaFeet()[2]<-453.28,null,{timeout:12000})
    await page.waitForTimeout(350)
    await page.keyboard.up('KeyW')
    run.stop=await page.evaluate(()=>window.qaFeet())
    assert.ok(Math.abs(run.stop[2]+453.33)<.01)
    assert.ok(Math.abs(run.stop[1]-2.62325)<.01)
    assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),initial.storage)
    run.rises=await page.evaluate(()=>[...new Set(window.qaTrack.map(p=>+p[2].toFixed(3)))])
    if(fault){
      const visible=await page.evaluate(()=>window.__portal.scene.getObjectByName('SanFranciscoDoor').visible)
      assert.ok(visible)
    }
  }
  assert.deepEqual(run.errors,[])
  await page.close()
  save()
}
try{
  if(process.argv.includes('exercise')){
    for(const api of ['gpu','gl'])for(const fault of ['','missing','bad','cancel','default'])
      await exercise(api,fault)
  }else if(smoke)await pair({})
  else for(const api of ['gpu','gl'])for(const touch of [false,true])for(const quality of ['high','low'])
    for(const role of quality==='high'?['control','study']:['study','control']){
      if(!process.env.API||process.env.API===api)await pair({api,touch,quality,role})
    }
}finally{save();await browser.close()}
