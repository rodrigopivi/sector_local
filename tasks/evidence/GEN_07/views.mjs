// GEN_07 • Matched views of the pilot keeper in the running game (dev server).
//
//   node tasks/evidence/GEN_07/views.mjs <outDir> [gpu|gl ...]
//
// For each backend and phase (dawn, rainy night) a fresh page loads the game
// at 960 × 600, low quality, seed 33. The page resolves the GEN_31 revision 2
// pack, binds keeper.pilot with content/pilot/keeper.json and assembles the
// keeper on the crowd's own atlases. Outfit B is a second author's scenario
// override to the registered keeper.market outfit. Each outfit is captured
// in three views, then disposed. Control frames without the keeper come
// before and after them; the second shows time-dependent rain passes. Only
// the capture adds the keeper: no source file changes. As in GEN_09, one
// existing shopper stands in for the player at the counter.
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'

const [out='qa-output/GEN_07/views',...wanted]=process.argv.slice(2)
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
async function frame(view){
  const c=window.__camera,k=window.__keeper
  // One camera owner at a time: hand the previous shot back first.
  window.__shot?.complete();window.__shot=null
  const g=k?k.gaze():{x:120.963,y:1.561,z:-70.678}
  const yaw=3.0856,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw)
  if(view==='ots'){
    // GEN_09's conversation shot on the live keeper gaze.
    const {conversation}=await import('/src/generative/camera/pilot.ts')
    const {collisionLayout}=await import('/src/traversal.ts')
    const {portalDimensions}=await import('/src/portalStairs.ts')
    const {validatePack}=await import('/src/generative/validate.ts')
    const {resolvePack}=await import('/src/generative/resolve.ts')
    const {marketFloor}=await import('/src/mercaderes/route.ts')
    const load=async p=>(await import(p)).default
    const pack=validatePack(JSON.stringify(await load('/content/fixtures/gen31/mercaderes.json')),(await load('/content/fixtures/gen03/cities.json'))[0])
    const scene=resolvePack(pack,{families:await load('/content/fixtures/gen04/families.json'),ground:marketFloor})
    const {blocks}=collisionLayout(portalDimensions.bays,portalDimensions.floor)
    c.position.set(120.68,1.9,-66.05);c.lookAt(g.x,g.y,g.z)
    const shot=conversation(c,scene,blocks,{suspend:()=>()=>{},reducedMotion:false})
    const live=k?{...g}:{id:'keeper.pilot.gaze',...g}
    if(!shot)throw Error('camera busy')
    for(let i=0;i<25;i++)if(!shot.update(1/60,{x:120.877,y:-.01,z:-69.506},live))throw Error('shot failed')
    window.__shot=shot
  }else if(view==='face'){
    // Conversation distance: 1.2 m in front, at eye level.
    c.position.set(g.x+fx*1.2+rx*.18,g.y+.03,g.z+fz*1.2+rz*.18);c.lookAt(g.x,g.y-.06,g.z);c.fov=40
  }else if(view==='mid'){
    // Head and raised hand at conversation distance.
    c.position.set(g.x+fx*2+rx*.3,g.y-.05,g.z+fz*2+rz*.3);c.lookAt(g.x,g.y-.2,g.z);c.fov=45
  }else{
    // Full figure, three-quarter view, for silhouette and ground contact.
    c.position.set(g.x+fx*2.6+rx*1.3,1.25,g.z+fz*2.6+rz*1.3);c.lookAt(g.x,.85,g.z);c.fov=50
  }
  c.updateProjectionMatrix();c.updateMatrixWorld()
  window.dispatchEvent(new Event('resize'))
  return [...c.position.toArray().map(v=>+v.toFixed(3)),c.fov]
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
    const file=`${out}/${backend}.json`
    if(existsSync(file))throw Error('Preserve '+file+' before recapturing')
    const report={backend,revision,dirty:!!dirty,viewport:'960x600',seed:33,quality:'low',errors:[],runs:{}}
    const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
    try{
      for(const [phase,label] of [[0,'dawn'],[4,'rain']]){
        const p=await browser.newPage({viewport:{width:960,height:600}})
        await p.addInitScript(instrument,backend==='gl')
        p.on('pageerror',e=>report.errors.push(String(e).slice(0,400)))
        p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,400))})
        await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
        await p.waitForFunction(()=>window.__camera && window.__scene && window.qaFrames.length>4,null,{timeout:180000})
        await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:180000})
        report.backendName??=await p.locator('canvas').getAttribute('data-backend')
        await p.evaluate(()=>{window.__residentsLive=true})
        await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
        await p.locator('.lighting button').nth(phase).click({force:true})
        await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase,{timeout:60000})
        if(phase===4){
          await p.locator('.weather').click({force:true})
          await p.waitForSelector('.weather[aria-pressed=true]',{timeout:60000})
          await p.waitForTimeout(2500)
        }
        // Controls before and after both outfits separate the keeper from time-dependent passes.
        // Motion frames (turn, wave) once, at dawn on WebGPU.
        const motion=label==='dawn' && backend==='gpu'?[['keeper.standard','turn',['full']],['keeper.standard','wave',['mid']]]:[]
        for(const [outfit,name,views] of [[null,'control'],['keeper.standard','standard'],['keeper.market','market'],[null,'after'],...motion]){
          const run=report.runs[label+'-'+name]={}
          if(outfit)Object.assign(run,await p.evaluate(cast,[outfit,views?name:null]))
          await p.waitForTimeout(400)
          for(const view of views??(outfit?['ots','face','full']:['ots'])){
            run[view]={camera:await p.evaluate(frame,view)}
            await p.waitForTimeout(300)
            await p.evaluate(()=>{window.qaFrames=[]})
            await p.waitForTimeout(800)
            const perf=await p.evaluate(()=>window.__aqpDebug.perf())
            Object.assign(run[view],stats(await p.evaluate(()=>window.qaFrames)),
              {triangles:perf.triangles,calls:perf.drawCalls,textures:perf.textures,geometries:perf.geometries})
            // The trailing control is kept as numbers only.
            if(name!=='after')await p.screenshot({path:`${out}/${backend}-${label}-${name}-${view}.jpg`,quality:72})
            console.log(backend,label,name,view,run[view].draws,run[view].frameMedianMs,'tex',perf.textures)
          }
          if(outfit)run.disposed=await p.evaluate(()=>{
            const k=window.__keeper;k.dispose();delete window.__keeper
            return {inScene:!!window.__scene.getObjectByName(k.root.name)}
          })
          if(outfit){
            await p.waitForTimeout(300)
            run.afterDispose=await p.evaluate(()=>{const {textures,geometries}=window.__aqpDebug.perf();return {textures,geometries}})
          }
        }
        await p.close()
      }
    }finally{await browser.close()}
    writeFileSync(file,JSON.stringify(report,null,1)+'\n')
  }
}finally{await dev.close()}
