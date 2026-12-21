// GEN_07 • Ten keeper visits per renderer: create, show, dispose (dev server).
//
//   node tasks/evidence/GEN_07/cycles.mjs <outDir> [gpu|gl ...]
//
// Same page setup and keeper assembly as views.mjs, at dawn. Alternates the
// two outfits and records renderer textures, geometries and draw calls with
// the keeper shown and after release.
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'

const [out='qa-output/GEN_07/cycles',...wanted]=process.argv.slice(2)
const backends=wanted.length?wanted:['gpu','gl']
mkdirSync(out,{recursive:true})
const PLAYER={x:120.877,z:-69.506,yaw:-.056}
const optimizeDeps={noDiscovery:true,include:['three/webgpu','three/tsl',...[
  'csm/CSMShadowNode','geometries/RoundedBoxGeometry','loaders/HDRLoader',
  'loaders/KTX2Loader','tsl/display/BloomNode','tsl/display/GTAONode',
  'utils/BufferGeometryUtils'].map(path=>'three/addons/'+path+'.js')]}
const plugin={name:'gen07-cast',enforce:'pre',transform(code,id){
  if(id.endsWith('/src/main.ts'))return code.replace('Object.assign(window,{__residents:residents,__camera:camera})',
    'Object.assign(window,{__residents:residents,__camera:camera,__scene:scene})')
  if(id.endsWith('/src/mercaderes/life.ts'))
    return code+`\nshoppers[1]={x:${PLAYER.x},z:${PLAYER.z},yaw:${PLAYER.yaw}}`
}}

function instrument(fallback){
  if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
  let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  let draws=0
  for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
    if(!proto)continue
    for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=proto[key];if(fn)proto[key]=function(...a){draws++;return fn.apply(this,a)}
    }
  }
  const raf=window.requestAnimationFrame.bind(window)
  window.qaFrames=[]
  window.requestAnimationFrame=cb=>raf(t=>{const s=performance.now(),b=draws;cb(t);if(draws>b)window.qaFrames.push([t,draws-b,performance.now()-s])})
}
const round=(v,n=1)=>v==null?null:Math.round(v*10**n)/10**n
const pct=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.min(s.length-1,Math.floor(s.length*q))]:null}
function stats(frames){
  const gaps=frames.slice(1).map((f,i)=>f[0]-frames[i][0])
  return {frames:frames.length,frameMedianMs:round(pct(gaps,.5)),frameP95Ms:round(pct(gaps,.95)),frameMaxMs:round(Math.max(...gaps)),
    draws:pct(frames.map(f=>f[1]),.5),cpuMedianMs:round(pct(frames.map(f=>f[2]),.5),2),cpuP95Ms:round(pct(frames.map(f=>f[2]),.95),2)}
}

// Runs in the page: build, pose and frame one keeper.
async function cast([outfit,motion]){
  const load=async p=>(await import(p)).default
  const {validatePack}=await import('/src/generative/validate.ts')
  const {resolvePack}=await import('/src/generative/resolve.ts')
  const {marketFloor}=await import('/src/mercaderes/route.ts')
  const {bindResident}=await import('/src/generative/adapters/resident.ts')
  const {createResident,sharedFrom}=await import('/src/residents/pilot.ts')
  const M=await import('/src/residents/model.ts')
  const fixture=structuredClone(await load('/content/fixtures/gen31/mercaderes.json'))
  const city=structuredClone((await load('/content/fixtures/gen03/cities.json'))[0])
  const keeper=await load('/content/pilot/keeper.json')
  const families=await load('/content/fixtures/gen04/families.json')
  // The second author's outfit: one more registered resource, installed by the city.
  const market={kind:'outfit',version:1,variant:'standard',source:{type:'registered',key:'keeper.market'}}
  fixture.catalog.resources.push({id:'keeper.market',...market})
  city.resources.push(market)
  fixture.records=fixture.records.map(r=>r.id===keeper.record.id?keeper.record:r)
  const pack=validatePack(JSON.stringify(fixture),city)
  const changes={...outfit==='keeper.standard'?{}:{outfit},...motion==='wave'?{gesture:'wave'}:{}}
  const scenario=Object.keys(changes).length?{id:'author.b',packId:pack.id,contentVersion:pack.contentVersion,records:{'keeper.pilot':changes}}:undefined
  const scene=resolvePack(pack,{families,ground:marketFloor,scenario})
  const spec=bindResident(pack,scene,'keeper.pilot',keeper)
  window.__keeperData??=M.parse(await (await fetch(M.DATA_URL)).arrayBuffer())
  const before=window.__aqpDebug.perf()
  const t0=performance.now()
  const shared=sharedFrom(window.__residents,window.__keeperData)
  const k=createResident(spec,shared)
  const built=performance.now()-t0
  window.__scene.add(k.root)
  // Face the player's eyes, settle the turn, then hold the pose for the capture.
  k.attend({x:120.877,y:1.55,z:-69.506})
  for(let i=0;i<240;i++)k.update(1/60)
  if(motion==='wave'){k.greet();for(let i=0;i<50;i++)k.update(1/60)}
  if(motion==='turn'){
    // A call from behind the left shoulder: half a second into the turn.
    const t=spec.transform,a=t.yaw-2.2
    k.attend({x:t.x-Math.sin(a)*1.6,y:1.6,z:t.z-Math.cos(a)*1.6})
    for(let i=0;i<34;i++)k.update(1/60)
  }
  window.__keeper=k
  const mats=new Set();k.mesh.material.forEach(m=>mats.add(m))
  return {spec:{portrait:spec.portrait,outfit:spec.outfit,height:spec.look.height,transform:spec.transform,gaze:spec.gaze},
    buildMs:built,eyeOffset:k.eyeOffset,gaze:k.gaze(),state:k.state,sharedMaterials:k.mesh.material.every((m,i)=>m===shared.materials[i]),
    vertices:k.mesh.geometry.attributes.position.count,triangles:k.mesh.geometry.index.count/3,before}
}
const {createServer}=await import('vite')
const {chromium}=await import('playwright-core')
const dev=await createServer({root:'.',plugins:[plugin],optimizeDeps,cacheDir:resolve('qa-output/GEN_07/.vite-views'),
  server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const dirty=execFileSync('git',['status','--short','--','src','content'],{encoding:'utf8'}).trim()
try{
  for(const backend of backends){
    const file=`${out}/cycles-${backend}.json`
    if(existsSync(file))throw Error('Preserve '+file+' before recapturing')
    const report={backend,revision,dirty:!!dirty,viewport:'960x600',seed:33,quality:'low',errors:[],runs:{}}
    const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
    try{
      for(const [phase,label] of [[0,'dawn']]){
        const p=await browser.newPage({viewport:{width:960,height:600}})
        await p.addInitScript(instrument,backend==='gl')
        p.on('pageerror',e=>report.errors.push(String(e).slice(0,400)))
        p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,400))})
        await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
        await p.waitForFunction(()=>window.__camera && window.__scene && window.qaFrames.length>4,null,{timeout:180000})
        await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:180000})
        report.backendName??=await p.locator('canvas').getAttribute('data-backend')
        await p.evaluate(()=>{window.__residentsLive=true})
        await p.locator('.lighting button').nth(phase).click({force:true})
        await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase,{timeout:60000})
        // Ten visits: build, show for half a second, dispose. Owned GPU
        // resources must return to the level before the first visit.
        const read=()=>p.evaluate(()=>{const {textures,geometries,drawCalls}=window.__aqpDebug.perf();return {textures,geometries,drawCalls}})
        await p.evaluate(()=>{const c=window.__camera;c.position.set(121.2,1.6,-67.6);c.lookAt(120.95,1.3,-70.8);c.updateMatrixWorld()})
        await p.waitForTimeout(800)
        report.runs[label]={before:await read(),visits:[]}
        for(let i=0;i<10;i++){
          const built=await p.evaluate(cast,['keeper.'+(i%2?'market':'standard'),null])
          await p.waitForTimeout(500)
          const shown=await read()
          await p.evaluate(()=>{window.__keeper.dispose();delete window.__keeper})
          await p.waitForTimeout(500)
          report.runs[label].visits.push({outfit:built.spec.outfit.worn,buildMs:+built.buildMs.toFixed(1),shown,released:await read()})
        }
        report.runs[label].after=await read()
        console.log(backend,label,JSON.stringify(report.runs[label].before),'→',JSON.stringify(report.runs[label].after))
        await p.close()
      }
    }finally{await browser.close()}
    writeFileSync(file,JSON.stringify(report,null,1)+'\n')
  }
}finally{await dev.close()}
