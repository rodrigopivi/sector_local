// GEN_34 evidence probe. Run from the repository root.
//   node tasks/evidence/GEN_34/probe.mjs dev <devURL> <out.json>
//     Development server: scene objects, blockers, input locks, lights and camera
//     after each failed launch, compared to ordinary ?play.
//   node tasks/evidence/GEN_34/probe.mjs timing <label=previewURL,...> <out.json> [repeats]
//     Production previews: time to walking for ?play, a failed pack and a valid pilot,
//     and to a loaded tour, interleaved across builds per repeat. Run alone; it measures wall time.
import {readFileSync,writeFileSync} from 'node:fs'
import {execSync} from 'node:child_process'
import {chromium} from 'playwright-core'

const day=readFileSync('public/pilot/mercaderes/pack.json','utf8'),pack=JSON.parse(day)
const edit=fn=>{const p=structuredClone(pack);fn(p);return JSON.stringify(p)}
const cases={
  futureSchema:{body:edit(p=>{p.schemaVersion=2})},
  truncated:{body:day.slice(0,300)},
  htmlBody:{body:'<!doctype html><title>x</title>',type:'text/html'},
  notFound:{status:404,body:'missing'},
  otherCity:{body:edit(p=>{p.cityId='cusco'})},
  unregisteredOutfit:{body:edit(p=>{p.records.find(r=>r.id==='keeper.pilot').outfit='keeper.poncho'})},
  movedCounter:{body:edit(p=>{p.catalog.anchors.find(a=>a.id==='shop.pilot.counter').x=1.2})},
  redirect:{status:302,headers:{location:'/pilot/portales/pack.json'}},
  unknownName:{name:'unknown'},
  failedMount:{residents:true},
}
const stamp=()=>({revision:execSync('git rev-parse HEAD').toString().trim(),
  dirty:execSync('git status --porcelain -- src tests').toString().trim()!=='',node:process.version,date:new Date().toISOString()})

async function open(browser,mode,c){
  const ctx=await browser.newContext({viewport:{width:960,height:600}})
  const page=await ctx.newPage()
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message.slice(0,200)))
  page.on('request',r=>{const p=new URL(r.url()).pathname;if(p.includes('/pilot/'))requests.push(p)})
  await page.addInitScript(gl=>{if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})},mode==='gl')
  if(c?.residents)await page.route(/\/residents[^/]*\.bin$/,r=>r.fulfill({status:404,body:'missing'}))
  if(c?.body!==undefined||c?.status)await page.route('**/pilot/mercaderes/pack.json',r=>r.fulfill({status:c.status??200,
    headers:c.headers,contentType:c.type??'application/json',body:c.body??''}))
  return {ctx,page,errors,requests}
}
const query=(c,play)=>'pilot='+(c?.name??'mercaderes')+(play?'&play':'')

// Everything the failed encounter could leave behind, read through the development hooks.
const inspect=page=>page.evaluate(async()=>{
  const {walkHook}=await import('/src/debug/hooks.ts')
  const scene=window.__residents.root.parent,c=window.__camera
  let pilotObjects=0,lights=0
  scene.traverse(o=>{if(/pilot/.test(o.name))pilotObjects++;if(o.isLight)lights++})
  const r=v=>+v.toFixed(4)
  return {
    player:walkHook().player?.feet&&[walkHook().player.feet.x,walkHook().player.feet.y,walkHook().player.feet.z].map(r),
    playerBlocks:walkHook().player?.blocks.length??null,crowdBlocks:window.__residents.blocks.length,
    sceneChildren:scene.children.length,pilotObjects,lights,
    camera:{p:c.position.toArray().map(r),q:c.quaternion.toArray().map(r),fov:c.fov,near:c.near},
    conversation:document.body.classList.contains('conversation'),dialogs:document.querySelectorAll('dialog[open]').length,
    paused:window.__aqpDebug.state().paused,prompt:document.querySelector('.explore')?.textContent??'',
    encounter:document.querySelector('canvas').dataset.encounter??null,
    note:document.querySelector('.encounter-failure')?.innerText??null,
    saves:Object.keys(localStorage).filter(k=>k.startsWith('sector-zone/pilot/')),
  }
})

async function dev(base,out){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const report={...stamp(),base,modes:{}}
  try{
    for(const mode of ['gpu','gl']){
      const runs={}
      for(const [name,c,play] of [['control',null,null],['valid',{},false],
        ...Object.entries(cases).flatMap(([n,c])=>[[n,c,false],[n+'+play',c,true]])]){
        const {ctx,page,errors,requests}=await open(browser,mode,c)
        await page.goto(base+'/?quality=low&walkAudit&'+(c?query(c,play):'play'))
        await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&document.querySelector('canvas').dataset.residents!=='loading',
          null,{timeout:180000})
        // Same settle time for every launch, then the same short walk.
        await page.waitForTimeout(1500)
        const start=await inspect(page)
        await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up('w')
        await page.waitForTimeout(300)
        const after=await inspect(page)
        runs[name]={start,moved:+Math.hypot(after.player[0]-start.player[0],after.player[2]-start.player[2]).toFixed(3),
          requests,errors,backend:await page.evaluate(()=>document.querySelector('canvas').dataset.backend)}
        console.log(mode,name,JSON.stringify({...runs[name].start,camera:undefined,note:!!start.note}),runs[name].moved)
        await ctx.close()
      }
      const control=runs.control.start
      const same=s=>JSON.stringify(s.player)===JSON.stringify(control.player)&&
        JSON.stringify(s.camera)===JSON.stringify(control.camera)&&s.playerBlocks===control.playerBlocks&&
        s.sceneChildren===control.sceneChildren&&s.lights===control.lights&&s.pilotObjects===0
      report.modes[mode]={runs,matchesControl:Object.fromEntries(Object.entries(runs).filter(([n])=>n!=='control'&&n!=='valid')
        .map(([n,r])=>[n,same(r.start)&&!r.start.conversation&&!r.start.paused&&r.moved>.3&&r.errors.length===0&&
          r.start.saves.length===0&&r.start.crowdBlocks===control.crowdBlocks]))}
    }
  }finally{await browser.close()}
  writeFileSync(out,JSON.stringify(report,null,1)+'\n')
}

async function timing(bases,out,repeats=3){
  const builds=bases.split(',').map(b=>b.split('='))
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const report={...stamp(),builds:Object.fromEntries(builds),repeats,samples:[]}
  try{
    for(let i=0;i<repeats;i++)for(const mode of ['gpu','gl'])for(const [name,q,c] of [['play','play',null],
      ['failed','pilot=mercaderes',cases.futureSchema],['valid','pilot=mercaderes',null],['tour','',null]])
    for(const [build,base] of i%2?[...builds].reverse():builds){
      const {ctx,page,errors}=await open(browser,mode,c)
      const t0=Date.now()
      await page.goto(base+'/?quality=low&walkAudit&'+q)
      // Walking, or a loaded tour for launches that stay there (the base build's failed pack).
      await page.waitForFunction(()=>document.body.classList.contains('walking')||
        document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:180000})
      const s={i,build,mode,name,ms:Date.now()-t0,errors:errors.length,
        walking:await page.evaluate(()=>document.body.classList.contains('walking')),
        load:+execSync('sysctl -n vm.loadavg').toString().split(' ')[1]}
      report.samples.push(s);console.log(JSON.stringify(s))
      await ctx.close()
    }
  }finally{await browser.close()}
  writeFileSync(out,JSON.stringify(report,null,1)+'\n')
}

const [cmd,base,out,n]=process.argv.slice(2)
if(cmd==='dev')await dev(base,out)
else if(cmd==='timing')await timing(base,out,Number(n??3))
else{console.error('usage: probe.mjs dev|timing <url> <out.json> [repeats]');process.exit(2)}
