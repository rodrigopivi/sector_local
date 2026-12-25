// Mounts missions and residents again and again in the running game and counts what stays behind.
//   node tasks/evidence/ENG_10/mounts.mjs [ROOT=.] [webgl] [times=20]      ROOT may be an older version of the game
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';import {resolve} from 'node:path';import {chromium} from '../../../tools/chrome.mjs'
import {expose} from '../../../tools/engine/profile/build.mjs'

/** Runs in the page. Each case mounts once and gives everything back, as far as the version under test can. */
async function install(saved){
  const g=__game,frames=async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)}
  const load=path=>import(/* @vite-ignore */ path)
  const O=await load('/src/cities/arequipa/opening.ts'),V=await load('/src/cities/arequipa/visitor.ts'),P=await load('/src/generative/pilot.ts'),M=await load('/src/residents/model.ts')
  const data=M.parse(await (await fetch(M.DATA_URL)).arrayBuffer()),{walk,scene,camera,residents,flocks,lighting,renderer}=g,home={...walk.feet}
  // The crowd and the cars stand still, so that only the mounted things change the counts.
  residents.update=()=>false
  if(g.traffic)g.traffic.update=()=>{}
  const compile=async objects=>{await renderer.compileAsync(objects[0].parent??objects[0],camera,scene)}
  const host={scene,camera,residents,flocks,data:()=>data},key='sector-zone.campaign.v1.arequipa'
  const failing=o=>new Proxy(o,{get:(t,k)=>k==='install'?()=>{throw Error('planned')}:Reflect.get(t,k)})
  async function planned(work){try{await work()}catch(error){if(!/planned|abort|cancel/i.test(error.name+error.message))throw error;return}throw Error('It should have failed')}
  const opening=async(w,replay='')=>{const o=await O.mountOpening(w,lighting,new URLSearchParams(replay),home,host);return {scene:o.scene??o,dispose:async()=>o.dispose?.()}}
  const visitors=(extra={},cast)=>V.mountVisitors({scene,camera,crowd:residents,data,reduced:()=>false,compile:async()=>{},obstacles:()=>walk.blocks,ready:()=>true,...extra},cast)
  const pilot=async(extra={})=>{const p=await P.pilot('mercaderes',false);return {p,mount:()=>p.mount({scene,camera,walk,crowd:residents,lighting,reduced:()=>false,compile,...extra})}}
  const run=async(o,n)=>{for(let i=0;i<n;i++){await frames(1);o.scene.update(1/60,null)}}
  const click=(where,active)=>{[...document.querySelectorAll(where)].at(-1).click();if(document.body.classList.contains('opening-active')!==active)throw Error('No attempt after '+where)}
  const cases={
    'M01, shown':async()=>{const o=await opening(walk);await run(o,10);await o.dispose()},
    'M01, left in the middle':async()=>{const o=await opening(walk);await run(o,10);click('.clean-plaza .accept',true);await run(o,4);await o.dispose()},
    'M01, fails while mounting':()=>planned(()=>opening(failing(walk))),
    'M02, left in the middle':async()=>{localStorage.setItem(key,saved);try{const o=await opening(walk);Object.assign(walk.feet,{x:-1.5,z:-12});await run(o,4);click('.opening button',true);await run(o,3);await o.dispose()}finally{localStorage.removeItem(key);Object.assign(walk.feet,home)}},
    'residents, all four':async()=>{const v=await visitors();await v.complete;if(v.list.length!==4)throw Error('Only '+v.list.length);for(let i=0;i<6;i++){await frames(1);v.update(1/60,walk.feet)};await v.dispose()},
    'residents, fail while mounting':()=>planned(()=>visitors({scene:{add(){throw Error('planned')}}})),
    'residents, cancelled':async()=>{const v=await visitors();await v.dispose()},
    'shop, shown':async()=>{const {p,mount}=await pilot();p.onShared(data);const e=await mount();for(let i=0;i<4;i++){await frames(1);e.update(1/60)};await e.dispose()},
    'shop, fails while mounting':()=>planned(async()=>{const {p,mount}=await pilot({compile:async()=>{throw Error('planned')}});p.onShared(data);await mount()}),
    'shop, cancelled':()=>planned(async()=>{const {p,mount}=await pilot(),m=mount();m.catch(()=>{});await p.dispose();await m}),
  }
  // Materials copied from the crowd and not disposed.
  let copies=0,made=0
  for(const m of residents.materials){
    const clone=m.clone
    // The game defines it read-only, so a plain assignment would do nothing.
    Object.defineProperty(m,'clone',{value(){const c=clone.call(this);copies++;made++;const gone=()=>{copies--;c.removeEventListener('dispose',gone)};c.addEventListener('dispose',gone);return c}})
  }
  window.__mounts={
    names:Object.keys(cases),
    /** Returns how many materials were copied, to show that the counting works. */
    async repeat(name,n){made=0;for(let i=0;i<n;i++)await cases[name]();await frames(20);return made},
    count(){
      let objects=0,lights=0;scene.traverse(o=>{objects++;if(o.isLight)lights++})
      const {geometries,textures}=renderer.info.memory
      // The game's own residents come and go meanwhile, and one may walk up to the player and stand in the way.
      const own=__game.visitor.list
      return {objects,lights,geometries,textures,'copied materials':copies,elements:document.body.querySelectorAll('*').length,workers:__workers.size,
        guests:residents.guests.length+own.filter(o=>!o.shown).length,'crowd obstacles':residents.blocks.length,'player obstacles':walk.blocks.filter(b=>!own.some(o=>o.block===b)).length,
        'mission state':Number(document.body.classList.contains('opening-active'))+Number('opening' in (document.querySelector('[data-opening]')?.dataset??{}))+Number(document.body.classList.contains('conversation'))+Number(!flocks.root.visible)}
    },
  }
}
export async function mounts({root='.',webgl=false,times=20,only,log=()=>{}}={}){
  const {createServer}=await import('vite'),at=resolve(root)
  const server=await createServer({root:at,configFile:at+'/vite.config.js',plugins:[expose()],cacheDir:resolve('qa-output/ENG_10/vite-'+process.pid),server:{host:'127.0.0.1',port:0,watch:null,hmr:false},logLevel:'error'})
  await server.listen()
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),errors=[]
  try{
    const page=await browser.newPage({viewport:{width:960,height:600}}),cdp=await page.context().newCDPSession(page)
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(gl=>{
      if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
      window.__workers=new Set()
      window.Worker=class extends Worker{constructor(...a){super(...a);__workers.add(this)}terminate(){__workers.delete(this);super.terminate()}}
    },webgl)
    await page.goto(server.resolvedUrls.local[0]+'?play&quality=low',{waitUntil:'commit'})
    await page.waitForFunction(()=>window.__game?.walk.feet&&__game.residents.ready&&__game.visitor?.list.length===4,null,{timeout:180000})
    const {cityId,version,seed,missions:[m]}=JSON.parse(readFileSync(at+'/content/scenarios/arequipa.json','utf8'))
    await page.evaluate(install,JSON.stringify({cityId,version,seed,completed:[{id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}]}))
    const listeners=async()=>{let n=0;for(const target of ['window','document','document.body','__game.renderer.domElement']){const {result}=await cdp.send('Runtime.evaluate',{expression:`Object.values(getEventListeners(${target})).flat().length`,includeCommandLineAPI:true,returnByValue:true});n+=result.value}return n}
    const count=async()=>({listeners:await listeners(),...await page.evaluate(()=>__mounts.count())}),cases={}
    for(const name of only??await page.evaluate(()=>__mounts.names)){
      // The first ones may fill caches that are kept on purpose.
      await page.evaluate(n=>__mounts.repeat(n,2),name);const before=await count()
      const copied=await page.evaluate(([n,k])=>__mounts.repeat(n,k),[name,times]),after=await count()
      cases[name]={before,copied,grew:Object.fromEntries(Object.keys(after).filter(k=>after[k]!==before[k]).map(k=>[k,after[k]-before[k]]))}
      log(name,'copied',copied,JSON.stringify(cases[name].grew))
    }
    return {backend:await page.evaluate(()=>document.querySelector('canvas').dataset.backend),times,errors,cases}
  }finally{await browser.close();await server.close();rmSync(server.config.cacheDir,{recursive:true,force:true})}
}
if(process.argv[1]?.endsWith('ENG_10/mounts.mjs')){
  const f=process.argv.slice(2),root=f.find(x=>!/^(webgl|times=\d+)$/.test(x))??'.',webgl=f.includes('webgl')
  const out=await mounts({root,webgl,times:+(f.find(x=>x.startsWith('times='))?.slice(6)??20),log:console.log})
  mkdirSync('qa-output/ENG_10',{recursive:true});writeFileSync(`qa-output/ENG_10/mounts-${root==='.'?'now':'before'}-${webgl?'webgl':'webgpu'}.json`,JSON.stringify(out,null,1)+'\n')
  console.log(out.backend,out.errors)
}
