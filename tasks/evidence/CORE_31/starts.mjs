// Compare starts of two production builds, one at a time and alternating.
// node tasks/evidence/CORE_31/starts.mjs <label> <pairs> <before folder> <after folder> [slow ms] [gl|gpu]
// Phone and desktop settings alternate too. Slow: programs report "not finished" for that long.
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const [label,pairs,before,after,slow=0,backend='gl']=process.argv.slice(2)
const root=new URL('../../../',import.meta.url).pathname
const serve=async outDir=>(await preview({root,logLevel:'silent',build:{outDir:resolve(outDir)},preview:{host:'127.0.0.1',port:0}})).httpServer.address().port
const builds={before:await serve(before),after:await serve(after)}
const browser=await chromium.launch({channel:'chrome'})
function watch(slow) {
  const log=window.__starts={early:0,programs:0,last:0,frames:0,gaps:[],picture:0,ready:0,readyFrames:0}
  const P=WebGL2RenderingContext.prototype,data=new WeakMap()
  let program=null,drew=false,was=0
  const wrap=(name,f)=>{const real=P[name];P[name]=function(...a){f.call(this,a);return real.apply(this,a)}}
  wrap('linkProgram',([p])=>{data.set(p,{at:performance.now(),bound:false});log.programs++})
  const get=P.getProgramParameter
  P.getProgramParameter=function(p,k){return k===0x91B1 && slow && performance.now()-data.get(p).at<slow?false:get.call(this,p,k)}
  wrap('uniformBlockBinding',([p])=>{const r=data.get(p);if(!r.bound){r.bound=true;log.last=Math.round(performance.now())}})
  wrap('useProgram',([p])=>{program=p})
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])wrap(name,function(){
    drew=true
    const r=data.get(program)
    if(r && !r.bound && get.call(this,program,this.ACTIVE_UNIFORM_BLOCKS))log.early++
  })
  const tick=()=>{
    const now=performance.now(),c=document.querySelector('canvas')
    if(drew){log.frames++;log.picture||=Math.round(now);if(was && !log.ready)log.gaps.push(Math.round(now-was));was=now}
    drew=false
    if(!log.ready && c?.dataset.residents==='ready'){log.ready=Math.round(now);log.readyFrames=log.frames}
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
async function one(build,phone) {
  const context=await browser.newContext(phone?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:960,height:540}})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text())})
  if(backend==='gl')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.addInitScript(watch,+slow)
  let row={build,phone}
  try{
    await page.goto(`http://127.0.0.1:${builds[build]}/?play`)
    await page.waitForFunction(()=>window.__starts.ready,null,{timeout:90000})
    await page.waitForTimeout(3000)
    row={...row,...await page.evaluate(()=>({...window.__starts,gaps:undefined,worst:Math.max(0,...window.__starts.gaps),backend:document.querySelector('canvas').dataset.backend}))}
  }catch(e){row.failed=e.message.slice(0,150)}
  row.errors=[...new Set(errors)].slice(0,4)
  await context.close()
  return row
}
const rows=[]
for(let i=0;i<+pairs;i++)for(const build of i%2?['after','before']:['before','after'])rows.push(await one(build,i%4<2))
writeFileSync(`${root}qa-output/CORE_31/${label}.json`,JSON.stringify(rows))
const spread=a=>{a=a.filter(Number.isFinite).sort((x,y)=>x-y);const q=k=>a[Math.round((a.length-1)*k)];return `${q(.5)} (${q(0)}–${q(1)}, middle half ${q(.25)}–${q(.75)})`}
for(const build of ['before','after'])for(const phone of [true,false]){
  const r=rows.filter(r=>r.build===build && r.phone===phone && !r.failed)
  if(!r.length)continue
  console.log(`\n${label} ${build} ${phone?'phone':'desk'}: ${r.length} starts, ${[...new Set(r.map(r=>r.backend))]}, failed ${rows.filter(r=>r.build===build && r.phone===phone && r.failed).length}, with errors ${r.filter(r=>r.errors.length).length}, with early draws ${r.filter(r=>r.early).length}`)
  for(const k of ['picture','ready','readyFrames','worst','last','programs'])console.log(' ',k.padEnd(12),spread(r.map(r=>r[k])))
}
const all=[...new Set(rows.flatMap(r=>[...r.errors,...r.failed?[r.failed]:[]]))]
if(all.length)console.log('messages',all)
await browser.close();process.exit(0)
