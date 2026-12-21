// QA_28 • Independent adoption review of the Mercaderes pilot.
//
// Run from the repository root. Each command prints JSON lines and writes one
// JSON report; it refuses to overwrite a report that already exists.
//
//   node tools/generative/pilotReview.mjs offline <out.json>
//   node tools/generative/pilotReview.mjs variant <dist> <newDist> <out.json>
//   node tools/generative/pilotReview.mjs route <previewURL> <gpu|gl|touch> <out.json> [shotsDir]
//   node tools/generative/pilotReview.mjs storage <variantPreviewURL> <out.json> [shotsDir]
//   node tools/generative/pilotReview.mjs negative <previewURL> <out.json>
//   node tools/generative/pilotReview.mjs probe <devURL> <gpu|gl> <out.json>
//   node tools/generative/pilotReview.mjs jumps <devURL> <gpu|gl> <out.json>
//   node tools/generative/pilotReview.mjs ride <devURL> <gpu|gl> <out.json>
//   node tools/generative/pilotReview.mjs cold <preURL> <previewURL> <gpu|gl> <out.json> [forward|reverse]
//   node tools/generative/pilotReview.mjs matched <preDevURL> <devURL> <gpu|gl> <out.json> [shotsDir]
//   node tools/generative/pilotReview.mjs firstride <devURL> <gpu|gl> <out.json> [repeats]
//   node tools/generative/pilotReview.mjs face <devURL> <gpu|gl> <out.json> [shotsDir]
//   node tools/generative/pilotReview.mjs jumplog <devURL> <gpu|gl> <out.json> [repeats]
//   node tools/generative/pilotReview.mjs suite <label> <devURL> <previewURL> <preURL> <preDevURL> [variantURL]
//   node tools/generative/pilotReview.mjs compare <controlDir> <fixDir> <out.json>
//
// suite runs every regression study serially into
// tasks/evidence/QA_28/regression/<label>/ (never reused), waiting while any
// other Playwright browser runs, and keeps a ledger of each step, including
// failures. compare applies the QA_28 acceptance rules to two such runs.
//
// offline and variant use Node only. The browser commands use the installed
// Chrome through playwright-core, at 960 × 600, Low quality and Math.random
// seeded with 33. Run browser commands one at a time with no other GPU work.
// probe, jumps, ride and matched need a development server: they read the
// existing development hooks (window.__aqpDebug, __camera, __residents),
// which production builds do not contain. Nothing here edits game sources.
import {readFileSync,writeFileSync,existsSync,mkdirSync,cpSync,readdirSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,relative,dirname} from 'node:path'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

const [command,...args]=process.argv.slice(2)
const sha=data=>createHash('sha256').update(data).digest('hex')
const log=value=>console.log(JSON.stringify(value))
function save(file,report){
  if(existsSync(file))throw Error('Refusing to overwrite '+file)
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file,JSON.stringify(report,null,1)+'\n')
}
const git=(...a)=>{try{return execFileSync('git',a,{encoding:'utf8'}).trim()}catch{return null}}
const stamp=()=>({revision:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain','--untracked-files=no'),
  node:process.version,date:new Date().toISOString()})

// ───────────────────────────── Node-only checks ─────────────────────────────

async function modules(){
  const {createServer}=await import('vite')
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/QA_28/vite-node',logLevel:'error'})
  const L=p=>server.ssrLoadModule('/src/'+p+'.ts')
  const m={
    validate:await L('generative/validate'),resolve:await L('generative/resolve'),
    city:await L('generative/pilotCity'),pilot:await L('generative/pilot'),
    frontage:await L('generative/adapters/frontage'),resident:await L('generative/adapters/resident'),
    bicycle:await L('generative/adapters/bicycle'),camera:await L('generative/camera/pilot'),
    mission:await L('generative/mission/pilot'),dialogue:await L('generative/dialogue/pilot'),
    route:await L('mercaderes/route'),three:await server.ssrLoadModule('three/webgpu'),
  }
  await server.close()
  return m
}

/** Every module a source file reaches through relative imports. */
function reach(entry){
  const seen=new Set()
  const visit=file=>{
    if(seen.has(file))return
    seen.add(file)
    const text=readFileSync(file,'utf8')
    for(const [statement,spec] of text.matchAll(/(?:import|export)[^'";]*?from\s*['"](\.[^'"]+)['"]/g)){
      if(/^(?:import|export)\s+type\b/.test(statement))continue
      const base=join(dirname(file),spec)
      const hit=[base,base+'.ts',base+'/index.ts'].find(p=>existsSync(p)&&statSync(p).isFile())
      if(hit&&hit.endsWith('.ts'))visit(hit)
    }
  }
  visit(entry)
  return [...seen].map(f=>relative('.',f)).sort()
}

const SYNTHETIC={
  cityId:'ciudad.prueba',capabilities:['INTERACT'],player:'jugador',follow:'seguir',
  flags:['prueba.saludo'],factions:[],climates:[],world:['calle.norte.lote4'],
  resources:[
    {kind:'material',version:1,variant:'standard',source:{type:'registered',key:'adobe'}},
    {kind:'outfit',version:1,variant:'standard',source:{type:'registered',key:'poncho.gris'}},
    {kind:'voice',version:1,variant:'standard',source:{type:'registered',key:'subtitulos'}},
  ],
}
/** The pilot's structure with every city name, coordinate, line and reward replaced. */
function syntheticPack(){
  const a=(id,x,z,yaw,extra={})=>({id,frame:'local',x,y:0,z,yaw,ground:'sample',clearanceM:.6,...extra})
  return {schemaVersion:1,generatorVersion:1,contentVersion:1,cityId:SYNTHETIC.cityId,id:'prueba.esquina',seed:4,
    requiredCapabilities:['INTERACT'],
    catalog:{player:'jugador',follow:'seguir',
      resources:[
        {id:'adobe',kind:'material',version:1,variant:'standard',source:{type:'registered',key:'adobe'}},
        {id:'poncho.gris',kind:'outfit',version:1,variant:'standard',source:{type:'registered',key:'poncho.gris'}},
        {id:'subtitulos',kind:'voice',version:1,variant:'standard',source:{type:'registered',key:'subtitulos'}}],
      anchors:[
        {id:'calle.norte.lote4',frame:'world',x:-40,y:0,z:15,yaw:0,ground:'sample',clearanceM:0},
        a('tienda.b.puerta',0,-2,0,{owner:'tienda.b'}),a('tienda.b.mostrador',1.2,-1,0,{owner:'tienda.b'}),
        a('tienda.b.poste',-2.5,-2.5,1.5708,{owner:'tienda.b'}),
        {id:'vendedora.gaze',frame:'local',owner:'vendedora',x:0,y:1.5,z:0,yaw:0,ground:'absolute',clearanceM:0}],
      factions:[],climates:[],flags:['prueba.saludo']},
    records:[
      {kind:'frontage',id:'tienda.b',family:'display',anchor:'calle.norte.lote4',seed:91,finish:'adobe'},
      {kind:'resident',id:'vendedora',anchor:'tienda.b.mostrador',family:'adult',seed:5150,outfit:'poncho.gris',voice:'subtitulos'},
      {kind:'bicycle',id:'bici.reparto',anchor:'tienda.b.poste',frame:'step',basket:'none',paint:'#335577',rideable:false},
      {kind:'camera',id:'toma.vendedora',mode:'ots',target:'vendedora.gaze',fovDegrees:48,blendSeconds:.5,fallback:'seguir'},
      {kind:'dialogue',id:'charla.b',lines:[
        {id:'l.uno',speaker:'vendedora',text:{es:'Buenas. ¿Busca algo?',en:'Hello. Looking for something?'}},
        {id:'l.dos',speaker:'jugador',text:{es:'Solo miro.',en:'Just looking.'}}]},
      {kind:'mission',id:'mision.b',start:'llegar',triggerZone:'tienda.b.puerta',weatherOverride:null,
        objectiveType:'INTERACT',unlockReward:{kind:'flag',id:'prueba.saludo'},steps:[
        {id:'llegar',on:'enter',target:'tienda.b.puerta',next:'hablar'},
        {id:'hablar',on:'interact',target:'vendedora',shot:'toma.vendedora',dialogue:'charla.b',next:'oir'},
        {id:'oir',on:'dialogueComplete',target:'charla.b',next:'fin'},
        {id:'fin',finish:true}]}]}
}
const SYNTHETIC_CASTING={cast:{portrait:'28'},fallback:'poncho.gris',wardrobe:{'poncho.gris':
  {outfit:'male_casualsuit02',shoes:'shoes02',hat:null,hair:'short02',style:'bands',top:'#e3dccb',bottom:'#6a5d4d'}}}

function attempt(fn){
  try{const value=fn();return {ok:true,value}}
  catch(e){return {ok:false,code:e.code??e.constructor?.name,at:e.at??null,detail:String(e.message).slice(0,140)}}
}

async function offline(out){
  const m=await modules()
  const {validatePack}=m.validate,{resolvePack}=m.resolve,{city,families}=m.city,{plan}=m.pilot
  const read=p=>readFileSync(p,'utf8')
  const packs=Object.fromEntries(['mercaderes','night','portales'].map(k=>[k,read('public/pilot/'+k+'/pack.json')]))
  const fingerprint=text=>{
    const p=plan(text)
    return sha(JSON.stringify({pack:p.pack,resolved:p.resolved,stock:p.shop.stock.seed,keeper:p.keeper}))
  }
  const report={...stamp(),checks:{}}
  const before=Object.fromEntries(Object.entries(packs).map(([k,t])=>[k,fingerprint(t)]))
  const policy=JSON.stringify(city)

  // 1. A second city through data alone: what validates and what can run.
  const text=JSON.stringify(syntheticPack())
  const flat=x=>-0.02
  const synthetic={}
  const v=attempt(()=>validatePack(text,SYNTHETIC))
  synthetic.validate=v.ok?{ok:true,records:v.value.records.length}:v
  const scene=v.ok?attempt(()=>resolvePack(v.value,{families,ground:flat})):{ok:false}
  synthetic.resolve=scene.ok?{ok:true,anchors:scene.value.anchors.map(a=>[a.id,+a.x.toFixed(3),+a.z.toFixed(3)])}:scene
  if(scene.ok){
    const s=scene.value,pack=v.value
    const brief=r=>r.ok?{ok:true}:r
    synthetic.adapters={
      frontage:brief(attempt(()=>m.frontage.bindFrontage(s))),
      resident:(r=>r.ok?{ok:true,worn:r.value.outfit.worn,portrait:r.value.portrait}:r)(
        attempt(()=>m.resident.bindResident(pack,s,'vendedora',SYNTHETIC_CASTING,{gaze:true}))),
      bicycle:brief(attempt(()=>m.bicycle.pilotBicycle(s))),
      camera:(r=>r.ok?{ok:r.value!==null,returned:r.value===null?'null':'shot'}:r)(attempt(()=>{
        const shot=m.camera.conversation(new m.three.PerspectiveCamera(),s,[],{suspend:()=>()=>{},reducedMotion:false})
        shot?.complete()
        return shot
      })),
      mission:(r=>r.ok?{ok:true,state:r.value}:r)(attempt(()=>{
        const store=new Map()
        const ledger=m.mission.pilotLedger({getItem:k=>store.get(k)??null,setItem:(k,x)=>store.set(k,x)})
        let req
        const o=m.mission.pilotObjective(pack,ledger,r=>{req=r;return()=>{}})
        o.dispatch({type:'enter',zone:'tienda.b.puerta'})
        o.dispatch({type:'interact',actor:'vendedora'})
        o.dispatch({type:'dialogueComplete',dialogue:'charla.b',attempt:req.attempt})
        return {...o.state(),keys:[...store.keys()]}
      })),
      dialogue:(r=>r.ok?{ok:true,shown:r.value}:r)(attempt(()=>{
        const shown=[]
        const s=m.dialogue.exchange(pack,{dialogue:'charla.b',attempt:Symbol()},{label:x=>x,dispatch:()=>{}},l=>shown.push(l.text),()=>{})
        s.advance('l.uno');s.dispose()
        return shown
      })),
      hostPlan:brief(attempt(()=>plan(text))),
    }
  }
  synthetic.hostSelection=await m.pilot.pilot('prueba.esquina',false).then(()=>({ok:true}),e=>({ok:false,detail:e.message}))
  const graph=Object.fromEntries(['validate','resolve','identity','session','resources','mission/pilot','dialogue/pilot',
    'camera/pilot','adapters/resident','adapters/frontage','adapters/bicycle','pilot','pilotCity'].map(k=>{
    const files=reach('src/generative/'+k+'.ts')
    return [k,files.filter(f=>/mercaderes|plaza|pilotCity|walk|traversal|vehicles|follow/.test(f)&&f!=='src/generative/'+k+'.ts')]
  }))
  synthetic.cityModules=graph
  report.checks.synthetic=synthetic

  // 2. The pilot afterwards: identical plans and an untouched policy.
  const after=Object.fromEntries(Object.entries(packs).map(([k,t])=>[k,fingerprint(t)]))
  report.checks.restore={before,after,same:JSON.stringify(before)===JSON.stringify(after),policyUnchanged:JSON.stringify(city)===policy}

  // 3. Malformed and incompatible content, one change each, rejected by plan() before any actor exists.
  const day=packs.mercaderes,obj=JSON.parse(day)
  const edit=fn=>{const p=structuredClone(obj);fn(p);return JSON.stringify(p)}
  const rec=(p,id)=>p.records.find(r=>r.id===id)
  const negatives={
    truncated:day.slice(0,400),
    htmlBody:'<!doctype html><title>404</title>',
    empty:'',
    duplicateKey:day.replace('"seed":33','"seed":33,"seed":23'),
    futureSchema:edit(p=>{p.schemaVersion=2}),
    otherCity:edit(p=>{p.cityId='cusco'}),
    unknownCapability:edit(p=>{p.requiredCapabilities=['COMBAT']}),
    unregisteredOutfit:edit(p=>{rec(p,'keeper.pilot').outfit='keeper.poncho'}),
    uninstalledResource:edit(p=>{p.catalog.resources.push({id:'keeper.poncho',kind:'outfit',version:1,variant:'standard',source:{type:'registered',key:'keeper.poncho'}})}),
    remoteAsset:edit(p=>{p.catalog.resources.push({id:'clip.a',kind:'clip',version:1,variant:'standard',source:{type:'local',path:'https://x.y/a.ogg',attribution:'a',license:'b'}})}),
    uppercasePaint:edit(p=>{rec(p,'bike.pilot').paint='#A3402B'}),
    fovOutOfRange:edit(p=>{rec(p,'shot.keeper').fovDegrees=12}),
    renamedShot:edit(p=>{rec(p,'shot.keeper').id='shot.close';p.records.find(r=>r.kind==='mission').steps.find(s=>s.shot).shot='shot.close'}),
    movedCounter:edit(p=>{p.catalog.anchors.find(a=>a.id==='shop.pilot.counter').x=1.2}),
    missingReplyTarget:edit(p=>{p.records.find(r=>r.kind==='mission').steps[2].target='talk.other'}),
    weatherOverride:edit(p=>{p.catalog.climates=['sunrise'];p.records.find(r=>r.kind==='mission').weatherOverride='sunrise'}),
    rewardNotInstalled:edit(p=>{p.catalog.flags=['pilot.other'];p.records.find(r=>r.kind==='mission').unlockReward.id='pilot.other'}),
    extraRecord:edit(p=>{p.records.push({...rec(p,'talk.keeper'),id:'talk.extra',lines:[{...rec(p,'talk.keeper').lines[0],id:'line.extra'}]})}),
    longLine:edit(p=>{rec(p,'talk.keeper').lines[0].text.es='a'.repeat(281)}),
    oversized:day.replace('}',',"pad":"'+'x'.repeat(1024*1024)+'"}'),
    unknownField:edit(p=>{rec(p,'keeper.pilot').script='alert(1)'}),
    gestureOnPlayer:edit(p=>{rec(p,'talk.keeper').lines[1].gesture='wave'}),
    heightlessGaze:edit(p=>{p.catalog.anchors.find(a=>a.id==='keeper.pilot.gaze').y=1.9}),
  }
  report.checks.negatives=Object.fromEntries(Object.entries(negatives).map(([k,t])=>{
    const r=attempt(()=>plan(t))
    return [k,r.ok?{ok:true}:r]
  }))

  // 4. Save keys: one per city, pack, revision and mission. The ledger never touches other keys.
  const ledgerKeys={}
  for(const [k,t] of Object.entries(packs)){
    const p=plan(t).pack
    const store=new Map([['sector-zone-arequipa/progression','{"sentinel":1}']])
    const ledger=m.mission.pilotLedger({getItem:x=>store.get(x)??null,setItem:(x,y)=>store.set(x,y)})
    let req
    const o=m.mission.pilotObjective(p,ledger,r=>{req=r;return()=>{}})
    o.dispatch({type:'enter',zone:'shop.pilot.entry'});o.dispatch({type:'interact',actor:'keeper.pilot'})
    o.dispatch({type:'skip',dialogue:'talk.keeper',attempt:req.attempt})
    ledgerKeys[k]={keys:[...store.keys()],progressionUntouched:store.get('sector-zone-arequipa/progression')==='{"sentinel":1}',reward:o.state().reward}
  }
  const variant=readFileSync('tasks/evidence/QA_28/variant.json','utf8')
  const vp=attempt(()=>plan(JSON.stringify(validatePack(variant,city))))
  report.checks.variantPlan=vp.ok?{ok:true,contentVersion:vp.value.pack.contentVersion,stock:vp.value.shop.stock.seed,
    outfit:vp.value.keeper.outfit.worn}:vp
  report.checks.ledgerKeys=ledgerKeys

  // 5. Static facts a designer meets: authored line gestures and labels reach the host?
  const host=readFileSync('src/generative/pilot.ts','utf8')
  report.checks.hostCoupling={
    lineGestureForwarded:/gesture\s*:/.test(host.slice(host.indexOf('showDialogue('))),
    hardCodedLabels:[...host.matchAll(/'(Tú|Comerciante)'/g)].map(x=>x[1]),
    selectableSlots:(host.match(/\[('',)?'mercaderes','portales'\]/)||[''])[0],
    scenarioOverridesUsed:/scenario\s*:/.test(host),
    compilerCliCity:/gen03\/cities\.json/.test(readFileSync('tools/generative/compile.mjs','utf8')),
  }
  for(const [k,x] of Object.entries(report.checks))log({check:k,...(typeof x==='object'?x:{value:x})})
  save(out,report)
}

// ──────────────────────────── Data-only variant ────────────────────────────

async function variant(dist,next,out){
  const {prepare}=await import('./compile.mjs')
  const {createServer}=await import('vite')
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/QA_28/vite-node',logLevel:'error'})
  const {city}=await server.ssrLoadModule('/src/generative/pilotCity.ts')
  await server.close()
  if(existsSync(next))throw Error('Choose an unused directory for the variant build')
  const {files,manifest}=prepare('tasks/evidence/QA_28/variant.json',city)
  cpSync(dist,next,{recursive:true})
  // Deploy the content pack into the existing selectable slot. No engine file changes.
  for(const [name,data] of files)writeFileSync(join(next,'pilot/portales',name),data)
  const list=d=>{
    const all=[]
    const walk=p=>{for(const e of readdirSync(p,{withFileTypes:true})){const f=join(p,e.name);e.isDirectory()?walk(f):all.push(relative(d,f))}}
    walk(d)
    return all.sort()
  }
  const a=list(dist),b=list(next)
  assert.deepEqual(a,b)
  const changed=b.filter(f=>sha(readFileSync(join(dist,f)))!==sha(readFileSync(join(next,f))))
  const report={...stamp(),source:'tasks/evidence/QA_28/variant.json',manifest,
    packBytes:Buffer.byteLength(files.get('pack.json')),changed,
    engineIdentical:changed.every(f=>f.startsWith('pilot/portales/')),files:b.length}
  log(report)
  save(out,report)
}

// ───────────────────────────── Browser helpers ─────────────────────────────

async function launch(){
  const {chromium}=await import('playwright-core')
  return chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
}
async function open(browser,mode,{context,storage}={}){
  const touch=mode==='touch'
  const ctx=context??await browser.newContext({viewport:touch?{width:844,height:390}:{width:960,height:600},
    hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
  const page=await ctx.newPage()
  const errors=[],warnings=[]
  page.on('pageerror',e=>errors.push(e.message.slice(0,200)))
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')warnings.push(m.type()+': '+m.text().slice(0,200))})
  await page.addInitScript(([gl,seed])=>{
    if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
    if(seed)for(const [k,v] of Object.entries(seed))if(localStorage.getItem(k)===null)localStorage.setItem(k,v)
    let n=33
    Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  },[mode==='gl',storage??null])
  page.setDefaultTimeout(20000)
  return {page,ctx,errors,warnings}
}
const walkReady=page=>page.waitForSelector('.walking .walk-toggle',{timeout:90000})
const feet=async page=>JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
const prompt=page=>page.evaluate(()=>document.querySelector('.explore')?.textContent??'')
async function approach(page,mode){
  if(mode==='touch'){
    const b=await page.locator('.pad').boundingBox()
    const cdp=await page.context().newCDPSession(page)
    const send=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d===null?[]:[{x:b.x+52,y:b.y+52+d}]})
    await send('touchStart',0);await send('touchMove',-32)
    try{await page.waitForFunction(()=>document.querySelector('.explore')?.textContent==='Saludar')}
    finally{await send('touchEnd',null)}
  }else{
    await page.keyboard.down('w')
    try{await page.waitForFunction(()=>document.querySelector('.explore')?.textContent==='Saludar')}
    finally{await page.keyboard.up('w')}
  }
}
async function greet(page,mode){
  if(mode==='touch')await page.locator('.explore').tap()
  else await page.keyboard.press('e')
  await page.locator('dialog[open]').waitFor()
}
async function press(page,mode,name){
  const b=page.getByRole('button',{name,exact:true})
  if(mode==='touch')await b.tap()
  else await b.click()
}
const closed=page=>page.waitForFunction(()=>!document.querySelector('dialog[open]'))
const pilotSaves=page=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('sector-zone/pilot/'))))
const allSaves=page=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))
/** Longest animation-frame gap while fn runs and for ms afterwards. */
async function gapDuring(page,fn,ms=1200){
  await page.evaluate(()=>{
    window.__qaGaps=[];let last=performance.now()
    const loop=t=>{if(!window.__qaGaps)return;window.__qaGaps.push(t-last);last=t;requestAnimationFrame(loop)}
    requestAnimationFrame(loop)
  })
  await fn()
  await page.waitForTimeout(ms)
  return page.evaluate(()=>{const g=window.__qaGaps.slice(1);window.__qaGaps=null;return +Math.max(...g).toFixed(1)})
}
async function frames(page,n=90){
  return page.evaluate(async n=>{
    const gaps=[];let last=0
    for(let i=0;i<=n;i++){
      const t=await new Promise(r=>requestAnimationFrame(r))
      if(last)gaps.push(t-last)
      last=t
    }
    gaps.sort((a,b)=>a-b)
    return {p95:+gaps[Math.ceil(n*.95)-1].toFixed(2),median:+gaps[n>>1].toFixed(2),worst:+gaps.at(-1).toFixed(2)}
  },n)
}

// ───────────────────── Production route, saves and negatives ─────────────────────

const SEED_SAVES={'sector-zone-arequipa/progression':'{"qa28":"sentinel"}','qa28.unrelated':'keep'}

async function route(base,mode,out,shots){
  const browser=await launch()
  const report={...stamp(),base,mode,steps:[]}
  const step=(name,data={})=>{report.steps.push({name,...data});log({mode,name,...data})}
  try{
    const {page,errors,warnings}=await open(browser,mode,{storage:SEED_SAVES})
    const before=await allSaves(page).catch(()=>({}))
    await page.goto(base+'/?quality=low&walkAudit&pilot=mercaderes')
    await walkReady(page)
    const hook=await page.evaluate(()=>!!window.__aqpDebug)
    step('start',{feet:await feet(page),debugHook:hook,
      requests:await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(p=>p.includes('pilot')))})
    await page.waitForTimeout(1500)
    if(shots)await page.screenshot({path:shots+'/'+mode+'-start.jpg',quality:80})
    await approach(page,mode)
    step('approach',{feet:await feet(page),prompt:await prompt(page)})
    // Cancel on each line, by button and by Escape, five times each.
    for(let i=0;i<10;i++){
      await greet(page,mode)
      if(i===0&&shots){await page.waitForTimeout(1200);await page.screenshot({path:shots+'/'+mode+'-greet.jpg',quality:80})}
      if(i%2)await press(page,mode,mode==='touch'?'Siguiente':'Siguiente')
      if(i<5)await press(page,mode,'Salir de la conversación')
      else await page.keyboard.press('Escape')
      await closed(page)
    }
    const afterCancel=await pilotSaves(page)
    step('tenCancellations',{rewarded:Object.values(afterCancel).some(v=>v.includes('pilot.greeted')),saves:afterCancel,
      prompt:await prompt(page)})
    // Movement is restored after cancellation.
    const f0=await feet(page)
    await page.keyboard.down('s');await page.waitForTimeout(500);await page.keyboard.up('s')
    const f1=await feet(page)
    step('movementRestored',{moved:+Math.hypot(f1[0]-f0[0],f1[2]-f0[2]).toFixed(2)})
    await approach(page,mode)
    await greet(page,mode)
    await press(page,mode,'Siguiente');await page.waitForTimeout(400);await press(page,mode,'Terminar')
    await closed(page)
    const done=await pilotSaves(page)
    step('complete',{saves:done,announce:await page.locator('.walk-hud output').textContent().catch(()=>null),
      promptAfter:await prompt(page)})
    // A second greeting must not be offered or rewarded again.
    await page.keyboard.press('e');await page.waitForTimeout(600)
    step('noRepeat',{dialogOpen:await page.locator('dialog[open]').count(),saves:await pilotSaves(page)})
    await page.reload();await walkReady(page)
    await page.waitForTimeout(1500)
    step('reload',{saves:await pilotSaves(page),announce:await page.locator('.walk-hud output').textContent().catch(()=>null),
      prompt:await prompt(page)})
    // Rollback rehearsal: the same browser without the pilot parameter.
    await page.goto(base+'/?quality=low&walkAudit&play');await walkReady(page);await page.waitForTimeout(1500)
    step('disabled',{feet:await feet(page),prompt:await prompt(page),
      requests:await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(p=>p.includes('pilot'))),
      announce:await page.locator('.walk-hud output').textContent().catch(()=>null)})
    const after=await allSaves(page)
    const untouched=Object.keys(SEED_SAVES).every(k=>after[k]===SEED_SAVES[k])
    step('saves',{untouched,added:Object.keys(after).filter(k=>!(k in before)&&!(k in SEED_SAVES))})
    report.errors=errors;report.warnings=warnings
    // Skip in a fresh context grants the same single reward.
    const fresh=await open(browser,mode,{storage:SEED_SAVES})
    await fresh.page.goto(base+'/?quality=low&walkAudit&pilot=mercaderes');await walkReady(fresh.page)
    await fresh.page.waitForTimeout(1500)
    await approach(fresh.page,mode);await greet(fresh.page,mode);await press(fresh.page,mode,'Omitir');await closed(fresh.page)
    step('skip',{saves:await pilotSaves(fresh.page)})
    report.errors.push(...fresh.errors);report.warnings.push(...fresh.warnings)
    await fresh.ctx.close()
  }finally{await browser.close()}
  save(out,report)
}

async function storage(base,out,shots){
  // One browser profile, one origin: the day, night and replaced-slot variant in turn.
  const browser=await launch()
  const report={...stamp(),base,visits:[]}
  try{
    const {page,ctx,errors}=await open(browser,'gpu',{storage:SEED_SAVES})
    for(const q of ['pilot=mercaderes','pilot=mercaderes&night','pilot=portales','pilot=mercaderes']){
      await page.goto(base+'/?quality=low&walkAudit&'+q);await walkReady(page);await page.waitForTimeout(1200)
      let greeted=false
      const status=await page.locator('.walk-hud output').textContent().catch(()=>'')
      if(!/Saludo completado/.test(status)){
        await approach(page,'gpu');await greet(page,'gpu')
        if(shots){await page.waitForTimeout(1500);await page.screenshot({path:shots+'/storage-'+q.replace(/[=&]/g,'-')+'.jpg',quality:80})}
        const lines=[]
        for(;;){
          lines.push(await page.locator('dialog[open] p').first().textContent())
          const last=await page.getByRole('button',{name:'Terminar',exact:true}).count()
          if(last){await press(page,'gpu','Terminar');break}
          await press(page,'gpu','Siguiente');await page.waitForTimeout(350)
        }
        await closed(page);greeted=true
        report.visits.push({q,greeted,lines})
      }else report.visits.push({q,greeted,status})
      report.visits.at(-1).saves=await pilotSaves(page)
      log(report.visits.at(-1))
    }
    const after=await allSaves(page)
    report.untouched=Object.keys(SEED_SAVES).every(k=>after[k]===SEED_SAVES[k])
    report.errors=errors
    await ctx.close()
  }finally{await browser.close()}
  save(out,report)
}

async function negative(base,out){
  const day=readFileSync('public/pilot/mercaderes/pack.json','utf8'),obj=JSON.parse(day)
  const edit=fn=>{const p=structuredClone(obj);fn(p);return JSON.stringify(p)}
  const cases={
    futureSchema:{body:edit(p=>{p.schemaVersion=2})},
    truncated:{body:day.slice(0,300)},
    htmlBody:{body:'<!doctype html><title>x</title>',type:'text/html'},
    notFound:{status:404,body:'missing'},
    otherCity:{body:edit(p=>{p.cityId='cusco'})},
    unregisteredOutfit:{body:edit(p=>{p.records.find(r=>r.id==='keeper.pilot').outfit='keeper.poncho'})},
    movedCounter:{body:edit(p=>{p.catalog.anchors.find(a=>a.id==='shop.pilot.counter').x=1.2})},
    redirect:{status:302,headers:{location:'/pilot/portales/pack.json'}},
  }
  const browser=await launch()
  const report={...stamp(),base,cases:{}}
  try{
    // Control: the ordinary plaza spawn without the parameter.
    {
      const {page,ctx}=await open(browser,'gpu')
      await page.goto(base+'/?quality=low&walkAudit&play');await walkReady(page)
      report.control={feet:await feet(page)}
      await ctx.close()
    }
    for(const [name,c] of Object.entries(cases)){
      const {page,ctx,errors,warnings}=await open(browser,'gpu',{storage:SEED_SAVES})
      await page.route('**/pilot/mercaderes/pack.json',r=>r.fulfill({status:c.status??200,headers:c.headers,
        contentType:c.type??'application/json',body:c.body??''}))
      // The documented URL has no play parameter: a failed pack leaves the tour, not walking.
      await page.goto(base+'/?quality=low&walkAudit&pilot=mercaderes')
      await page.waitForFunction(()=>[...document.querySelectorAll('output')].some(o=>o.textContent.includes('Encuentro no disponible'))||
        document.querySelector('.walking .walk-toggle'),null,{timeout:90000}).catch(()=>{})
      await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.residents,null,{timeout:90000}).catch(()=>{})
      await page.waitForTimeout(1500)
      const walking=await page.evaluate(()=>!!document.querySelector('.walking .walk-toggle'))
      const note=await page.evaluate(()=>[...document.querySelectorAll('output')].map(o=>o.textContent).find(t=>t.includes('Encuentro no disponible'))??null)
      const saves=await allSaves(page)
      const f=walking?await feet(page):null
      report.cases[name]={walking,feet:f,plazaSpawn:f?JSON.stringify(f)===JSON.stringify(report.control.feet):null,
        sceneReady:await page.evaluate(()=>document.querySelector('canvas')?.dataset.residents??null),note,
        pilotSaves:Object.keys(saves).filter(k=>k.startsWith('sector-zone/pilot/')),
        seedsUntouched:Object.keys(SEED_SAVES).every(k=>saves[k]===SEED_SAVES[k]),
        prompt:await prompt(page),pageErrors:errors,warnings:warnings.filter(w=>!/GPU stall|WebGPU/.test(w)).slice(0,3)}
      log({name,...report.cases[name]})
      await ctx.close()
    }
  }finally{await browser.close()}
  save(out,report)
}

// ─────────────────────── Development instrumentation ───────────────────────

async function dev(browser,base,mode,query='&pilot=mercaderes'){
  const s=await open(browser,mode)
  await s.page.goto(base+'/?quality=low&walkAudit&play'+query)
  await s.page.waitForFunction(()=>window.__aqpDebug?.state().walking&&window.__residents?.ready,null,{timeout:120000})
  return s
}
const cameraPose=page=>page.evaluate(()=>{const c=window.__camera
  return {p:c.position.toArray().map(v=>+v.toFixed(5)),q:c.quaternion.toArray().map(v=>+v.toFixed(5)),fov:+c.fov.toFixed(4),zoom:c.zoom}})
const poseDelta=(a,b)=>({move:+Math.hypot(...a.p.map((v,i)=>v-b.p[i])).toFixed(5),
  turn:+(2*Math.acos(Math.min(1,Math.abs(a.q.reduce((s,v,i)=>s+v*b.q[i],0))))).toFixed(5),fov:+(a.fov-b.fov).toFixed(4)})
const owned=page=>page.evaluate(()=>{
  const scene=window.__residents.root.parent
  const names=[]
  scene.traverse(o=>{if(/keeper\.pilot|bike\.pilot/.test(o.name))names.push(o.name)})
  let lights=0
  scene.traverse(o=>{if(o.isPointLight&&o.color.getHex()===0xffdfbc)lights++})
  const {geometries,textures,drawCalls}=window.__aqpDebug.perf()
  const hook=window.__qaWalk
  return {names,lights,crowdBlocks:window.__residents.blocks.length,walkBlocks:hook?.player?.blocks.length??null,geometries,textures,drawCalls,
    conversation:document.body.classList.contains('conversation')}
})
async function exposeWalk(page){
  await page.evaluate(async()=>{window.__qaWalk=(await import('/src/debug/hooks.ts')).walkHook()})
}

async function probe(base,mode,out){
  const browser=await launch()
  const report={...stamp(),base,mode}
  try{
    const {page,errors,warnings}=await dev(browser,base,mode)
    await exposeWalk(page)
    await page.waitForTimeout(3000)
    report.mounted=await owned(page)
    // Camera handoffs: follow → shot → follow for cancel, Escape and completion.
    const handoffs=[]
    for(const how of ['Salir','Escape','Terminar']){
      await approach(page,mode)
      await page.waitForTimeout(1500)
      const a=await cameraPose(page)
      await greet(page,mode)
      await page.waitForTimeout(1500)
      const shot=await cameraPose(page),during=await owned(page)
      const inputBlocked=await (async()=>{const f0=await feet(page);await page.keyboard.down('a');await page.waitForTimeout(300);await page.keyboard.up('a');const f1=await feet(page);return Math.hypot(f1[0]-f0[0],f1[2]-f0[2])<1e-3})()
      if(how==='Salir')await press(page,mode,'Salir de la conversación')
      else if(how==='Escape')await page.keyboard.press('Escape')
      else{await press(page,mode,'Siguiente');await page.waitForTimeout(400);await press(page,mode,'Terminar')}
      await closed(page)
      const restored=await cameraPose(page)
      await page.waitForTimeout(1000)
      const settled=await cameraPose(page)
      const f0=await feet(page);await page.keyboard.down('s');await page.waitForTimeout(400);await page.keyboard.up('s');const f1=await feet(page)
      handoffs.push({how,shotFov:shot.fov,blend:poseDelta(a,shot),restoredVsBefore:poseDelta(a,restored),settledVsBefore:poseDelta(a,settled),
        fill:during.lights,conversationClass:during.conversation,inputBlocked,movedAfter:+Math.hypot(f1[0]-f0[0],f1[2]-f0[2]).toFixed(2)})
      log({mode,...handoffs.at(-1)})
    }
    report.handoffs=handoffs
    report.afterRoute=await owned(page)
    // Teardown: the page lifecycle hook releases everything the pilot owns.
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false})))
    await page.waitForTimeout(1500)
    report.afterTeardown=await owned(page)
    report.afterTeardown.camera=await cameraPose(page)
    log({mode,mounted:report.mounted,afterTeardown:report.afterTeardown})
    report.errors=errors;report.warnings=warnings
    // Ten visits in a fresh page: away beyond the update radius and back, greet and cancel.
    // The control repeats the same jumps without the pilot, to separate streaming growth.
    for(const [key,query] of [['visits','&pilot=mercaderes'],['controlVisits','']]){
      const v=await dev(browser,base,mode,query)
      await exposeWalk(v.page)
      await v.page.waitForTimeout(3000)
      report[key]=[]
      for(let i=0;i<10;i++){
        await v.page.evaluate(()=>window.__aqpDebug.go('bici'))
        await v.page.waitForTimeout(700)
        await v.page.evaluate(()=>window.__qaWalk.place(121.8189,-66.6042,0))
        await v.page.waitForTimeout(700)
        if(query){
          await approach(v.page,mode);await greet(v.page,mode)
          await v.page.keyboard.press('Escape');await closed(v.page)
        }else{
          await v.page.keyboard.down('w');await v.page.waitForTimeout(1500);await v.page.keyboard.up('w')
        }
        await v.page.waitForTimeout(500)
        report[key].push(await owned(v.page))
      }
      log({mode,[key]:report[key].map(x=>[x.geometries,x.textures,x.crowdBlocks,x.walkBlocks].join('/'))})
      report[key+'Errors']=v.errors
      await v.ctx.close()
    }
  }finally{await browser.close()}
  save(out,report)
}

async function jumps(base,mode,out){
  const browser=await launch()
  const report={...stamp(),base,mode}
  try{
    // No settling: jump as soon as walking starts, while streets still prepare.
    const {page,errors,warnings}=await dev(browser,base,mode)
    await exposeWalk(page)
    const places=['pasaje','bici','calle','catalina','monasterio','plaza']
    const gap=await gapDuring(page,async()=>{
      for(let i=0;i<4;i++)for(const p of places){
        await page.evaluate(p=>{try{return window.__aqpDebug.go(p).placed}catch(e){return String(e)}},p)
        await page.evaluate(()=>window.__qaWalk.place(121.8189,-66.6042,0))
        await page.waitForTimeout(120)
      }
    },2000)
    report.rapid={jumps:places.length*8,worstGap:gap,state:await owned(page)}
    log({mode,rapid:report.rapid})
    // Control: the same jumps in a page without the pilot.
    {
      const c=await dev(browser,base,mode,'')
      await exposeWalk(c.page)
      const g=await gapDuring(c.page,async()=>{
        for(let i=0;i<4;i++)for(const p of places){
          await c.page.evaluate(p=>{try{return window.__aqpDebug.go(p).placed}catch(e){return String(e)}},p)
          await c.page.evaluate(()=>window.__qaWalk.place(121.8189,-66.6042,0))
          await c.page.waitForTimeout(120)
        }
      },2000)
      report.control={worstGap:g,errors:c.errors}
      log({mode,control:report.control})
      await c.ctx.close()
    }
    // A jump while the conversation owns the camera.
    await page.waitForTimeout(2000)
    await approach(page,mode);await greet(page,mode);await page.waitForTimeout(800)
    const before=await cameraPose(page)
    await page.evaluate(()=>window.__aqpDebug.go('bici'))
    await page.waitForTimeout(1500)
    report.duringConversation={dialogOpen:await page.locator('dialog[open]').count(),feet:await feet(page),
      saves:await pilotSaves(page),camera:poseDelta(before,await cameraPose(page)),state:await owned(page)}
    log({mode,duringConversation:report.duringConversation})
    if(report.duringConversation.dialogOpen){await page.keyboard.press('Escape').catch(()=>{});await page.waitForTimeout(500)}
    report.errors=errors;report.warnings=warnings.filter(w=>!/^warning: THREE\.|Three/.test(w)).slice(0,20)
  }finally{await browser.close()}
  save(out,report)
}

const pilotBlocks=page=>page.evaluate(()=>{
  const B=window.__qaWalk.player?.blocks??[]
  const at=(x,z)=>B.filter(b=>Math.abs(b.x-x)<.05&&Math.abs(b.z-z)<.05).length
  return {n:B.length,body:at(120.95,-70.804),bike:at(125.733,-68.583)}
})
/** Mount the stock bicycle at the Bici place and ride west, as the riding test does. */
async function rideOnce(page){
  await page.evaluate(()=>window.__aqpDebug.go('bici'));await page.waitForTimeout(800)
  const mounted=await page.evaluate(()=>window.__aqpDebug.mount())
  await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:15000})
  const heading=(above,limit)=>page.waitForFunction(([above,limit])=>{
    const yaw=window.__aqpDebug.bikeState().yaw
    return above?yaw>limit:yaw<limit},[above,limit],{timeout:8000,polling:'raf'})
  let during
  const gap=await gapDuring(page,async()=>{
    await page.keyboard.down('KeyW')
    await page.keyboard.down('KeyA');await heading(true,2.6);await page.keyboard.up('KeyA')
    await page.keyboard.down('KeyD');await heading(false,1.85);await page.keyboard.up('KeyD')
    await page.waitForTimeout(1500)
    during=await pilotBlocks(page)
  },0)
  const frame=await frames(page,120)
  const state=await page.evaluate(()=>window.__aqpDebug.bikeState())
  await page.keyboard.up('KeyW')
  await page.keyboard.down('KeyS')
  await page.waitForFunction(()=>Math.abs(window.__aqpDebug.bikeState().speed)<.05,null,{timeout:8000})
  await page.keyboard.up('KeyS');await page.waitForTimeout(500)
  await page.keyboard.press('KeyE')
  await page.waitForFunction(()=>window.__aqpDebug.bikeState()===null,null,{timeout:5000})
  return {mounted,speed:+state.speed.toFixed(2),worstGap:gap,frames:frame,blocksWhileRiding:during,blocksAfter:await pilotBlocks(page)}
}

async function ride(base,mode,out){
  const browser=await launch()
  const report={...stamp(),base,mode}
  try{
    const {page,errors}=await dev(browser,base,mode)
    await exposeWalk(page)
    await page.waitForTimeout(3000)
    // The display bicycle is decorative: it can be inspected but not mounted.
    const stand=await page.evaluate(()=>{
      const bike=window.__residents.root.parent.getObjectByName('bike.pilot')
      return bike?{x:bike.position.x,z:bike.position.z}:null
    })
    await page.evaluate(s=>window.__qaWalk.place(s.x-1.2,s.z+.6,-1.6),stand)
    await page.waitForTimeout(800)
    report.display={near:await page.evaluate(()=>window.__qaWalk.ride.near),prompt:await prompt(page),
      mount:await page.evaluate(()=>window.__aqpDebug.mount())}
    log({mode,display:report.display})
    // Greeting first, then a stock bicycle, then back to the shop on foot.
    await page.evaluate(()=>window.__qaWalk.place(121.8189,-66.6042,0));await page.waitForTimeout(700)
    await approach(page,mode);await greet(page,mode);await press(page,mode,'Omitir');await closed(page)
    report.ride=await rideOnce(page)
    await page.evaluate(()=>window.__qaWalk.place(121.8189,-66.6042,0));await page.waitForTimeout(1000)
    report.ride.back={state:await owned(page),blocks:await pilotBlocks(page),prompt:await prompt(page),saves:await pilotSaves(page)}
    log({mode,ride:report.ride})
    report.errors=errors
    // Control: the same ride without the pilot.
    const c=await dev(browser,base,mode,'')
    await exposeWalk(c.page);await c.page.waitForTimeout(3000)
    report.control=await rideOnce(c.page)
    report.controlErrors=c.errors
    log({mode,control:report.control})
  }finally{await browser.close()}
  save(out,report)
}

// ──────────────────────────── Timing studies ────────────────────────────

async function cold(pre,base,mode,out,order='forward'){
  const report={...stamp(),pre,base,mode,order,samples:[]}
  const selections=[['pre-ordinary',pre,'play'],['ordinary',base,'play'],['mercaderes',base,'pilot=mercaderes'],['portales',base,'pilot=portales']]
  // The system keeps compiled shaders between browser processes: reverse to counterbalance.
  if(order==='reverse')selections.reverse()
  for(let run=0;run<3;run++)for(const [name,url,q] of selections){
    // A new browser process per sample: empty HTTP, shader and pipeline caches.
    const browser=await launch()
    try{
      const {page,errors}=await open(browser,mode)
      const t0=Date.now()
      await page.goto(url+'/?quality=low&walkAudit&'+q)
      await walkReady(page)
      const start=await page.evaluate(()=>{
        const r=performance.getEntriesByType('resource'),n=performance.getEntriesByType('navigation')[0]
        return {ready:Math.round(performance.now()),backend:document.querySelector('canvas')?.dataset.backend,
          bytes:r.reduce((a,b)=>a+b.transferSize,0)+(n?.transferSize??0),hook:!!window.__aqpDebug,
          pilot:r.map(e=>new URL(e.name).pathname).filter(p=>/\/pilot[/-]/.test(p))}
      })
      await page.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready',null,{timeout:60000})
      await page.waitForTimeout(800)
      const spawn=await frames(page)
      const sample={run,name,...start,spawn,wall:Date.now()-t0}
      if(q.startsWith('pilot')){
        await approach(page,mode)
        await page.waitForTimeout(600)
        sample.greetGap=await gapDuring(page,()=>greet(page,mode),1500)
        sample.during=await frames(page)
        sample.finishGap=await gapDuring(page,async()=>{await press(page,mode,'Omitir');await closed(page)},1500)
      }
      sample.errors=errors
      report.samples.push(sample);log(sample)
    }finally{await browser.close()}
  }
  save(out,report)
}

async function matched(pre,base,mode,out,shots){
  const report={...stamp(),pre,base,mode,pairs:[]}
  const browser=await launch()
  try{
    for(let run=0;run<3;run++){
      const pair={run}
      for(const [name,url,q] of [['pre',pre,''],['off',base,''],['on',base,'&pilot=mercaderes']]){
        const {page,ctx,errors}=await dev(browser,url,mode,q)
        await page.waitForTimeout(3000)
        await exposeWalk(page)
        await page.evaluate(()=>window.__qaWalk.place(121.8189,-66.6042,0))
        await page.waitForTimeout(2000)
        const {drawCalls,triangles,geometries,textures}=await page.evaluate(()=>window.__aqpDebug.perf())
        pair[name]={camera:await cameraPose(page),...await frames(page,180),drawCalls,triangles,geometries,textures,errors}
        if(!run&&shots)await page.screenshot({path:shots+'/'+mode+'-matched-'+name+'.jpg',quality:80})
        await ctx.close()
      }
      pair.sameCamera=JSON.stringify(pair.pre.camera)===JSON.stringify(pair.off.camera)&&JSON.stringify(pair.off.camera)===JSON.stringify(pair.on.camera)
      pair.p95Change=+((pair.on.p95/pair.off.p95-1)*100).toFixed(1)
      pair.parityDraws=pair.pre.drawCalls===pair.off.drawCalls
      report.pairs.push(pair)
      log({mode,run,sameCamera:pair.sameCamera,p95:[pair.pre.p95,pair.off.p95,pair.on.p95],draws:[pair.pre.drawCalls,pair.off.drawCalls,pair.on.drawCalls],
        worst:[pair.pre.worst,pair.off.worst,pair.on.worst]})
    }
  }finally{await browser.close()}
  const changes=report.pairs.map(p=>p.p95Change).sort((a,b)=>a-b)
  report.medianP95Change=changes[1]
  save(out,report)
}

// ─────────────────────── Regression suite for the lighting fix ───────────────────────

/** Fresh page per sample: the first pedal stroke at the stock Bici, under one condition. */
async function firstRideSample(browser,base,mode,condition){
  const query=condition==='control'?'':'&pilot=mercaderes'
  const {page,ctx,errors}=await dev(browser,base,mode,query)
  try{
    await page.waitForTimeout(3000)
    await exposeWalk(page)
    let fills=0
    if(condition==='greeted'){
      await page.evaluate(()=>window.__qaWalk.place(121.8189,-66.6042,0));await page.waitForTimeout(700)
      await approach(page,mode);await greet(page,mode);await page.waitForTimeout(1500)
      await press(page,mode,'Omitir');await closed(page);await page.waitForTimeout(500)
    }
    if(condition==='unlit')fills=await page.evaluate(()=>{
      // Diagnostic only: detach warm point lights the pilot added, in this page session.
      const l=[];window.__residents.root.parent.traverse(o=>{if(o.isPointLight&&o.color.getHex()===0xffdfbc)l.push(o)})
      l.forEach(o=>o.removeFromParent());return l.length})
    await page.evaluate(()=>window.__aqpDebug.go('bici'));await page.waitForTimeout(800)
    const mountGap=await gapDuring(page,async()=>{
      await page.evaluate(()=>window.__aqpDebug.mount())
      await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:15000})
    },300)
    // Pedal and steer left round the parked bicycle ahead, as the riding test does.
    const pedalGap=await gapDuring(page,async()=>{
      await page.keyboard.down('KeyW');await page.keyboard.down('KeyA')
      await page.waitForFunction(()=>window.__aqpDebug.bikeState().yaw>2.6,null,{timeout:8000,polling:'raf'}).catch(()=>{})
      await page.keyboard.up('KeyA');await page.waitForTimeout(600)
    },300)
    await page.keyboard.up('KeyW')
    const speed=await page.evaluate(()=>window.__aqpDebug.bikeState()?.speed??null)
    return {condition,mountGap,pedalGap,speed:speed===null?null:+speed.toFixed(2),fills,errors}
  }finally{await ctx.close()}
}
async function firstride(base,mode,out,repeats='3'){
  const report={...stamp(),base,mode,samples:[]}
  const browser=await launch()
  try{
    for(let run=0;run<+repeats;run++)for(const condition of ['control','plain','greeted','unlit']){
      const s={run,...await firstRideSample(browser,base,mode,condition)}
      report.samples.push(s);log({mode,...s})
    }
  }finally{await browser.close()}
  save(out,report)
}

/** Pixel statistics of the keeper's face and the background beside the head. */
async function faceSample(page,decoder,shots,name){
  const geometry=await page.evaluate(()=>{
    const scene=window.__residents.root.parent,cam=window.__camera
    const eye=scene.getObjectByName('keeper.pilot.gaze')
    if(!eye)return null
    eye.updateWorldMatrix(true,false)
    const P=eye.getWorldPosition(eye.position.clone())
    const rect=document.querySelector('canvas').getBoundingClientRect()
    const right=eye.position.clone().set(1,0,0).applyQuaternion(cam.quaternion)
    const up=eye.position.clone().set(0,1,0).applyQuaternion(cam.quaternion)
    const px=(dx,dy)=>{
      const v=P.clone().addScaledVector(right,dx).addScaledVector(up,dy).project(cam)
      return [rect.left+(v.x+1)/2*rect.width,rect.top+(1-v.y)/2*rect.height,v.z]
    }
    const c=px(0,0)
    const box=(x0,x1,y0,y1)=>{const a=px(x0,y1),b=px(x1,y0);return [Math.round(a[0]),Math.round(a[1]),Math.max(1,Math.round(b[0]-a[0])),Math.max(1,Math.round(b[1]-a[1]))]}
    return {center:c.map(v=>+v.toFixed(1)),visible:c[2]<1&&c[0]>0&&c[0]<rect.width&&c[1]>0&&c[1]<rect.height,
      face:box(-.07,.07,-.11,.05),eyes:box(-.06,.06,-.025,.02),left:box(-.32,-.17,-.11,.05),right:box(.17,.32,-.11,.05),
      pxPerMetre:+(px(.1,0)[0]-c[0]).toFixed(1)*10}
  })
  if(!geometry)return {missing:true}
  const png=await page.screenshot({type:'png'})
  if(shots)await page.screenshot({path:shots+'/'+name+'.jpg',quality:85})
  const stats=await decoder.evaluate(async({b64,regions})=>{
    const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode()
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height
    const g=c.getContext('2d');g.drawImage(img,0,0)
    const out={}
    for(const [k,[x,y,w,h]] of Object.entries(regions)){
      const x0=Math.max(0,x),y0=Math.max(0,y),w0=Math.max(1,Math.min(w,img.width-x0)),h0=Math.max(1,Math.min(h,img.height-y0))
      const d=g.getImageData(x0,y0,w0,h0).data,L=[]
      // Rec. 709 luma of the displayed sRGB values, 0–255.
      for(let i=0;i<d.length;i+=4)L.push(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])
      L.sort((a,b)=>a-b)
      const q=p=>+L[Math.min(L.length-1,Math.floor(p*L.length))].toFixed(1)
      out[k]={mean:+(L.reduce((a,b)=>a+b,0)/L.length).toFixed(1),p10:q(.1),p90:q(.9),n:L.length}
    }
    return out
  },{b64:png.toString('base64'),regions:{face:geometry.face,eyes:geometry.eyes,left:geometry.left,right:geometry.right}})
  const background=(stats.left.mean+stats.right.mean)/2
  return {geometry,stats,faceSpread:+(stats.face.p90-stats.face.p10).toFixed(1),
    faceToBackground:+(stats.face.mean/Math.max(1,background)).toFixed(3)}
}
async function face(base,mode,out,shots){
  const report={...stamp(),base,mode,samples:[]}
  const browser=await launch()
  try{
    const decoder=await (await browser.newContext()).newPage()
    for(const [phase,query,rain] of [['day','&pilot=mercaderes',false],['night','&pilot=mercaderes&night',false],['rain','&pilot=mercaderes&night',true]]){
      const {page,ctx,errors}=await dev(browser,base,mode,query)
      try{
        await page.waitForTimeout(2500)
        if(rain){await page.locator('.weather').click({force:true});await page.waitForTimeout(3500)}
        await approach(page,mode);await page.waitForTimeout(1200)
        const approachView=await faceSample(page,decoder,shots,mode+'-face-'+phase+'-approach')
        await greet(page,mode);await page.waitForTimeout(1800)
        const conversationView=await faceSample(page,decoder,shots,mode+'-face-'+phase+'-conversation')
        const fill=await page.evaluate(()=>{let v=null;window.__residents.root.parent.traverse(o=>{if(o.isLight&&o.color?.getHex?.()===0xffdfbc)v=+o.intensity.toFixed(3)});return v})
        await page.keyboard.press('Escape');await closed(page)
        const s={phase,approach:approachView,conversation:conversationView,fillIntensity:fill,errors}
        report.samples.push(s)
        log({mode,phase,approachFace:approachView.stats?.face.mean,conversationFace:conversationView.stats?.face.mean,
          eyes:conversationView.stats?.eyes.mean,ratio:conversationView.faceToBackground,spread:conversationView.faceSpread,fill})
      }finally{await ctx.close()}
    }
  }finally{await browser.close()}
  save(out,report)
}

/** Location jumps with per-jump gaps and long-task attribution. */
async function jumplog(base,mode,out,repeats='3'){
  const report={...stamp(),base,mode,runs:[]}
  const places=['pasaje','bici','calle','catalina','monasterio','plaza']
  const browser=await launch()
  try{
    // No 'unlit' condition here: detaching the light mid-session recompiles every
    // pipeline, and the debug jump's immediate render then raced a pending WebGPU
    // pipeline (baseline 24a9d01, jumplog gpu). firstride keeps it as a diagnostic.
    for(let run=0;run<+repeats;run++)for(const condition of ['control','pilot','control-warm','pilot-warm']){
      const {page,ctx,errors}=await dev(browser,base,mode,condition.startsWith('control')?'':'&pilot=mercaderes')
      try{
        await exposeWalk(page)
        // Warm: one slow visit to every place first, so only repeat visits are timed.
        if(condition.endsWith('warm'))for(const p of places){
          await page.evaluate(p=>window.__aqpDebug.go(p),p);await page.waitForTimeout(2500)
          await page.evaluate(()=>window.__qaWalk.place(121.8189,-66.6042,0));await page.waitForTimeout(1500)
        }
        await page.evaluate(()=>{
          window.__qaLong=[];window.__qaFrames=[]
          new PerformanceObserver(l=>{for(const e of l.getEntries())window.__qaLong.push({t:+e.startTime.toFixed(1),d:+e.duration.toFixed(1)})}).observe({type:'longtask'})
          let last=performance.now()
          const loop=t=>{if(!window.__qaFrames)return;window.__qaFrames.push([+t.toFixed(1),+(t-last).toFixed(1)]);last=t;requestAnimationFrame(loop)}
          requestAnimationFrame(loop)
        })
        const sinceLoad=await page.evaluate(()=>Math.round(performance.now()))
        const jumps=[]
        for(let i=0;i<4;i++)for(const p of places){
          for(const target of [p,'shop']){
            const before=await page.evaluate(()=>{const {geometries,textures}=window.__aqpDebug.perf();return {t:performance.now(),geometries,textures}})
            // A throwing jump is recorded and the study continues.
            const thrown=await page.evaluate(p=>{try{p==='shop'?window.__qaWalk.place(121.8189,-66.6042,0):window.__aqpDebug.go(p);return null}catch(e){return String(e.message)}},target)
            await page.waitForTimeout(target==='shop'?120:0)
            jumps.push({target,t:+before.t.toFixed(1),geometries:before.geometries,...thrown?{thrown}:{}})
          }
        }
        await page.waitForTimeout(2000)
        const {frames,long,after}=await page.evaluate(()=>{const f=window.__qaFrames;window.__qaFrames=null
          const {geometries,textures}=window.__aqpDebug.perf();return {frames:f,long:window.__qaLong,after:{geometries,textures}}})
        // Attribute each long frame to the jump that preceded it.
        for(let j=0;j<jumps.length;j++){
          const t0=jumps[j].t,t1=jumps[j+1]?.t??Infinity
          const gaps=frames.filter(([t])=>t>t0&&t<=t1).map(([,g])=>g)
          jumps[j].worstGap=gaps.length?Math.max(...gaps):null
          jumps[j].longTasks=long.filter(e=>e.t>=t0&&e.t<t1).map(e=>e.d)
        }
        const worst=jumps.reduce((a,b)=>(b.worstGap??0)>(a.worstGap??0)?b:a)
        const r={run,condition,sinceLoad,thrown:jumps.filter(j=>j.thrown).map(j=>[jumps.indexOf(j),j.target,j.thrown]),worstGap:worst.worstGap,worstAfter:worst.target,worstIndex:jumps.indexOf(worst),
          over100:jumps.filter(j=>j.worstGap>100).map(j=>[jumps.indexOf(j),j.target,j.worstGap]),
          longTaskTotal:+long.reduce((a,e)=>a+e.d,0).toFixed(0),longest:Math.max(0,...long.map(e=>e.d)),
          geometries:[jumps[0].geometries,after.geometries],textures:after.textures,jumps,errors}
        report.runs.push(r)
        log({mode,run,condition,sinceLoad,worstGap:r.worstGap,after:r.worstAfter,index:r.worstIndex,over100:r.over100.length,longest:r.longest,longTotal:r.longTaskTotal})
      }finally{await ctx.close()}
    }
  }finally{await browser.close()}
  save(out,report)
}

/** Every regression study, one at a time, into a new directory. */
async function suite(label,dev_,preview,pre,predev,variantURL){
  const root='tasks/evidence/QA_28/regression/'+label
  if(existsSync(root))throw Error('Refusing to reuse '+root)
  mkdirSync(root+'/views',{recursive:true})
  const self='tools/generative/pilotReview.mjs'
  const foreign=()=>{try{return execFileSync('pgrep',['-f','playwright_chromiumdev_profile'],{encoding:'utf8'}).trim().split('\n').filter(Boolean).length}catch{return 0}}
  const load=()=>execFileSync('sysctl',['-n','vm.loadavg'],{encoding:'utf8'}).trim()
  const steps=[['face',dev_,'gpu',root+'/face-gpu.json',root+'/views'],['face',dev_,'gl',root+'/face-gl.json',root+'/views']]
  for(const m of ['gpu','gl'])steps.push(['firstride',dev_,m,root+'/firstride-'+m+'.json'])
  for(const m of ['gpu','gl'])steps.push(['jumplog',dev_,m,root+'/jumplog-'+m+'.json'])
  for(const m of ['gpu','gl'])steps.push(['probe',dev_,m,root+'/probe-'+m+'.json'])
  for(const o of ['forward','reverse'])for(const m of ['gl','gpu'])steps.push(['cold',pre,preview,m,root+'/cold-'+m+'-'+o+'.json',o])
  for(const m of ['gpu','gl'])steps.push(['matched',predev,dev_,m,root+'/matched-'+m+'.json',root+'/views'])
  for(const m of ['gpu','gl','touch'])steps.push(['route',preview,m,root+'/route-'+m+'.json',root+'/views'])
  steps.push(['negative',preview,root+'/negative.json'])
  if(variantURL)steps.push(['storage',variantURL,root+'/storage.json',root+'/views'])
  const ledger=[]
  for(const step of steps){
    for(let i=0;i<60&&foreign();i++)await new Promise(r=>setTimeout(r,20000))
    const entry={step:step.slice(0,3).join(' '),start:new Date().toISOString(),load:load(),foreignBrowsers:foreign()}
    try{execFileSync(process.execPath,[self,...step],{stdio:'inherit',timeout:2400000});entry.ok=true}
    catch(e){entry.ok=false;entry.error=String(e.message).split(process.cwd()+'/').join('').split(process.execPath).join('node').slice(0,200)}
    entry.end=new Date().toISOString()
    ledger.push(entry);writeFileSync(root+'/ledger.json',JSON.stringify(ledger,null,1)+'\n')
  }
  console.log(JSON.stringify({root,failed:ledger.filter(e=>!e.ok).map(e=>e.step)}))
}

/** Score a fix run against a control run with the QA_28 acceptance rules. */
function compare(controlDir,fixDir,out){
  const rd=(d,f)=>{const p=join(d,f);return existsSync(p)?JSON.parse(readFileSync(p,'utf8')):null}
  const verdict={...stamp(),control:controlDir,fix:fixDir,checks:{}}
  const put=(k,pass,detail)=>{verdict.checks[k]={pass,...detail};log({check:k,pass,...detail})}
  const reproducible=xs=>xs.filter(x=>x>100).length>=2
  for(const m of ['gpu','gl']){
    const f=rd(fixDir,'firstride-'+m+'.json')
    if(!f){put('firstride-'+m,null,{missing:true});continue}
    const by=c=>f.samples.filter(s=>s.condition===c).map(s=>s.pedalGap)
    const ctl=by('control'),pilot=[...by('plain'),...by('greeted')]
    // Pilot-only: the pilot condition repeats above 100 ms while the same browser's control does not.
    const pilotOnly=c=>reproducible(by(c))&&!reproducible(ctl)
    put('firstride-'+m,!pilotOnly('plain')&&!pilotOnly('greeted'),
      {control:ctl,plain:by('plain'),greeted:by('greeted'),unlit:by('unlit'),mount:f.samples.map(s=>s.mountGap),
        controlOver100:ctl.filter(x=>x>100).length,pilotOver100:pilot.filter(x=>x>100).length,
        errors:f.samples.reduce((a,s)=>a+s.errors.length,0)})
    const j=rd(fixDir,'jumplog-'+m+'.json')
    if(j){
      const w=c=>j.runs.filter(r=>r.condition===c).map(r=>r.worstGap)
      const median=xs=>[...xs].sort((a,b)=>a-b)[xs.length>>1]
      put('jumps-'+m,median(w('pilot'))<=median(w('control'))+100&&median(w('pilot-warm'))<=100,{control:w('control'),pilot:w('pilot'),
        controlWarm:w('control-warm'),pilotWarm:w('pilot-warm'),
        rule:'cold: pilot median within 100 ms of the no-pilot median; warm: pilot median at most 100 ms. First-visit spikes are reported, not failed'})
    }
  }
  for(const o of ['forward','reverse'])for(const m of ['gl','gpu']){
    const c=rd(fixDir,'cold-'+m+'-'+o+'.json')
    if(!c){put('greeting-'+m+'-'+o,null,{missing:true});continue}
    const g=n=>c.samples.filter(s=>s.name===n).map(s=>s.greetGap)
    const ordinary=c.samples.filter(s=>s.name==='ordinary')
    // Ordinary routes have no greeting, so any reproducible greeting gap is pilot-only.
    put('greeting-'+m+'-'+o,!reproducible(g('mercaderes'))&&!reproducible(g('portales')),{mercaderes:g('mercaderes'),portales:g('portales'),
      ready:Object.fromEntries(['pre-ordinary','ordinary','mercaderes','portales'].map(n=>[n,c.samples.filter(s=>s.name===n).map(s=>s.ready)]))})
    put('downloads-'+m+'-'+o,ordinary.every(s=>s.pilot.length===0)&&c.samples.every(s=>s.bytes<30e6&&!s.hook&&!s.errors.length),
      {ordinaryPilotRequests:ordinary.map(s=>s.pilot.length),maxBytes:Math.max(...c.samples.map(s=>s.bytes))})
  }
  for(const m of ['gpu','gl']){
    const x=rd(fixDir,'matched-'+m+'.json')
    if(x)put('p95-'+m,x.medianP95Change<=10&&x.pairs.every(p=>p.sameCamera&&p.parityDraws),
      {medianP95Change:x.medianP95Change,draws:x.pairs.map(p=>[p.pre.drawCalls,p.off.drawCalls,p.on.drawCalls])})
    const p=rd(fixDir,'probe-'+m+'.json')
    if(p){
      const exact=p.handoffs.every(h=>h.restoredVsBefore.move===0&&h.restoredVsBefore.turn===0&&h.restoredVsBefore.fov===0&&h.inputBlocked&&h.movedAfter>.3)
      const steady=p.visits.every(v=>v.names.length===4&&v.crowdBlocks===p.visits[0].crowdBlocks&&v.walkBlocks===p.visits[0].walkBlocks&&v.textures===p.visits[0].textures)
      const lights=new Set(p.visits.map(v=>v.lights))
      const clean=p.afterTeardown.names.length===0&&p.afterTeardown.lights===0&&p.afterTeardown.crowdBlocks===p.mounted.crowdBlocks-2
      put('camera-'+m,exact,{handoffs:p.handoffs.map(h=>[h.how,h.restoredVsBefore])})
      put('lifetime-'+m,steady&&clean&&lights.size===1,{visits:p.visits.map(v=>v.geometries),control:p.controlVisits?.map(v=>v.geometries),
        lightsPerVisit:[...lights],teardown:p.afterTeardown})
    }
    const fc=rd(controlDir,'face-'+m+'.json'),ff=rd(fixDir,'face-'+m+'.json')
    if(fc&&ff){
      const rows=['day','night','rain'].map(ph=>{
        const a=fc.samples.find(s=>s.phase===ph)?.conversation,b=ff.samples.find(s=>s.phase===ph)?.conversation
        if(!a?.stats||!b?.stats)return {phase:ph,missing:true}
        const rel=(x,y)=>+((y/x-1)*100).toFixed(1)
        return {phase:ph,face:[a.stats.face.mean,b.stats.face.mean],eyes:[a.stats.eyes.mean,b.stats.eyes.mean],
          ratio:[a.faceToBackground,b.faceToBackground],spread:[a.faceSpread,b.faceSpread],
          faceChange:rel(a.stats.face.mean,b.stats.face.mean),eyesChange:rel(a.stats.eyes.mean,b.stats.eyes.mean),
          ratioChange:rel(a.faceToBackground,b.faceToBackground)}
      })
      // Readability: at night the eyes and the face-to-background ratio must not fall by more than 10%.
      // Daytime may not move by more than 10% either way. Visual review still decides.
      const ok=rows.every(r=>!r.missing&&(r.phase==='day'?Math.abs(r.faceChange)<=10:r.eyesChange>=-10&&r.ratioChange>=-10))
      put('face-'+m,ok,{rows})
    }
  }
  for(const m of ['gpu','gl','touch']){
    const r=rd(fixDir,'route-'+m+'.json')
    if(!r)continue
    const s=Object.fromEntries(r.steps.map(x=>[x.name,x]))
    const terminal=v=>Object.values(v.saves??{}).length===1&&Object.values(v.saves)[0].endsWith('"pilot.greeted"]')
    put('route-'+m,!s.tenCancellations.rewarded&&terminal(s.complete)&&s.noRepeat.dialogOpen===0&&terminal(s.reload)&&terminal(s.skip)&&
      s.saves.untouched&&s.disabled.requests.length===0&&!s.start.debugHook&&r.errors.length===0,{})
  }
  const n=rd(fixDir,'negative.json')
  if(n)put('negative',Object.values(n.cases).every(c=>c.note&&!c.pilotSaves.length&&c.seedsUntouched&&!c.pageErrors.length),{})
  const st=rd(fixDir,'storage.json')
  if(st)put('storage',st.untouched&&!st.errors.length,{})
  const values=Object.values(verdict.checks).map(c=>c.pass)
  verdict.result=values.includes(false)?'HOLD':values.includes(null)?'INCOMPLETE':'PASS'
  log({result:verdict.result})
  save(out,verdict)
}

const commands={offline,variant,route,storage,negative,probe,jumps,ride,cold,matched,firstride,face,jumplog,suite,compare}
if(!commands[command]){console.error('Usage: see the header of tools/generative/pilotReview.mjs');process.exit(2)}
if(shotsDirOf(command))mkdirSync(shotsDirOf(command),{recursive:true})
function shotsDirOf(c){return c==='route'?args[3]:c==='storage'?args[2]:c==='matched'?args[4]:c==='face'?args[3]:null}
await commands[command](...args)
