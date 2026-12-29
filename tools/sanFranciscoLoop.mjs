// QA_20. Build both production snapshots with the shared driver first.
// SF_QA=1 BASE=ce689c5 node tools/cathedralLoop.mjs build
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {frameStats,instrument,launch,openPage,runLoop,serve} from './cathedralLoop.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const output=root+'qa-output/QA_20/'
const save=(name,value)=>writeFileSync(output+name+'.json',JSON.stringify(value,null,2)+'\n')
const go=(x,z,opt={})=>({op:'go',to:[x,z],...opt})
const stop=(x,z)=>go(x,z,{stop:true})
const check=expect=>({op:'explore',expect})
// Sample the bends, correcting for the measured drift before each corner.
// X columns are the two clear walks and the central cobbles, in metres.
const stations=[
  [-129,59.1,64.8,71.4],[-157,60.4,66.6,73.2],[-185.3,61.4,67.55,74.2],
  [-246,62,68.1,74.7],[-307.8,62.6,68.65,75.3],[-361,63.3,69.5,76],
  [-413,64,70,76.7],[-431.7,64.2,70.35,77],
]
export function route(reverse=false){
  const east=[[0,40],[52,40],[52,-51],[62.4,-51],[62.4,-95],[62.4,-120.6]]
  const west=[[-52,35],[-54,-66],[-54,-95],[-54,-120.6],[6,-120.6],[62.4,-120.6]]
  const approach=points=>points.map(([x,z],i)=>go(x,z,i===0?{speed:'run'}:{stop:true}))
  const lane=n=>stations.map(([z,...xs])=>go(xs[n],z,{stop:z===-431.7||z===-129}))
  const out=reverse?0:1,back=reverse?1:2
  return [
    ...approach(reverse?west:east),stop(stations[0][out+1],-120.6),
    ...lane(out),stop(69,-431.7),stop(69,-440),go(69,-452,{stop:true,jumpAt:6}),check('Templo'),
    stop(69,-440),stop(56.6,-440),stop(46,-439),stop(40,-440),check('Plaza San Francisco'),
    stop(40,-456),stop(24,-456),stop(24,-440),stop(40,-440),stop(46,-439),stop(56.6,-440),
    stop(69,-440),stop(69,-431.7),...lane(back).reverse(),stop(stations[0][back+1],-120.6),
    stop(62.4,-120.6),...approach((reverse?east:west).slice(0,-1).reverse()),
    stop(0,35),{op:'pause',keys:'w'},{op:'orbit'},stop(0,35),
  ]
}
async function walk(reverse){
  const spec=reverse?'touch:webgl2:low:west:sprint':'keyboard:webgpu:high:east:sprint'
  const browser=await launch(),{server,url}=await serve(output+'dist')
  try{
    const result=await runLoop(browser,url,spec,route(reverse),output)
    save(reverse?'reverse':'forward',result)
    if(result.failures)throw Error(JSON.stringify(result.events.filter(e=>e.op==='error'||e.ok===false||e.op==='orbit'||e.op==='pause')))
  }finally{await browser.close();await server.close()}
}
// Eye and target in plaza metres. Model floor plus roughly 1.65 m at
// street level. Poses look back toward the Cathedral for 12 and 17.
export const views={
  '02':[39,2.74,-451,56,4,-457],
  '03':[47,2.74,-432,69,6,-453],
  '04':[67.2,2.63,-414,69,8,-454],
  '05':[67.8,2.6,-404,69,6,-454],
  '06':[67.8,2.54,-382,69,6,-454],
  '07':[65.8,2.3,-318,70,5,-430],
  '08':[66.5,2.24,-298,69.5,5,-380],
  '09':[67.5,2.27,-311,70,5,-420],
  '10':[69,1.92,-214,70,4,-300],
  '12':[68,1.86,-189,78,5,-170],
  '13':[62.2,1.65,-123,66,3.2,-200],
  '16':[70.5,1.7,-141,64.5,4,-205],
  '17':[64,1.65,-91,57,4,-72],
  '18':[62.4,1.65,-69,63,3,-145],
  'gate':[69,3.76,-441,69,5,-454],
  'nave':[6,2.67,-80,6,5,-100],
  'cornerA':[61.6,1.85,-176.5,72,2,-190],
  'cornerB':[61.8,1.85,-176.5,72,2,-190],
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
// Supplemental angles include the whole statue and move clear of the
// foreground tree. Sample the same 20 cm corner pass in both directions.
const details={
  '02-statue':[36,2.74,-440,50,4.8,-448],
  '04-centre':[70.2,2.63,-414,69,8,-454],
  '12-reverse':[69,1.86,-189,65,5,-154],
  '17-shops':[66,1.65,-115,56,4,-96],
  'nave-eye':[6,3.1,-80,6,5,-100],
  ...Object.fromEntries(Array.from({length:5},(_,i)=>['pan'+i,[61.6+i*.05,1.85,-176.5,72,2,-190]])),
}
async function capture(fallback,extra=false){
  const {createServer}=await import('vite')
  const dev=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
  await dev.listen()
  const browser=await launch(),name=(fallback?'gl':'gpu')+(extra?'-detail':''),errors=[]
  const dir=output+'views/'
  mkdirSync(dir,{recursive:true})
  try{
    const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'})
    page.setDefaultTimeout(120000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.addInitScript(instrument,fallback)
    await page.addInitScript(()=>{let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)})
    await page.goto(dev.resolvedUrls.local[0]+'?tour&quality=low')
    await page.waitForFunction(()=>window.__camera && document.querySelector('canvas').dataset.residents==='ready')
    await page.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
    const backend=await page.locator('canvas').getAttribute('data-backend')
    if(backend!==(fallback?'WebGL 2':'WebGPU'))throw Error(backend)
    const report={backend,errors,views:{}}
    for(const phase of [0,4]){
      await page.locator('.lighting button').nth(phase).click({force:true})
      await page.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase)
      if(phase===4){
        await page.locator('.weather').click({force:true})
        await page.waitForFunction(()=>document.querySelector('.weather').getAttribute('aria-pressed')==='true')
      }
      for(const [id,pose] of Object.entries(extra?details:views)){
        const key=name+'-'+phase+'-'+id
        await page.evaluate(v=>{
          const c=window.__camera
          c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3));c.fov=56
          c.updateProjectionMatrix();c.updateMatrixWorld()
          window.qaFrames=[]
          window.dispatchEvent(new Event('resize'))
        },pose)
        await page.waitForFunction(()=>window.qaFrames.length>=6)
        await page.screenshot({path:dir+key+'.jpg',quality:85})
        report.views[key]={pose,...frameStats(await page.evaluate(()=>window.qaFrames))}
        save(name,report)
      }
    }
    if(errors.length)throw Error(errors.join('\n'))
  }finally{await browser.close();await dev.close()}
}

// Same production tour on both revisions. Each new context has a cold HTTP
// cache. The first frames after switching views include shader compilation.
async function compare(){
  const browser=await launch(),reports=[]
  try{
    for(const build of ['base','dist']){
      const {server,url}=await serve(output+build)
      try{
        for(const fallback of [false,true])for(const quality of ['high','low']){
          const errors=[],start=Date.now()
          const page=await openPage(browser,{touch:false,fallback,url:url+'?tour&quality='+quality,errors})
          const backend=await page.locator('canvas').getAttribute('data-backend')
          if(backend!==(fallback?'WebGL 2':'WebGPU'))throw Error(backend)
          await page.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
          const entry={build,quality,backend,ready:Date.now()-start,errors,phases:{}}
          await sleep(1300)
          entry.bytes=await page.evaluate(()=>['navigation','resource'].flatMap(t=>performance.getEntriesByType(t))
            .reduce((n,item)=>n+item.transferSize,0))
          const labels=await page.locator('nav select option').allTextContents()
          for(const label of ['Ingreso','Nave','Flores'].filter(v=>labels.includes(v))){
            await page.evaluate(()=>{window.qaFrames=[]})
            await page.locator('nav select').selectOption({label})
            await sleep(2300)
            const reveal=await page.evaluate(()=>{const f=window.qaFrames;window.qaFrames=[];return f})
            await sleep(2600)
            const frames=await page.evaluate(()=>window.qaFrames)
            if(frames.length<2)throw Error('No sustained frames for '+label)
            entry.phases[label]={reveal:frameStats(reveal),steady:frameStats(frames),
              fps:+((frames.length-1)*1000/(frames.at(-1)[0]-frames[0][0])).toFixed(1)}
          }
          reports.push(entry)
          save('performance',reports)
          console.log(build,backend,quality,entry.bytes,Object.keys(entry.phases))
          await page.close()
        }
      }finally{await server.close()}
    }
    if(reports.some(r=>r.errors.length))throw Error('Console errors in comparison')
  }finally{await browser.close()}
}

// Separate first-use cost from warmed repeat visits. Include the triggering
// render itself even if it lasts longer than the steady-state sample.
async function reveal(){
  const {server,url}=await serve(output+'dist'),browser=await launch(),reports=[]
  try{
    for(const quality of ['low','high']){
      const page=await browser.newPage({viewport:{width:1280,height:720}})
      page.setDefaultTimeout(120000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.addInitScript(instrument,true)
      await page.addInitScript(()=>{
        window.slowCalls=[]
        const proto=WebGL2RenderingContext.prototype
        for(const name of ['compileShader','linkProgram','getProgramParameter','getShaderParameter','drawElements','useProgram','getUniformLocation','bufferData','texImage2D']){
          const fn=proto[name]
          proto[name]=function(...args){
            const start=performance.now(),value=fn.apply(this,args),ms=performance.now()-start
            if(ms>20)window.slowCalls.push({name,ms:Math.round(ms)})
            return value
          }
        }
      })
      await page.goto(url+'?tour&quality='+quality)
      await page.waitForFunction(()=>document.querySelector('canvas[data-backend="WebGL 2"][data-residents="ready"]') && document.querySelector('canvas').dataset.paving!=='streaming')
      await sleep(1200)
      for(const label of ['Ingreso','Apertura','Ingreso']){
        const result=await page.evaluate(async label=>{
          const select=document.querySelector('nav select')
          select.selectedIndex=[...select.options].findIndex(o=>o.text===label)
          if(select.selectedIndex<0)throw Error(label)
          window.qaFrames=[];window.slowCalls=[]
          const start=performance.now()
          select.dispatchEvent(new Event('change',{bubbles:true}))
          const changeMs=performance.now()-start
          for(let i=0;i<20;i++)await new Promise(requestAnimationFrame)
          return {changeMs,elapsed:performance.now()-start,calls:window.slowCalls,frames:window.qaFrames}
        },label)
        const {frames,...metrics}=result
        reports.push({label,quality,...metrics,...frameStats(frames),errors})
        console.log(label,quality,metrics.elapsed,metrics.calls.slice(0,3))
        save('reveal',reports)
      }
      await page.close()
    }
    if(reports.some(r=>r.errors.length))throw Error('WebGL 2 errors')
  }finally{await browser.close();await server.close()}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  mkdirSync(output+'loops',{recursive:true})
  const stage=process.argv[2]
  if(stage==='reveal')await reveal()
  else if(stage==='compare')await compare()
  else if(['gpu','gl','gpu-detail','gl-detail'].includes(stage))await capture(stage.startsWith('gl'),stage.endsWith('detail'))
  else if(stage==='forward'||stage==='reverse')await walk(stage==='reverse')
  else throw Error('Choose forward, reverse, gpu, gl, gpu-detail, gl-detail, reveal or compare')
}
