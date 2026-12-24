import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, rmSync } from 'node:fs'
import { createServer as listen } from 'node:net'
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { createServer, preview } from 'vite'

const root=new URL('../',import.meta.url).pathname
const ssr=await createServer({root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {frameStats}=await ssr.ssrLoadModule('/src/debug/stats.ts')
const {godMode}=await ssr.ssrLoadModule('/src/debug/god.ts')
const {checkPlacement,clearance}=await ssr.ssrLoadModule('/src/debug/placement.ts')
const {colliderCorners,colliderEdges,colliderOverlay,WALL_HEIGHT}=await ssr.ssrLoadModule('/src/debug/colliders.ts')
const {registerWalk,walkHook}=await ssr.ssrLoadModule('/src/debug/hooks.ts')
const {memoryStorage}=await ssr.ssrLoadModule('/src/debug/storage.ts')
const {collisionLayout,createTraversal,radius}=await ssr.ssrLoadModule('/src/traversal.ts')
const {portalDimensions:LAYOUT}=await ssr.ssrLoadModule('/src/portalStairs.ts')
const P=await ssr.ssrLoadModule('/src/progression/index.ts')
const {Group,BufferGeometry}=await import('three/webgpu')
// CORE_33: the ordinary game opens the café and the shop, which cut the walls and add furniture.
const {openThreshold}=await ssr.ssrLoadModule('/src/traversal.ts')
openThreshold((await ssr.ssrLoadModule('/src/interiors/cafe.ts')).furnishedCafe().threshold,(await ssr.ssrLoadModule('/src/interiors/shop.ts')).openShop().threshold)
await ssr.close()

const BLOCKS=collisionLayout(LAYOUT.bays,LAYOUT.floor).blocks
const PLAYER_KEY='sector-zone-arequipa/progression'
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<=tolerance,a+' vs '+b)
const freePort=()=>new Promise((resolve,reject)=>{
  const s=listen().once('error',reject).listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>resolve(port))})
})

// ---------- Pure modules ----------

test('frame statistics report rate, percentiles and CPU cost from a fixed ring',()=>{
  const s=frameStats(8)
  assert.deepEqual(s.summary(),{frames:0,fps:0,meanMs:0,p95Ms:0,worstMs:0,cpuMeanMs:0,cpuP95Ms:0})
  let t=1000
  s.record(t,1)
  for(const dt of [10,10,10,10,10,10,10,50]){t+=dt;s.record(t,2)}
  let r=s.summary()
  assert.equal(r.frames,8)
  near(r.meanMs,15);near(r.fps,1000/15);assert.equal(r.p95Ms,50);assert.equal(r.worstMs,50)
  assert.equal(r.cpuMeanMs,2)
  // The ring keeps only the most recent intervals and ignores time going backwards.
  for(let i=0;i<8;i++){t+=20;s.record(t,4)}
  s.record(t-5,99)
  r=s.summary()
  assert.equal(r.frames,8);assert.equal(r.meanMs,20);assert.equal(r.worstMs,20);assert.equal(r.cpuP95Ms,4)
  s.reset()
  assert.equal(s.summary().frames,0)
  s.record(5000,1)
  assert.equal(s.summary().frames,0,'the first frame after a reset only sets the clock')
  assert.throws(()=>frameStats(1),RangeError)
})

test('god mode is only a flag until a damage gate attaches',()=>{
  const god=godMode()
  assert.deepEqual(god.status(),{enabled:false,protecting:false,gates:[]})
  god.set(true)
  assert.deepEqual(god.status(),{enabled:true,protecting:false,gates:[]})
  const calls=[]
  const detach=god.attach({id:'player-health',setInvulnerable:on=>calls.push(on)})
  assert.deepEqual(calls,[true],'a gate receives the current state on attach')
  assert.deepEqual(god.status(),{enabled:true,protecting:true,gates:['player-health']})
  assert.throws(()=>god.attach({id:'player-health',setInvulnerable(){}}),/already attached/)
  assert.throws(()=>god.attach({id:3}),TypeError)
  god.set(false);god.set(true)
  detach();detach()
  assert.deepEqual(calls,[true,false,true,false],'detach restores vulnerability once')
  assert.deepEqual(god.status(),{enabled:true,protecting:false,gates:[]})
})

test('placement accepts built Part spawns and refuses tunnels, colliders and wrong floors',()=>{
  for(const part of [1,2,3,4]){
    const r=checkPlacement(P.DEFAULT_SPAWNS[part],LAYOUT)
    assert.ok(r.ok,'Part '+part+' '+JSON.stringify(r))
    near(r.y,P.DEFAULT_SPAWNS[part].y,1e-9)
    assert.ok(r.clearance>=radius)
  }
  assert.equal(checkPlacement(P.DEFAULT_SPAWNS[5],LAYOUT).reason,'below-ground')
  assert.equal(checkPlacement({x:0,y:.055,z:0},LAYOUT).reason,'blocked','fountain basin chain')
  assert.equal(checkPlacement({x:0,y:.43,z:35},LAYOUT).reason,'off-floor')
  assert.equal(checkPlacement({x:NaN,y:0,z:0},LAYOUT).reason,'invalid')
  near(clearance(0,0,BLOCKS),0)
})

test('collider edges come from traversal blocks and use its exact transform',()=>{
  assert.ok(BLOCKS.length>100)
  for(const b of BLOCKS){
    const corners=colliderCorners(b)
    assert.equal(corners.length,8)
    for(const [x,y,z] of corners){
      const dx=x-b.x,dz=z-b.z
      const u=b.c*dx-b.s*dz,v=b.s*dx+b.c*dz
      near(Math.abs(u),b.w,1e-9);near(Math.abs(v),b.d,1e-9)
      assert.ok(y===0 || y===(Number.isFinite(b.top)?b.top:WALL_HEIGHT))
    }
  }
  assert.equal(colliderEdges(BLOCKS).length,BLOCKS.length*24*3)
})

test('collider overlay reads blocks without changing them and disposes on hide',()=>{
  const parent=new Group()
  const before=JSON.stringify(BLOCKS)
  const overlay=colliderOverlay(parent,()=>BLOCKS)
  let disposed=0
  const original=BufferGeometry.prototype.dispose
  BufferGeometry.prototype.dispose=function(){disposed++;return original.call(this)}
  try{
    for(let round=0;round<2;round++){
      assert.equal(overlay.toggle(true),true)
      const group=parent.children[0]
      assert.equal(parent.children.length,1)
      assert.equal(overlay.count,BLOCKS.length)
      assert.equal(overlay.show(),group,'showing again reuses the overlay')
      const vertices=group.children.reduce((n,c)=>n+c.geometry.attributes.position.count,0)
      assert.equal(vertices,BLOCKS.length*24)
      assert.equal(overlay.toggle(false),false)
      assert.equal(parent.children.length,0)
      assert.equal(group.children.length,0)
      assert.equal(overlay.count,0)
    }
    overlay.hide()
  }finally{BufferGeometry.prototype.dispose=original}
  assert.equal(disposed,4,'two geometries per show, each disposed once')
  assert.equal(JSON.stringify(BLOCKS),before)
})

test('overlay follows the live floor in both directions without rebuilding every frame',()=>{
  for(const edge of collisionLayout(LAYOUT.bays,LAYOUT.floor).galleries){
    const s=edge.stair
    const p=createTraversal(LAYOUT.bays,LAYOUT.floor,edge.world(s.x-s.lane,s.middle+.45))
    const parent=new Group(),overlay=colliderOverlay(parent,()=>p.blocks)
    let last=overlay.show()
    for(const direction of [-1,1]){
      p.stop()
      for(let i=0;i<30;i++){
        p.step(1/60,direction*Math.sin(edge.yaw),direction*Math.cos(edge.yaw),true)
        overlay.show()
      }
      const current=overlay.show()
      assert.equal(current.position.y,direction<0?LAYOUT.floor:0)
      assert.equal(last.children.length,0)
      assert.equal(parent.children.length,1)
      assert.equal(current,overlay.show())
      assert.equal(current.children.reduce((n,c)=>n+c.geometry.attributes.position.count,0),p.blocks.length*24)
      last=current
    }
    overlay.hide()
  }
})

test('debug progression storage is memory only and isolated from the player key',()=>{
  const storage=memoryStorage()
  const session=P.createProgression({storage,config:{storageKey:'sector-zone-arequipa/progression/debug'}})
  for(const part of [3,5,2])session.jumpTo(part)
  session.newGame();session.jumpTo(4)
  assert.equal(storage.size,1)
  assert.equal(storage.getItem(PLAYER_KEY),null)
  assert.equal(JSON.parse(storage.getItem('sector-zone-arequipa/progression/debug')).part,4)
  const hook={player:undefined,release(){},place:()=>({x:0,y:0,z:0})}
  registerWalk(hook)
  assert.equal(walkHook(),hook)
})

test('Arequipa entry and walk.ts reach the toolkit only behind import.meta.env.DEV',()=>{
  const main=readFileSync(root+'src/cities/arequipa/start.ts','utf8'),walk=readFileSync(root+'src/walk.ts','utf8')
  assert.doesNotMatch(main,/import[^(]*from '\.\.\/\.\.\/debug/,'no static debug import in Arequipa entry')
  assert.equal(main.match(/import\('\.\.\/\.\.\/debug'\)/g)?.length,1)
  const block=main.slice(main.indexOf('if(import.meta.env.DEV){'))
  assert.ok(block.indexOf("import('../../debug')")>0 && block.indexOf("import('../../debug')")<block.indexOf('\n  }\n'),'dynamic import inside the DEV block')
  assert.match(walk,/import \{ registerWalk \} from '\.\/debug\/hooks'/)
  assert.equal(walk.match(/registerWalk\(/g)?.length,1)
  assert.match(walk,/if\(import\.meta\.env\.DEV\)registerWalk\(/)
  for(const file of readdirSync(root+'src/debug').filter(f=>f.endsWith('.ts'))){
    const source=readFileSync(root+'src/debug/'+file,'utf8')
    assert.doesNotMatch(source,/localStorage\.|sessionStorage\.|requestAnimationFrame\(|setInterval\(/,file)
  }
})

// ---------- Production build ----------

const SENTINELS=['__aqpDebug','aqp-debug','Depuración','installDebug','debug-colliders','debugFloor','registerWalk','progression/debug','Backquote','Modo dios']

test('production bundle and runtime contain no debug toolkit',async t=>{
  const outDir=root+'qa-output/QA_04/test-dist'
  rmSync(outDir,{recursive:true,force:true})
  // Build in a child process without NODE_ENV, as npm run build does. This process already started a dev server.
  const env={...process.env}
  delete env.NODE_ENV
  execFileSync(process.execPath,[root+'node_modules/vite/bin/vite.js','build','--outDir',outDir,'--emptyOutDir','--logLevel','error'],{cwd:root,env,stdio:'pipe'})
  const files=readdirSync(outDir+'/assets')
  assert.ok(!files.some(f=>/debug|hooks|stats|colliders|placement/i.test(f)),files.join(' '))
  for(const file of [...files.filter(f=>/\.(js|css)$/.test(f)).map(f=>outDir+'/assets/'+f),outDir+'/index.html']){
    const text=readFileSync(file,'utf8')
    for(const s of SENTINELS)assert.ok(!text.includes(s),s+' in '+file.slice(root.length))
  }
  const server=await preview({root,logLevel:'silent',build:{outDir},preview:{host:'127.0.0.1',port:await freePort(),strictPort:true}})
  t.after(()=>server.close())
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'?play&walkAudit')
  await page.waitForFunction(()=>document.body.classList.contains('walking') && document.querySelector('.walk-toggle')?.dataset.feet,null,{timeout:120000})
  const feet=()=>page.evaluate(()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet))
  for(let i=0;i<2;i++)await page.keyboard.press('Backquote')
  assert.equal(await page.evaluate(()=>[document.querySelectorAll('.aqp-debug,.aqp-debug-hud,style[data-aqp-debug]').length,
    typeof window.__aqpDebug,Object.keys(window).filter(k=>/debug/i.test(k)).length].join()),'0,undefined,0')
  // Gameplay input still works after the backtick: nothing intercepts keys in production.
  const start=await feet()
  await page.keyboard.down('KeyW');await page.waitForTimeout(500);await page.keyboard.up('KeyW')
  const end=await feet()
  assert.ok(Math.hypot(end[0]-start[0],end[2]-start[2])>.2,'player moves')
  assert.deepEqual(errors,[])
})

// ---------- Development runtime ----------

// Track window and document listeners, including AbortSignal removal.
function trackListeners(){
  const live=new Map()
  const add=EventTarget.prototype.addEventListener,remove=EventTarget.prototype.removeEventListener
  const key=(target,type,options)=>(target===window?'window':'document')+':'+type+':'+(typeof options==='boolean'?options:!!options?.capture)
  EventTarget.prototype.addEventListener=function(type,fn,options){
    if((this===window || this===document) && fn && !options?.signal?.aborted){
      const k=key(this,type,options)
      if(!live.has(k))live.set(k,new Set())
      const set=live.get(k)
      if(!set.has(fn)){
        set.add(fn)
        options?.signal?.addEventListener('abort',()=>set.delete(fn),{once:true})
      }
    }
    return add.call(this,type,fn,options)
  }
  EventTarget.prototype.removeEventListener=function(type,fn,options){
    if(this===window || this===document)live.get(key(this,type,options))?.delete(fn)
    return remove.call(this,type,fn,options)
  }
  window.__listeners=()=>{let n=0;for(const s of live.values())n+=s.size;return n}
  window.__actions=[]
  addEventListener('DOMContentLoaded',()=>document.querySelector('canvas')?.addEventListener('plaza-action',e=>window.__actions.push(e.detail.action+(e.detail.pressed?'+':'-'))))
}

async function devSession(t,{webgl=false,touch=false}={}){
  const port=await freePort()
  const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false}})
  await server.listen()
  t.after(()=>server.close())
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const context=await browser.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'}:{viewport:{width:960,height:540}})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(trackListeners)
  await page.addInitScript(([key,value])=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,value)},[PLAYER_KEY,P.encodeCheckpoint(3)])
  if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(`http://127.0.0.1:${port}/?play&walkAudit`)
  await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
  const api=(fn,arg)=>page.evaluate(([fn,arg])=>window.__aqpDebug[fn](arg),[fn,arg])
  const where=async()=>(await api('state')).player
  const moved=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  return {page,errors,api,where,moved}
}

async function settle(where,page){
  // Wait for braking to finish, then require the position to hold still.
  await page.waitForTimeout(700)
  const a=await where();await page.waitForTimeout(300);const b=await where()
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-3,'no stuck movement '+JSON.stringify([a,b]))
  return b
}

for(const webgl of [false,true]){
  test(`debug menu, Part jumps, tools and hooks on ${webgl?'WebGL 2 fallback':'default renderer'}`,async t=>{
    const {page,errors,api,where,moved}=await devSession(t,{webgl})
    const storage=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())+JSON.stringify(Object.entries(sessionStorage).sort()))
    const saved=await storage()
    assert.match(saved,/"sector-zone-arequipa\/progression"/)
    const state=await api('state')
    console.log('# backend',state.renderer.backend,'navigator.gpu',await page.evaluate(()=>!!navigator.gpu))
    assert.ok(['WebGPU','WebGL 2'].includes(state.renderer.backend))
    if(webgl)assert.equal(state.renderer.backend,'WebGL 2')
    assert.deepEqual([state.menu.open,state.god.enabled,state.colliders.visible,state.perf.visible],[false,false,false,false])
    const listeners=await page.evaluate(()=>window.__listeners())

    for(let round=0;round<2;round++){
      // Open: the game sees neither keys nor clicks.
      await page.keyboard.press('Backquote')
      assert.equal(await page.locator('.aqp-debug').isVisible(),true)
      assert.equal(await page.evaluate(()=>document.activeElement?.closest('.aqp-debug')!==null),true,'focus moves into the menu')
      let at=await where()
      await page.evaluate(()=>{window.__actions.length=0})
      // Focus inside the menu: keys stop at the panel.
      await page.keyboard.down('KeyW');await page.keyboard.down('ShiftLeft');await page.waitForTimeout(300)
      await page.keyboard.up('ShiftLeft');await page.keyboard.up('KeyW')
      // Focus outside the menu: the window capture listener blocks keys.
      await page.evaluate(()=>document.activeElement.blur())
      await page.keyboard.down('KeyW');await page.keyboard.down('KeyD');await page.waitForTimeout(300)
      await page.keyboard.up('KeyD');await page.keyboard.up('KeyW')
      for(const key of ['Space','KeyE','KeyP','KeyC'])await page.keyboard.press(key)
      await page.mouse.click(700,300)
      assert.ok(moved(at,await where())<1e-6,'no movement while open')
      assert.deepEqual(await page.evaluate(()=>window.__actions),[])
      assert.deepEqual(await page.evaluate(()=>[document.pointerLockElement,document.querySelector('.walk-pause').open]),[null,false])

      // Part jumps through the menu buttons.
      for(const part of [1,2,3,4,5]){
        await page.click(`.aqp-debug [data-part="${part}"]`)
        const s=await api('state')
        assert.equal(s.progression.part,part)
        assert.equal(s.location.placeable,part<5)
        const spawn=P.DEFAULT_SPAWNS[part<5?part:4]
        near(s.player.yaw,spawn.yaw,1e-4)
        near(s.player.x,spawn.x,1e-4);near(s.player.z,spawn.z,1e-4);near(s.player.y,spawn.y,1e-4)
      }
      assert.match(await page.locator('.aqp-debug .state').innerText(),/no disponible · Túneles sin construir/)
      // ENV_46: place buttons move the player onto the walkable floor without
      // touching progression, as the Part buttons do.
      const places=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.aqp-debug [data-place]')].map(b=>[b.dataset.place,b.textContent])))
      assert.deepEqual(places,{pasaje:'Pasaje de la Catedral',calle:'Calle San Francisco',plaza:'Plaza San Francisco',catalina:'Calle Santa Catalina',monasterio:'Monasterio de Santa Catalina',compania:'La Compañía',jerusalen:'Calle Jerusalén',grau:'Calle Puente Grau',ayacucho:'Jerusalén y Puente Grau',puente:'Puente Grau',villalba:'Calle Villalba',marina:'Avenida La Marina',bolivar:'Zela y Simón Bolívar',ugarteoeste:'Ugarte y Simón Bolívar',casamoral:'Casa del Moral',agustin:'San Agustín',cruzverde:'Cruz Verde',bolognesi:'Calle Puente Bolognesi',marinasur:'La Marina sur',bajada:'Bajada Ugarte',bajadamoral:'Bajada Moral',bajadaagustin:'Bajada San Agustín',estacion:'Estación de servicio',puentebolognesi:'Puente Bolognesi',bici:'Bici'})
      const targets={pasaje:[0,-120.75],calle:[67.7,-200],plaza:[44,-440],catalina:[-56,-131],monasterio:[-54,-299],compania:[63,44],jerusalen:[187,-184.6],grau:[6.5,-554.5],ayacucho:[195.5,-557],puente:[-372,-555.5],marina:[-389.5,-512],bolivar:[-173.5,-487],ugarteoeste:[-173.5,-289],casamoral:[-156,-191.5],agustin:[-162,-68.5],cruzverde:[-252,-49.5],bolognesi:[-72,54.5],marinasur:[-489,20],bajada:[-252,-311],bajadamoral:[-252,-190.6],bajadaagustin:[-262,-68.8],estacion:[-416.5,-72.5],puentebolognesi:[-480,54.6],bici:[-26.45,-37.9]}
      for(const [key,[x,z]] of Object.entries(targets)){
        await page.click(`.aqp-debug [data-place="${key}"]`)
        const after=await api('state')
        assert.equal(after.progression.part,5)
        near(after.player.x,x,1e-4);near(after.player.z,z,1e-4)
        if(key==='catalina')near(after.player.y,-.598,.002)
        else if(key==='monasterio')near(after.player.y,-.037,.01)
        else if(key==='ugarteoeste')near(after.player.y,-.072,.01)
        else if(key==='casamoral')near(after.player.y,-.30,.12)
        else if(key==='agustin')near(after.player.y,-.553,.02)
        else if(key==='cruzverde')near(after.player.y,-.61,.02)
        else if(key==='bolognesi')near(after.player.y,-.044,.02)
        else if(key==='marinasur')near(after.player.y,-19.209,.02)
        else if(key==='puentebolognesi')near(after.player.y,-11.782,.02)
        else if(key==='estacion')assert.ok(after.player.y< -12 && after.player.y> -19,key+' floor '+after.player.y)
        else if(key==='bajadamoral'||key==='bajadaagustin')near(after.player.y,-.62,.35)
        else if(key==='marina')assert.ok(after.player.y< -10 && after.player.y> -14,key+' floor '+after.player.y)
        else assert.ok(after.player.y>-.05 && after.player.y<3,key+' floor '+after.player.y)
        assert.match(await page.locator('.aqp-debug output').innerText(),/trasladado/)
        const r=await api('go',key)
        assert.equal(r.placed,true,JSON.stringify(r))
        near(r.placement.y,after.player.y,.01)
      }
      await page.click('.aqp-debug [data-act="retry"]')
      assert.equal((await api('state')).progression.part,5)
      await page.click('.aqp-debug [data-act="reset"]')
      let s=await api('state')
      assert.deepEqual([s.progression.part,s.progression.objective,s.player.x,s.player.z],[1,'find-vendor',0,35])
      // Validated story events reach the debug session only.
      assert.equal((await api('dispatch',{type:'vendor-found'})).status,'applied')
      assert.equal((await api('dispatch',{type:'vendor-found'})).status,'duplicate')
      assert.equal((await api('dispatch',{type:'keydown',key:'e'})).reason,'malformed')

      // God mode flag, then a fake gate.
      await page.click('.aqp-debug [data-tool="god"]')
      s=await api('state')
      assert.deepEqual(s.god,{enabled:true,protecting:false,gates:[]})
      assert.match(await page.locator('.aqp-debug .god').innerText(),/sin efecto/)
      const gate=await page.evaluate(()=>{
        window.__gate=[];window.__detach=window.__aqpDebug.attachDamageGate({id:'test-health',setInvulnerable:on=>window.__gate.push(on)})
        return [window.__aqpDebug.state().god,window.__gate]
      })
      assert.deepEqual(gate,[{enabled:true,protecting:true,gates:['test-health']},[true]])
      await page.evaluate(()=>window.__detach())
      await page.click('.aqp-debug [data-tool="god"]')
      assert.deepEqual((await api('state')).god,{enabled:false,protecting:false,gates:[]})

      // Performance overlay.
      await page.click('.aqp-debug [data-tool="perf"]')
      await page.waitForFunction(()=>window.__aqpDebug.perf().frames>=20,null,{timeout:30000})
      await page.waitForFunction(()=>/fps/.test(document.querySelector('.aqp-debug-hud').textContent),null,{timeout:5000})
      const perf=await api('perf')
      assert.ok(perf.fps>0 && perf.meanMs>0 && perf.p95Ms>=perf.meanMs*.5 && perf.cpuMeanMs>0 && perf.drawCalls>0,JSON.stringify(perf))
      assert.equal(perf.headless,true)
      await page.click('.aqp-debug [data-tool="perf"]')
      assert.equal(await page.locator('.aqp-debug-hud').isVisible(),false)

      // Collider overlay from the live traversal, released on hide.
      // Measure after two quiet frames so streaming or newly visible scenery is already counted.
      // The residents of GEN_53 arrive one by one after the crowd and bring geometry of their own.
      await page.waitForFunction(()=>window.__visitors?.length===4,null,{timeout:30000})
      // Someone who walks into view for the first time also counts. That spoils
      // one attempt, while geometry left behind by the overlay spoils them all.
      const counts=n=>page.waitForFunction(n=>window.__aqpDebug.perf().geometries===n,n,{timeout:3000}).then(()=>true,()=>false)
      const tries=[]
      for(let clean=false;!clean;){
        await page.waitForTimeout(300)
        const baseline=(await api('perf')).geometries
        await page.click('.aqp-debug [data-tool="colliders"]')
        // Each of the four visitors is an obstacle too while standing near the player.
        const more=(await api('state')).colliders.count-BLOCKS.length
        assert.ok(more>=0&&more<=4,`${more} blocks more than the layout`)
        const shown=await counts(baseline+2)
        await page.click('.aqp-debug [data-tool="colliders"]')
        clean=await counts(baseline) && shown
        tries.push(baseline+' then '+(await api('perf')).geometries)
        assert.ok(clean || tries.length<5,'geometries before and after the overlay: '+tries.join(', '))
      }
      assert.deepEqual((await api('state')).colliders,{visible:false,count:0})

      // Escape closes the menu without leaving walk mode.
      await page.keyboard.press('Escape')
      s=await api('state')
      assert.deepEqual([s.menu.open,s.walking],[false,true])
      assert.equal(await page.evaluate(()=>window.__listeners()),listeners,'no listeners added by a round')

      // Closed: input reaches the game once per press and nothing stays held.
      at=await settle(where,page)
      await page.evaluate(()=>{window.__actions.length=0})
      await page.keyboard.down('KeyW');await page.waitForTimeout(500);await page.keyboard.up('KeyW')
      assert.ok(moved(at,await where())>.2,'player walks after closing')
      assert.deepEqual(await page.evaluate(()=>window.__actions),['forward+','forward-'])
      await settle(where,page)
      // Hold W while opening the menu, release while it is open: nothing sticks.
      await page.keyboard.down('KeyW');await page.waitForTimeout(150)
      await page.keyboard.press('Backquote');await page.keyboard.up('KeyW')
      await settle(where,page)
      await page.keyboard.press('Backquote')
      await settle(where,page)
      assert.deepEqual(await api('defaults').then(s=>[s.menu.open,s.god.enabled,s.colliders.visible,s.perf.visible]),[false,false,false,false])
    }

    // The pause dialog keeps priority: the menu stays closed until play resumes.
    await page.keyboard.press('KeyP')
    assert.equal((await api('state')).paused,true)
    await page.keyboard.press('Backquote')
    assert.equal(await page.locator('.aqp-debug').isVisible(),false)
    await page.keyboard.press('KeyP')
    assert.equal((await api('state')).paused,false)

    // Repeatable inspection: the same jump gives the same state.
    const a=await page.evaluate(()=>{window.__aqpDebug.jump(3);return JSON.stringify(window.__aqpDebug.state())})
    const b=await page.evaluate(()=>{window.__aqpDebug.reset();window.__aqpDebug.jump(3);return JSON.stringify(window.__aqpDebug.state())})
    assert.equal(a,b)
    const counts=await api('counts')
    assert.deepEqual([counts.opened,counts.closed],[4,4])
    assert.ok(counts.keysBlocked>=6 && counts.pointersBlocked>=2,JSON.stringify(counts))
    assert.equal(await storage(),saved,'player checkpoint and storage untouched')

    // Dispose removes exactly the toolkit's own listeners, DOM and global.
    await page.evaluate(()=>window.__aqpDebug.dispose())
    assert.equal(await page.evaluate(()=>window.__listeners()),listeners-10)
    assert.equal(await page.evaluate(()=>[document.querySelectorAll('.aqp-debug,.aqp-debug-hud,style[data-aqp-debug]').length,typeof window.__aqpDebug].join()),'0,undefined')
    await page.keyboard.press('Backquote')
    const feet=auditFeet(page)
    const at=await settle(feet,page)
    await page.keyboard.down('KeyW');await page.waitForTimeout(400);await page.keyboard.up('KeyW')
    assert.ok(moved(at,await feet())>.1,'game input works after dispose')
    assert.deepEqual(errors,[])
  })
}

// Position from the existing ?walkAudit attribute, which works without the toolkit.
const auditFeet=page=>async()=>{
  const [x,y,z]=await page.evaluate(()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet))
  return {x,y,z}
}

test('touch joystick and reduced motion keep working, and the open menu blocks touch input',async t=>{
  const {page,errors,api,where,moved}=await devSession(t,{touch:true})
  assert.deepEqual(await page.evaluate(()=>[matchMedia('(prefers-reduced-motion: reduce)').matches,matchMedia('(pointer: coarse)').matches]),[true,true])
  const client=await page.context().newCDPSession(page)
  const box=await page.locator('.walk-hud .pad').boundingBox()
  const cx=box.x+box.width/2,cy=box.y+box.height/2
  async function drag(){
    const before=await where()
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]})
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx,y:cy-30,id:1}]})
    await page.waitForTimeout(600)
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    const after=await settle(where,page)
    return moved(before,after)
  }
  for(let round=0;round<2;round++){
    assert.ok(await drag()>.2,'joystick walks with the menu closed')
    assert.equal(await api('open'),true)
    assert.ok(await drag()<1e-6,'joystick blocked while the menu is open')
    assert.equal(await api('close'),false)
    const r=await api('jump',round?3:2)
    assert.equal(r.placed,true)
  }
  await page.evaluate(()=>window.__aqpDebug.setPerf(true))
  await page.waitForFunction(()=>window.__aqpDebug.perf().frames>=10,null,{timeout:30000})
  const perf=await api('perf')
  assert.ok(perf.meanMs>20,'touch devices pace at 30 fps: '+perf.meanMs)
  assert.deepEqual(errors,[])
})
