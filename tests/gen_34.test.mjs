import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from '../tools/chrome.mjs'
import {createServer,preview} from 'vite'

// GEN_34: an unavailable encounter must leave ordinary walking play.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_34/tests',logLevel:'error'})
const {pilot}=await server.ssrLoadModule('/src/generative/pilot.ts')
const R=await server.ssrLoadModule('/src/generative/launchRecovery.ts')
const {parse}=await server.ssrLoadModule('/src/residents/model.ts')
const T=await server.ssrLoadModule('three/webgpu')
await server.close()

const day=readFileSync('public/pilot/mercaderes/pack.json','utf8'),pack=JSON.parse(day)
const edit=fn=>{const p=structuredClone(pack);fn(p);return JSON.stringify(p)}
// The eight invalid packs from QA_28 B5, served in place of the Mercaderes pack.
const cases={
  futureSchema:{body:edit(p=>{p.schemaVersion=2}),kind:'incompatible',path:'/schemaVersion'},
  truncated:{body:day.slice(0,300),kind:'damaged'},
  htmlBody:{body:'<!doctype html><title>x</title>',type:'text/html',kind:'damaged'},
  notFound:{status:404,body:'missing',kind:'missing',path:'HTTP 404'},
  otherCity:{body:edit(p=>{p.cityId='cusco'}),kind:'incompatible',path:'/cityId'},
  unregisteredOutfit:{body:edit(p=>{p.records.find(r=>r.id==='keeper.pilot').outfit='keeper.poncho'}),
    kind:'incompatible',path:'/records/1/outfit'},
  movedCounter:{body:edit(p=>{p.catalog.anchors.find(a=>a.id==='shop.pilot.counter').x=1.2}),
    kind:'incompatible',path:'/anchors/shop.pilot.counter'},
  redirect:{status:302,headers:{location:'/pilot/portales/pack.json'},kind:'download'},
}
const raw=/SyntaxError|TypeError|Unexpected token|Unterminated|Expected|Unknown ID|Failed to fetch|Placement differs|Paquete mercaderes/

test('every invalid pack is classified without raw exception text, unknown names without a request',async t=>{
  globalThis.window=new EventTarget()
  t.after(()=>{delete globalThis.window})
  for(const [name,c] of Object.entries(cases)){
    t.mock.method(globalThis,'fetch',async()=>{
      // Browsers reject a redirect when fetch uses redirect:'error'.
      if(c.status===302)throw new TypeError('Failed to fetch')
      return new Response(c.body,{status:c.status??200})
    })
    const error=await pilot('mercaderes',false).then(()=>null,e=>e)
    assert.ok(error,name+' must reject')
    const f=R.describeFailure(error,'load')
    assert.equal(f.kind,c.kind,name)
    assert.equal(f.path??(f.status?'HTTP '+f.status:undefined),c.path,name)
    for(const text of [f.es,f.en,f.path??''])assert.doesNotMatch(text,raw,name)
    t.mock.restoreAll()
  }
  let requests=0
  t.mock.method(globalThis,'fetch',async()=>{requests++;throw Error('no network expected')})
  const unknown=await pilot('../other',false).then(()=>null,e=>e)
  assert.equal(requests,0)
  assert.deepEqual([R.describeFailure(unknown,'load').kind,R.describeFailure(unknown,'load').path],['unknown',undefined])
  assert.equal(R.describeFailure(Object.assign(Error('x'),{name:'TimeoutError'}),'load').kind,'download')
  assert.equal(R.describeFailure('anything','load').kind,'damaged')
  // Hostile paths and codes never reach the page.
  const odd=R.describeFailure(Object.assign(Error('<b>'),{code:'Bad Code!',at:'/a/<script>'+'x'.repeat(80)}),'load')
  assert.equal(odd.path,undefined);assert.equal(odd.code,undefined)
  assert.equal(R.describeFailure(Object.assign(Error('m'),{code:'schema',at:'/x'}),'mount').kind,'prepare')
})

test('walking starts for play, for any pilot link and for a mounted encounter only',()=>{
  const s=q=>new URLSearchParams(q)
  assert.equal(R.startsWalking(s(''),false),false)
  assert.equal(R.startsWalking(s('?quality=low'),false),false)
  assert.equal(R.startsWalking(s('?play'),false),true)
  assert.equal(R.startsWalking(s('?pilot=mercaderes'),false),true)
  assert.equal(R.startsWalking(s('?pilot'),false),true)
  assert.equal(R.startsWalking(s(''),true),true)
  assert.ok(R.readingTime(R.heading.es+' '+R.heading.en)>=20000)
  assert.equal(R.readingTime(Array(90).fill('w').join(' ')),35000)
})

test('a failed mount after validation releases objects, blockers and installs nothing',async t=>{
  const data=parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
  const materials=[new T.MeshStandardMaterial({map:new T.Texture()}),new T.MeshStandardMaterial()]
  const crowd={root:new T.Group(),meshes:[{material:materials}],blocks:[]}
  const scene=new T.Scene(),before=scene.children.length
  let installs=0,suspends=0
  const walk={install:()=>{installs++;return()=>{}},suspend:()=>{suspends++;return()=>{}},announce(){}}
  t.mock.method(globalThis,'fetch',async()=>new Response(day))
  globalThis.window=new EventTarget()
  t.after(()=>{delete globalThis.window})
  // Shared crowd assets that never load, and a compile failure after validation.
  for(const fail of ['assets','compile']){
    const p=await pilot('mercaderes',false)
    p.onShared(fail==='assets'?undefined:data)
    const error=await p.mount({scene,camera:new T.PerspectiveCamera(),walk,crowd,reduced:()=>false,
      lighting:{night:0,setNight(){throw Error('night')}},
      compile:async()=>{if(fail==='compile')throw Error('compile failed')}}).then(()=>null,e=>e)
    assert.ok(error,fail)
    assert.equal(R.describeFailure(error,'mount').kind,'prepare')
    assert.equal(scene.children.length,before)
    let named=0
    scene.traverse(o=>{if(/pilot/.test(o.name))named++})
    assert.equal(named,0)
    assert.deepEqual(crowd.blocks,[])
    assert.equal(installs,0)
    assert.equal(suspends,0)
  }
})

// ───────────────────────────── Browser ─────────────────────────────

const SEEDS={'sector-zone-arequipa/progression':'{"gen34":"sentinel"}','gen34.unrelated':'keep'}
test('invalid encounters fall back to ordinary ?play on both renderers, with and without &play',{timeout:1800000},async t=>{
  const site=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
  t.after(()=>site.close())
  const base='http://127.0.0.1:'+site.httpServer.address().port+'/'
  // One browser per renderer: keyboard input reaches only the focused page of a browser.
  const browsers={}
  for(const mode of ['gpu','gl']){
    browsers[mode]=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
    t.after(()=>browsers[mode].close())
  }
  async function visit(mode,query,c){
    const ctx=await browsers[mode].newContext({viewport:{width:960,height:600}})
    const page=await ctx.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(([gl,seeds])=>{
      if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
      for(const [k,v] of Object.entries(seeds))if(localStorage.getItem(k)===null)localStorage.setItem(k,v)
    },[mode==='gl',SEEDS])
    const pilotRequests=[]
    page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/pilot/'))pilotRequests.push(new URL(r.url()).pathname)})
    if(c?.residents)await page.route(/\/residents[^/]*\.bin$/,r=>r.fulfill({status:404,body:'missing'}))
    if(c?.body!==undefined||c?.status)await page.route('**/pilot/mercaderes/pack.json',r=>r.fulfill({status:c.status??200,
      headers:c.headers,contentType:c.type??'application/json',body:c.body??''}))
    await page.goto(base+'?quality=low&walkAudit&'+query)
    await page.waitForFunction(()=>document.querySelector('.walking .walk-toggle')?.dataset.feet||
      document.querySelector('canvas')?.dataset.residents==='ready'&&!document.body.classList.contains('walking'),null,{timeout:120000})
    const note=await page.locator('.encounter-failure p').first().waitFor({timeout:c?5000:1}).then(async()=>{
      const n=page.locator('.encounter-failure')
      return {role:await n.getAttribute('role'),live:await n.getAttribute('aria-live'),kind:await n.getAttribute('data-kind'),
        stage:await n.getAttribute('data-stage'),es:await n.locator('p[lang=es]').allTextContents(),
        en:await n.locator('p[lang=en]').allTextContents(),path:await n.locator('code').count()?await n.locator('code').textContent():null,
        text:await n.innerText()}
    },()=>null)
    const walking=await page.evaluate(()=>document.body.classList.contains('walking'))
    const feet=walking?JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet')):null
    let moved=null,pace=null
    if(walking){
      // QA_34. A busy machine lets go of the key late, so the page itself times the walk.
      await page.evaluate(()=>{const at=()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet)
        const log=window.__walk=[];let last=at()
        const look=ms=>{const f=at();if(f[0]!==last[0]||f[2]!==last[2])log.push([ms,Math.hypot(f[0]-last[0],f[2]-last[2])]);last=f;requestAnimationFrame(look)}
        requestAnimationFrame(look)})
      // The first start of a browser can stand still for a second, so hold the key until the walk is seen.
      await page.keyboard.down('w');await page.waitForFunction(()=>window.__walk.reduce((m,x)=>m+x[1],0)>.6,null,{timeout:15000}).catch(()=>{});await page.keyboard.up('w')
      // Metres per second before the player starts to run, which takes two seconds of walking.
      pace=await page.evaluate(()=>{const l=window.__walk.filter(([ms],_,all)=>ms<all[0][0]+1500)
        return l.length>1?l.slice(1).reduce((m,x)=>m+x[1],0)/(l.at(-1)[0]-l[0][0])*1000:0})
      const f=JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
      moved=Math.hypot(f[0]-feet[0],f[2]-feet[2])
    }
    const state=await page.evaluate(()=>({
      backend:document.querySelector('canvas').dataset.backend,encounter:document.querySelector('canvas').dataset.encounter??null,
      conversation:document.body.classList.contains('conversation'),prompt:document.querySelector('.explore')?.textContent??'',
      dialogs:document.querySelectorAll('dialog[open]').length,saves:Object.fromEntries(Object.entries(localStorage))}))
    // The note can be dismissed and is never focused automatically.
    let dismissed=null
    if(note){
      await page.getByRole('button',{name:'Cerrar · Close'}).click()
      dismissed=await page.locator('.encounter-failure').count()===0
    }
    await ctx.close()
    return {walking,feet,moved,pace,note,dismissed,pilotRequests,errors,...state}
  }
  const report={}
  // Each renderer runs in its own browser in parallel: 23 launches each, about 2 min alone,
  // but several times longer beside the rest of npm test.
  async function renderer(mode){
    const control=await visit(mode,'play')
    assert.equal(control.backend,mode==='gl'?'WebGL 2':'WebGPU')
    // A walk goes at 2.2 m/s. A bicycle or a jump to another place would be faster.
    assert.ok(control.walking&&control.moved>.3&&control.pace<2.6,`${mode} walked ${control.moved} m at ${control.pace} m/s`)
    assert.deepEqual(Object.keys(control.saves).filter(k=>k.startsWith('sector-zone/pilot/')),[])
    for(const [k,v] of Object.entries(SEEDS))assert.equal(control.saves[k],v)
    const tour=await visit(mode,'')
    assert.equal(tour.walking,false,'ordinary tour launch unchanged')
    assert.equal(tour.note,null)
    assert.deepEqual(tour.pilotRequests,[])
    const valid=await visit(mode,'pilot=mercaderes')
    assert.equal(valid.encounter,'active')
    assert.equal(valid.note,null)
    assert.notDeepEqual(valid.feet,control.feet,'valid encounter keeps its own spawn')
    assert.deepEqual(valid.pilotRequests,['/pilot/mercaderes/pack.json'])
    report[mode]={control,valid,cases:{}}
    const all={...cases,unknownName:{kind:'unknown',name:'unknown'},failedMount:{kind:'prepare',residents:true}}
    for(const [name,c] of Object.entries(all))for(const play of [false,true]){
      const query='pilot='+(c.name??'mercaderes')+(play?'&play':'')
      const r=await visit(mode,query,c)
      report[mode].cases[name+(play?'+play':'')]=r
      const label=mode+' '+query+' '+name
      assert.equal(r.backend,control.backend,label)
      assert.equal(r.walking,true,label)
      assert.deepEqual(r.feet,control.feet,label+' ordinary spawn')
      assert.ok(r.moved>.3&&r.pace<2.6,`${label} walked ${r.moved} m at ${r.pace} m/s`)
      assert.equal(r.conversation,false,label)
      assert.equal(r.dialogs,0,label)
      assert.equal(r.prompt,control.prompt,label)
      assert.equal(r.encounter,'failed-'+(name==='failedMount'?'mount':'load'),label)
      assert.deepEqual(r.pilotRequests,name==='unknownName'?[]:['/pilot/mercaderes/pack.json'],label)
      assert.deepEqual(r.saves,control.saves,label+' saves')
      assert.deepEqual(r.errors,[],label)
      assert.ok(r.note,label+' note')
      assert.deepEqual([r.note.role,r.note.live,r.note.kind],['status','polite',c.kind],label)
      assert.equal(r.note.es.length,2);assert.equal(r.note.en.length,2)
      assert.match(r.note.es[0],/Encuentro no disponible/)
      assert.match(r.note.en[0],/Encounter unavailable/)
      assert.equal(r.note.path?.split(' (')[0]??null,c.path??null,label)
      assert.doesNotMatch(r.note.text,raw,label)
      assert.equal(r.dismissed,true,label)
    }
  }
  await Promise.all(['gpu','gl'].map(renderer))
  if(process.env.GEN34_REPORT)(await import('node:fs')).writeFileSync(process.env.GEN34_REPORT,JSON.stringify(report,null,1))
})
